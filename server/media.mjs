import {randomUUID} from 'node:crypto'
const valid=(ok,status=403)=>{if(!ok)throw Object.assign(Error(),{status})}
export const types={
 'image/jpeg':b=>b.subarray(0,3).toString('hex')==='ffd8ff',
 'image/png':b=>b.subarray(0,8).toString('hex')==='89504e470d0a1a0a',
 'application/pdf':b=>b.subarray(0,5).toString()==='%PDF-',
 'video/mp4':b=>b.subarray(4,8).toString()==='ftyp',
 'video/webm':b=>b.subarray(0,4).toString('hex')==='1a45dfa3'
}
export function media(app,db){
 const pending=new Map()
 const one=async(...args)=>(await db.query(...args)).rows[0]
 setInterval(()=>{for(const [k,v] of pending)if(v.until<Date.now())pending.delete(k)},60000).unref()
 const member=(id,user)=>one("SELECT id,status FROM assessment_bookings WHERE id=$1 AND (teacher_account=$2 OR account_id=$2) AND cancelled_at IS NULL",[id,user])
 app.post('/api/media',async(req,res)=>{
  const user=req.user?.id,b=req.body
  valid(user,401)
  if(b.action==='list'){
   if(b.booking)valid(await member(b.booking,user))
   else valid(await one("SELECT id FROM tutor_applications WHERE id=$1 AND (account_id=$2 OR $3)",[b.application,user,req.user.role==='admin']))
   const {rows}=await db.query('SELECT id,label,mime,published,owner_id=$3 AS mine FROM class_files WHERE booking_id=$1 OR application_id=$2 ORDER BY created_at DESC',[b.booking,b.application,user])
   return res.json(rows)
  }
  if(b.action==='publish'){
   valid(req.user.role==='admin'&&typeof b.publish==='boolean')
   valid(await one("UPDATE class_files f SET published=$2 FROM tutor_applications a WHERE f.id=$1 AND a.id=f.application_id AND a.status='accepted' RETURNING f.id",[b.id,b.publish]))
   return res.json({ok:true})
  }
  if(b.action==='remove'){
   valid(await one('DELETE FROM class_files WHERE id=$1 AND owner_id=$2 RETURNING id',[b.id,user]))
   return res.json({ok:true})
  }
  if(b.action==='start'){
   valid(!!b.booking!==!!b.application&&Object.hasOwn(types,b.mime)&&b.mime.startsWith('video/')===!!b.application,400)
   if(b.booking)valid((await member(b.booking,user))?.status==='scheduled')
   else valid(req.user.role==='tutor'&&await one("SELECT id FROM tutor_applications WHERE id=$1 AND account_id=$2 AND status='accepted'",[b.application,user]))
   valid(pending.has(user)||pending.size<12,429)
   const id=randomUUID()
   pending.set(user,{id,until:Date.now()+600000,parts:[],bytes:0,booking:b.booking,application:b.application,mime:b.mime,label:String(b.label||'Material').replace(/[^\p{L}\p{N} ._-]/gu,'').slice(0,96)})
   return res.json({id})
  }
  const upload=pending.get(user)
  valid(b.action==='chunk'&&upload&&upload.id===b.id&&b.index===upload.parts.length&&upload.until>Date.now(),409)
  valid(typeof b.data==='string'&&b.data.length<=86000&&b.data.length>0&&upload.parts.length<210,400)
  const part=Buffer.from(b.data,'base64')
  upload.bytes+=part.length
  valid(upload.bytes<=(upload.booking?5:12)*1024*1024,413)
  upload.parts.push(part)
  if(!b.last)return res.json({ok:true})
  pending.delete(user)
  const payload=Buffer.concat(upload.parts)
  valid(types[upload.mime](payload),400)
  if(upload.booking){
   valid((await member(upload.booking,user))?.status==='scheduled')
   valid((await one('SELECT count(*)::int n FROM class_files WHERE booking_id=$1',[upload.booking])).n<12,409)
  }
  const result=await one(`INSERT INTO class_files(owner_id,booking_id,application_id,mime,label,payload) VALUES($1,$2,$3,$4,$5,$6)
   ON CONFLICT(application_id) DO UPDATE SET id=gen_random_uuid(),published=false,payload=$6,mime=$4,label=$5,created_at=now() RETURNING id`,[user,upload.booking,upload.application,upload.mime,upload.label,payload])
  res.json(result)
 })
 app.get('/api/media/:id',async(req,res)=>{
  valid(/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(req.params.id),404)
  const row=await one(`SELECT f.mime,f.payload FROM class_files f LEFT JOIN assessment_bookings b ON b.id=f.booking_id
   LEFT JOIN tutor_applications a ON a.id=f.application_id
   WHERE f.id=$1 AND ((f.booking_id IS NOT NULL AND b.cancelled_at IS NULL AND (b.teacher_account=$2 OR b.account_id=$2))
   OR (f.application_id IS NOT NULL AND (f.owner_id=$2 OR $3 OR (f.published AND a.status='accepted' AND EXISTS(SELECT FROM tutors WHERE application_id=a.id AND is_verified AND is_active)))))`,[req.params.id,req.user?.id,req.user?.role==='admin'])
  valid(row,404)
  if(req.query.json==='1')return res.json({mime:row.mime,content:row.payload.toString('base64')})
  res.set('X-Content-Type-Options','nosniff')
  if(!row.mime.startsWith('video/'))res.set('Content-Disposition','attachment; filename="lesson-'+req.params.id+'.'+row.mime.split('/')[1]+'"')
  res.type(row.mime).send(row.payload)
 })
}

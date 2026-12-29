import {loadEnv} from '../scripts/load-env.mjs'
import {AccessToken,RoomServiceClient} from 'livekit-server-sdk'
loadEnv()
const need=(ok,status=403)=>{if(!ok)throw Object.assign(Error(),{status})}
const {LIVEKIT_API_KEY:key,LIVEKIT_API_SECRET:secret,LIVEKIT_URL:url}=process.env
const video=!!(key&&secret&&url)
const fee=Number(process.env.SPONSOR_SAR_MINOR)
export function settings(app,demo){
 const g=app.locals.courseGateway
 const payments=g?.enabled?g.mode:'off'
 return {video,payments,demo,fee:!demo&&g?.enabled&&g.currencies.includes('SAR')&&Number.isSafeInteger(fee)&&fee>=100&&fee<=100000?fee:0}
}
export function hub(app,db,demo){
 app.get('/api/hub/status',async(req,res)=>{
  need(req.user?.role==='admin')
  res.set('Cache-Control','no-store')
  const result=settings(app,demo)
  let database=false,alerts=false,room='off'
  try{
   const {rows:[row]}=await db.query(`SELECT to_regclass('alerts') IS NOT NULL AS alerts,
    to_regclass('offer_promotions') IS NOT NULL AND to_regclass('tutor_checks') IS NOT NULL
    AND to_regclass('job_milestones') IS NOT NULL AND to_regclass('demo_milestone_holds') IS NOT NULL AS ready`)
   database=row.ready
   alerts=row.alerts
  }catch{}
  if(video){
   const service=new RoomServiceClient(url.replace(/^ws/,'http'),key,secret)
   let timer
   try{
    await Promise.race([service.listRooms(),new Promise((_,reject)=>{timer=setTimeout(reject,4000)})])
    room='online'
   }catch{room='error'}finally{clearTimeout(timer)}
  }
  res.json({database,alerts,room,payments:result.payments,demo,checkedAt:new Date().toISOString()})
 })
 if(video){
  let running=false
  const service=new RoomServiceClient(url.replace(/^ws/,'http'),key,secret)
  setInterval(async()=>{
   if(running)return
   running=true
   try{
    const {rows}=await db.query("SELECT id FROM teaching_offers WHERE NOT intro_closed AND intro_started<=now()-interval '15 minutes'")
    for(const row of rows){
     try{await service.deleteRoom('intro-'+row.id)}catch(e){if(e.status!==404&&e.code!=='not_found')continue}
     await db.query('UPDATE teaching_offers SET intro_closed=true WHERE id=$1',[row.id])
    }
   }catch{console.warn('Interview cleanup unavailable')}finally{running=false}
  },5000).unref()
 }
 app.post('/api/hub',async(req,res)=>{
  const u=req.user,{offer,action,kind}=req.body
  need(u,401)
  const get=async(sql,args)=>(await db.query(sql,args)).rows[0]
  const o=await get(`SELECT o.*,r.owner_id,r.state,r.first_slot,a.status FROM teaching_offers o JOIN learning_requests r ON r.id=o.request_id JOIN tutor_applications a ON a.id=o.application_id WHERE o.id=$1`,[offer])
  need(o&&o.status==='accepted')
  const tutor=u.role==='tutor'&&o.tutor_id===u.id
  const parent=u.role==='parent'&&o.owner_id===u.id
  if(action==='check'){
   need(u.role==='admin'&&['identity','degree','english','arabic'].includes(kind)&&typeof req.body.checked==='boolean')
   await db.query(req.body.checked?'INSERT INTO tutor_checks(application_id,kind,checked_by) VALUES($1,$2,$3) ON CONFLICT DO NOTHING':'DELETE FROM tutor_checks WHERE application_id=$1 AND kind=$2',req.body.checked?[o.application_id,kind,u.id]:[o.application_id,kind])
   return res.json({ok:true})
  }
  need(tutor||parent)
  if(action==='promote'){
   need(tutor&&o.state==='open'&&o.first_slot>new Date())
   if(demo){await db.query('UPDATE teaching_offers SET demo_highlight=true WHERE id=$1',[offer]);return res.json({ok:true})}
   const g=app.locals.courseGateway
   need(settings(app,demo).fee&&req.body.amount===fee,409)
   const row=await get("INSERT INTO offer_promotions(offer_id,environment,amount_minor) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING *",[offer,g.mode,fee])
   if(!row){
    const prev=await get("SELECT * FROM offer_promotions WHERE offer_id=$1 AND environment=$2 AND status='open'",[offer,g.mode])
    need(prev,409)
    const result=await verify(prev)
    return res.json(result==='open'?{url:prev.checkout_url}:{status:result})
   }
   const back=g.origin+'/#jobs/'+o.request_id
   try{
    const v=await g.invoice(null,{amount:fee,currency:'SAR',description:'Vizprolms sponsored offer',metadata:{promotion:row.id},success_url:back,back_url:back,callback_url:g.origin+'/api/promotion/'+row.id})
    need(v.id&&/^https:\/\/([\w-]+\.)*moyasar\.com\//i.test(v.url),502)
    await db.query("UPDATE offer_promotions SET status='open',invoice_id=$2,checkout_url=$3 WHERE id=$1",[row.id,v.id,v.url])
    return res.json({url:v.url})
   }catch(e){if(e.definite)await db.query("UPDATE offer_promotions SET status='failed' WHERE id=$1",[row.id]);throw e}
  }
  need(o.shortlisted&&['matched','open'].includes(o.state)&&o.first_slot>new Date(),409)
  if(o.state==='matched')need(await get('SELECT id FROM assessment_bookings WHERE offer_id=$1 AND cancelled_at IS NULL',[offer]))
  if(action==='invite'){
   need(parent&&video)
   need(await get(`WITH invited AS (UPDATE teaching_offers SET invited_at=now() WHERE id=$1 AND invited_at IS NULL RETURNING *)
    INSERT INTO alerts(owner_id,kind,ref) SELECT tutor_id,'interview',request_id::text FROM invited RETURNING id`,[offer]),409)
   return res.json({ok:true})
  }
  need(action==='join'&&video&&o.invited_at)
  const started=await get(`UPDATE teaching_offers SET intro_started=coalesce(intro_started,now()) WHERE id=$1 AND shortlisted AND NOT intro_closed AND (intro_started IS NOT NULL OR $2) RETURNING intro_started`,[offer,tutor])
  need(started,409)
  const end=+started.intro_started+900000
  const ttl=Math.floor((end-Date.now())/1000)
  need(ttl>0,409)
  const jwt=new AccessToken(key,secret,{identity:u.id,name:u.role,ttl:Math.min(60,ttl)})
  jwt.addGrant({room:'intro-'+offer,roomJoin:true,canPublish:true,canSubscribe:true,canPublishData:false})
  res.json({url,token:await jwt.toJwt(),end})
 })
 async function verify(row){
  const g=app.locals.courseGateway
  need(g?.enabled&&row?.environment===g.mode&&row.invoice_id)
  if(row.status!=='open')return row.status
  const v=await g.invoice(row.invoice_id)
  need(v.id===row.invoice_id&&v.currency==='SAR'&&Number(v.amount)===row.amount_minor&&(!v.metadata?.promotion||v.metadata.promotion===row.id),409)
  if(['paid','expired','canceled'].includes(v.status))await db.query("UPDATE offer_promotions SET status=$2 WHERE id=$1 AND status='open'",[row.id,v.status])
  return v.status
 }
 app.locals.verifyPromotion=verify
 app.all('/api/promotion/:id',async(req,res)=>{
  need(['GET','POST'].includes(req.method),405)
  await verify((await db.query('SELECT * FROM offer_promotions WHERE id=$1',[req.params.id])).rows[0])
  res.sendStatus(200)
 })
}

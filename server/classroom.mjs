import {earlyDemo} from './demo.mjs'
import {AccessToken,RoomServiceClient} from 'livekit-server-sdk'
import {loadEnv} from '../scripts/load-env.mjs'
import {classes,earlyMinutes} from './classes.mjs'
export function classrooms(app,db){
 loadEnv('.env.media.local')
 const preview=earlyDemo()
 classes(app,db)
 app.post('/api/lesson',async(req,res)=>{
  const {id,action,body}=req.body
  const uid=req.user?.id
  if(!uid)return res.sendStatus(401)
  const {rows:[l]}=await db.query("SELECT id,intro_time,status,account_id,teacher_account,started_at FROM assessment_bookings WHERE id=$1 AND (account_id=$2 OR teacher_account=$2) AND teacher_account IS NOT NULL AND account_id IS NOT NULL",[id,uid])
  if(!l)return res.sendStatus(403)
  if(action==='consent'){
   if(l.status!=='scheduled')return res.sendStatus(409)
   if(typeof body==='boolean')await db.query('INSERT INTO lesson_consent(booking_id,actor,allowed) VALUES($1,$2,$3) ON CONFLICT(booking_id,actor) DO UPDATE SET allowed=$3,updated_at=now()',[id,uid,body])
   if(body===false)await db.query('DELETE FROM lesson_clips WHERE booking_id=$1',[id])
   const {rows}=await db.query('SELECT actor,actor=$2 AS mine,allowed FROM lesson_consent WHERE booking_id=$1',[id,uid])
   return res.json({mine:rows.find(r=>r.mine)?.allowed??null,both:[l.teacher_account,l.account_id].every(actor=>rows.some(r=>r.actor===actor&&r.allowed))})
  }
  if(action==='presence'){
   const now=Date.now()
   if(l.status!=='scheduled'||(!preview&&now<+l.intro_time-earlyMinutes*60000)||now>=+l.intro_time+3600000)return res.json({marked:false})
   const {LIVEKIT_API_KEY:key,LIVEKIT_API_SECRET:secret,LIVEKIT_URL:url}=process.env
   if(!key||!secret||!url)return res.sendStatus(503)
   const service=new RoomServiceClient(url.replace(/^ws/,'http'),key,secret)
   const participants=await service.listParticipants('gulf-'+l.id)
   const here=v=>participants.some(p=>p.identity===v&&p.state===2)
   // The class starts when the tutor is really in the room, not when the button is pressed. The family hears about it once.
   if(here(l.teacher_account))await db.query(`WITH opened AS (UPDATE assessment_bookings SET started_at=now() WHERE id=$1 AND started_at IS NULL RETURNING id,account_id)
    INSERT INTO alerts(owner_id,kind,ref) SELECT account_id,'classStarted',id::text FROM opened ON CONFLICT DO NOTHING`,[id])
   if(here(l.account_id))await db.query('UPDATE assessment_bookings SET student_joined_at=now() WHERE id=$1 AND student_joined_at IS NULL',[id])
   if(now<+l.intro_time||!here(l.account_id)||!here(l.teacher_account))return res.json({marked:false})
   await db.query("UPDATE assessment_bookings SET attendance=$2,attendance_at=now(),attendance_auto=true WHERE id=$1 AND attendance IS NULL AND status='scheduled' AND intro_time=$3",[id,now-Number(l.intro_time)>600000?'late':'present',l.intro_time])
   await db.query(`UPDATE assessment_bookings SET seconds_present=seconds_present+CASE WHEN now()-last_presence<=interval '30 seconds' THEN floor(extract(epoch from now()-last_presence))::int ELSE 0 END,last_presence=now() WHERE id=$1 AND status='scheduled' AND intro_time=$2 AND (last_presence IS NULL OR now()-last_presence>=interval '5 seconds')`,[id,l.intro_time])
   return res.json({marked:true})
  }
  if(action==='archive'||action==='board'){
   const archive=action==='archive'
   const {line,undo,after}=req.body
   if(archive&&(line||undo))return res.sendStatus(400)
   if(line&&(!['navy','teal','red'].includes(line.color)||!Array.isArray(line.xy)||line.xy.length<4||line.xy.length>2000||line.xy.length%2||!line.xy.every(n=>Number.isInteger(n)&&n>=0&&n<=1000)))return res.sendStatus(400)
   const client=await db.connect()
   try{
    await client.query('BEGIN')
    const access=await client.query(`SELECT id FROM assessment_bookings WHERE id=$1 AND (account_id=$2 OR teacher_account=$2)
     AND (($3 AND status='closed') OR (NOT $3 AND status='scheduled' AND ($4::boolean OR now()>=intro_time-($5::int*interval '1 minute')) AND now()<intro_time+interval '1 hour')) FOR UPDATE`,[id,uid,archive,preview,earlyMinutes])
    if(!access.rowCount){await client.query('ROLLBACK');return res.sendStatus(409)}
    const {rows:[board]}=await client.query("SELECT rev,CASE WHEN rev=$2 THEN NULL ELSE lines END AS lines FROM lesson_boards WHERE booking_id=$1",[id,!archive&&!line&&!undo&&Number.isSafeInteger(after)?after:null])
    const lines=board?.lines||[]
    let rev=board?.rev||0
    if(line||undo){
     if(line){
      if(lines.length>=500){await client.query('ROLLBACK');return res.sendStatus(409)}
      lines.push({owner:uid,color:line.color,xy:line.xy})
     }else{
      const i=lines.findLastIndex(s=>s.owner===uid)
      if(i>=0)lines.splice(i,1)
     }
     await client.query('INSERT INTO lesson_boards VALUES($1,$2,$3) ON CONFLICT(booking_id) DO UPDATE SET rev=excluded.rev,lines=excluded.lines',[id,++rev,JSON.stringify(lines)])
    }
    await client.query('COMMIT')
    return res.json({rev,lines:!archive&&after===rev?undefined:lines.map(({color,xy})=>({color,xy}))})
   }catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}
  }
  if(action==='join'){
   const {LIVEKIT_API_KEY:key,LIVEKIT_API_SECRET:secret,LIVEKIT_URL:url}=process.env
   if(!key||!secret||!url)return res.sendStatus(503)
   const end=+l.intro_time+3600000
   if(l.status!=='scheduled'||(!preview&&Date.now()<+l.intro_time-earlyMinutes*60000)||Date.now()>=end)return res.sendStatus(409)
   // The tutor opens the class. Until then the family waits on its own page, not in an empty room.
   if(l.teacher_account!==uid&&!l.started_at)throw Object.assign(Error(),{status:409,reason:'waiting'})
   const observe=req.body.observe===true
   if(observe&&req.user.role!=='parent')return res.sendStatus(403)
   const token=new AccessToken(key,secret,{identity:observe?'observer-'+uid:uid,name:observe?'Parent':l.teacher_account===uid?'Tutor':'Student',ttl:Math.min(300,Math.max(1,Math.floor((end-Date.now())/1000)))})
   token.addGrant({room:'gulf-'+l.id,roomJoin:true,canPublish:!observe,canSubscribe:true,canPublishData:false})
   return res.json({observe,url,token:await token.toJwt(),end})
  }
  if(action==='send'){
   if(l.status!=='scheduled'||typeof body!=='string'||!body.trim()||body.length>1000||/@|https?:|www\.|wa\.me|t\.me|whatsapp|skype|(?:\p{N}[\s().+-]*){7}/iu.test(body))return res.sendStatus(400)
   await db.query("INSERT INTO lesson_messages(booking_id,sender,body) VALUES($1,$2,$3)",[id,uid,body.trim()])
  }else if(action!=='read')return res.sendStatus(400)
  const {rows}=await db.query("SELECT id,sender=$2 AS mine,body,created_at FROM lesson_messages WHERE booking_id=$1 ORDER BY id DESC LIMIT 100",[id,uid])
  res.json({messages:rows.reverse()})
 })
}

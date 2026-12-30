import {NAME} from './name.mjs'
import {earlyDemo} from './demo.mjs'
import {interaction} from './interactions.mjs'
import {earlyMinutes} from './classes.mjs'
import {settledPayment,seller} from './moyasar.mjs'
import {AccessToken,RoomServiceClient,TrackSource} from 'livekit-server-sdk'
const check=(v,status=403)=>{if(!v)throw Object.assign(Error(),{status})}
const valid=v=>typeof v==='string'&&/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v)
export function groups(app,db){
 const demo=earlyDemo()
 const pay=app.locals.courseGateway
 const mode=demo?'demo':pay.enabled&&pay.currencies.includes('SAR')?pay.mode:'off'
 app.get('/api/groups',async(req,res)=>{
  res.set('Cache-Control','private, no-store')
  const uid=req.user?.id
  if(!uid)return res.json({sessions:[],orders:[],mode,early:earlyMinutes})
  const sessions=(await db.query(`SELECT s.id,s.batch_id,s.starts_at,s.ended,s.started_at,c.title,e.learner_id,t.teacher_account=$1 AS teacher,
    a.joined_at,a.seconds_present, (now()>=s.starts_at-($3::int*interval '1 minute') OR $2) AND now()<s.starts_at+s.minutes*interval '1 minute' AND NOT s.ended AS available
   FROM batch_sessions s JOIN course_batches b ON b.id=s.batch_id JOIN courses c ON c.id=b.course_id
   JOIN batch_instructors i ON i.batch_id=b.id JOIN tutors t ON t.id=i.tutor_id AND t.is_verified AND t.is_active
   LEFT JOIN batch_enrollments e ON e.batch_id=b.id AND e.owner_id=$1
   LEFT JOIN batch_attendance a ON a.session_id=s.id AND a.learner_id=e.learner_id
   WHERE t.teacher_account=$1 OR e.member IS NOT NULL ORDER BY s.starts_at`,[uid,demo,earlyMinutes])).rows
  const orders=(await db.query("SELECT batch_id,learner_id,status,needs_review FROM course_orders WHERE owner_id=$1 AND (status='pending' OR needs_review)",[uid])).rows
  const receipts=(await db.query("SELECT o.batch_id,o.learner_id,d.id FROM course_orders o JOIN payment_documents d ON d.order_id=o.id AND d.kind='receipt' WHERE o.owner_id=$1 AND o.status='paid'",[uid])).rows
  const reviews=req.user.role==='admin'?(await db.query("SELECT o.id,c.title,o.amount_halalas,o.environment FROM course_orders o JOIN course_batches b ON b.id=o.batch_id JOIN courses c ON c.id=b.course_id WHERE o.needs_review OR (o.status='pending' AND o.provider_ref IS NULL)")).rows:[]
  res.json({sessions,orders,mode,reviews,receipts,early:earlyMinutes})
 })
 app.post('/api/groups',async(req,res)=>{
  const {id,action,learner,member}=req.body,u=req.user
  check(u&&valid(id))
  const s=(await db.query(`SELECT s.*,t.teacher_account,e.member FROM batch_sessions s
   JOIN batch_instructors i ON i.batch_id=s.batch_id JOIN tutors t ON t.id=i.tutor_id AND t.is_active AND t.is_verified
   LEFT JOIN batch_enrollments e ON e.batch_id=s.batch_id AND e.owner_id=$2 AND e.learner_id=$3
   WHERE s.id=$1 AND (t.teacher_account=$2 OR e.member IS NOT NULL)`,[id,u.id,valid(learner)?learner:null])).rows[0]
  check(s)
  const teacher=s.teacher_account===u.id&&u.role==='tutor',identity=teacher?'teacher':s.member
  check(identity)
  const start=+s.starts_at,end=start+s.minutes*60000,now=Date.now()
  check(!s.ended&&(demo||now>=start-earlyMinutes*60000)&&now<end,409)
  if(action==='pen'){
   check(teacher&&typeof req.body.allow==='boolean')
   await db.query('UPDATE batch_sessions SET open_pen=$2 WHERE id=$1',[id,req.body.allow])
   return res.json({openPen:req.body.allow})
  }
  if(['board','poll','vote','polls','closePoll'].includes(action))return interaction(req,res,db,teacher,identity,s.open_pen)
  const {LIVEKIT_API_KEY:key,LIVEKIT_API_SECRET:secret,LIVEKIT_URL:url}=process.env
  check(key&&secret&&url,503)
  const room='academy-'+id,svc=new RoomServiceClient(url.replace(/^ws/,'http'),key,secret)
  if(action==='join'){
   // The tutor opens the class, the same as in a private lesson.
   if(!teacher&&!s.started_at)throw Object.assign(Error(),{status:409,reason:'waiting'})
   const token=new AccessToken(key,secret,{identity,name:teacher?'Tutor':'Student '+identity.slice(0,5),ttl:Math.min(10800,Math.max(60,Math.ceil((end-now)/1000)))})
   token.addGrant({room,roomJoin:true,canSubscribe:true,canPublish:teacher,canPublishData:false})
   return res.json({url,token:await token.toJwt(),teacher,end})
  }
  if(action==='end'){
   check(teacher)
   await svc.deleteRoom(room)
   await db.query('UPDATE batch_sessions SET ended=true WHERE id=$1',[id])
   return res.json({ended:true})
  }
  const peers=(await svc.listParticipants(room)).filter(x=>x.state===2)
  check(peers.some(p=>p.identity===identity),409)
  if(['allow','mute'].includes(action)){
   check(teacher&&valid(member)&&peers.some(p=>p.identity===member))
   const allow=action==='allow'
   await svc.updateParticipant(room,member,{permission:{canSubscribe:true,canPublish:allow,canPublishData:false,canPublishSources:allow?[TrackSource.MICROPHONE]:[]}})
   await db.query('DELETE FROM batch_hands WHERE session_id=$1 AND member=$2',[id,member])
  }else if(action==='raise'||action==='lower'){
   check(!teacher)
   await db.query(action==='raise'?'INSERT INTO batch_hands(session_id,member) VALUES($1,$2) ON CONFLICT DO NOTHING':'DELETE FROM batch_hands WHERE session_id=$1 AND member=$2',[id,identity])
  }else check(action==='state',400)
  if(teacher&&!s.started_at)await db.query(`WITH opened AS (UPDATE batch_sessions SET started_at=now() WHERE id=$1 AND started_at IS NULL RETURNING id,batch_id)
   INSERT INTO alerts(owner_id,kind,ref) SELECT DISTINCT e.owner_id,'classStarted',o.id::text FROM opened o JOIN batch_enrollments e ON e.batch_id=o.batch_id ON CONFLICT DO NOTHING`,[id])
  const ids=peers.map(p=>p.identity).filter(valid)
  if(now>=start&&peers.some(p=>p.identity==='teacher')&&ids.length)
   await db.query(`INSERT INTO batch_attendance(batch_id,session_id,learner_id,joined_at,last_presence)
    SELECT batch_id,$1,learner_id,now(),now() FROM batch_enrollments WHERE batch_id=$2 AND member=ANY($3::uuid[]) ON CONFLICT(session_id,learner_id) DO UPDATE SET
    seconds_present=batch_attendance.seconds_present+CASE WHEN now()-batch_attendance.last_presence<=interval '10 seconds' THEN greatest(0,floor(extract(epoch from now()-batch_attendance.last_presence)))::int ELSE 0 END,last_presence=now()
    WHERE batch_attendance.last_presence IS NULL OR now()-batch_attendance.last_presence>=interval '2 seconds'`,[id,s.batch_id,ids])
  const roster=(await db.query(`SELECT e.member,h.raised_at,a.joined_at,a.seconds_present FROM batch_enrollments e
    LEFT JOIN batch_hands h ON h.member=e.member AND h.session_id=$1
    LEFT JOIN batch_attendance a ON a.learner_id=e.learner_id AND a.session_id=$1
    WHERE e.batch_id=$2 AND ($3 OR e.member=$4) ORDER BY h.raised_at NULLS LAST,e.member`,[id,s.batch_id,teacher,s.member])).rows
  res.json({openPen:s.open_pen,roster:roster.map(r=>({...r,online:ids.includes(r.member),mic:!!peers.find(x=>x.identity===r.member)?.permission?.canPublish})),early:now<start})
 })
 async function settle(order,simulate=false){
  check(order&&order.environment===mode&&mode!=='off')
  if(order.status==='paid')return {paid:true,review:order.needs_review}
  check(order.status==='pending'&&order.provider_ref,409)
  let payment=null
  if(mode==='demo')check(simulate)
  else{
   const v=await pay.invoice(order.provider_ref)
   check(v.id===order.provider_ref&&(!v.metadata?.order||v.metadata.order===order.id)&&v.currency==='SAR'&&Number(v.amount)===order.amount_halalas,409)
   payment=settledPayment(v)?.id||null
   if(v.status!=='paid'&&!(payment&&['refunded','voided'].includes(v.status))){
    if(['expired','canceled','cancelled'].includes(v.status))await db.query("UPDATE course_orders SET status='failed' WHERE id=$1 AND status='pending'",[order.id])
    return {paid:false}
   }
  }
  const client=await db.connect()
  try{
   await client.query('BEGIN')
   const b=(await client.query('SELECT * FROM course_batches WHERE id=$1 FOR UPDATE',[order.batch_id])).rows[0]
   const current=(await client.query('SELECT * FROM course_orders WHERE id=$1 FOR UPDATE',[order.id])).rows[0]
   let review=current.needs_review
   if(current.status==='pending'){
    const args=[b.id,order.learner_id]
    const remaining=(await client.query(`SELECT $3::int-(SELECT count(*) FROM batch_enrollments WHERE batch_id=$1)-(SELECT count(*) FROM seat_reservations WHERE batch_id=$1 AND learner_id<>$2 AND expires_at>now()) AS n`,[...args,b.capacity])).rows[0].n
    review=b.closed||+b.starts_at<=Date.now()||Number(remaining)<=0
    if(!review)await client.query('INSERT INTO batch_enrollments(batch_id,learner_id,owner_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[...args,order.owner_id])
    await client.query('DELETE FROM seat_reservations WHERE batch_id=$1 AND learner_id=$2',args)
    await client.query('DELETE FROM course_waitlist WHERE batch_id=$1 AND learner_id=$2',args)
    await client.query("UPDATE course_orders SET status='paid',needs_review=$2,paid_at=now(),payment_id=$3 WHERE id=$1",[order.id,review,payment])
    if(mode!=='demo'){
     await client.query(`SELECT issue_document('receipt',$1,NULL,$2,$3,(SELECT title FROM courses WHERE id=$4),$5,'SAR',$6,$7,$8)`,[order.id,order.owner_id,mode,b.course_id,order.amount_halalas,...seller()])
     await client.query("INSERT INTO alerts(owner_id,kind,ref) VALUES($1,'coursePaid',$2) ON CONFLICT DO NOTHING",[order.owner_id,order.id])
     if(review)await client.query("INSERT INTO alerts(owner_id,kind,ref) SELECT id,'courseReview',$1 FROM accounts WHERE role='admin' ON CONFLICT DO NOTHING",[order.id])
    }
   }else check(current.status==='paid',409)
   await client.query('COMMIT')
   return {paid:true,review}
  }catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}
 }
 app.locals.verifyCourse=settle
 app.post('/api/course-payment',async(req,res)=>{
  const {id,learner,action}=req.body,u=req.user
  check(u?.role==='parent'&&valid(id)&&valid(learner)&&mode!=='off')
  const args=[id,learner,u.id]
  const current=async()=>(await db.query("SELECT * FROM course_orders WHERE batch_id=$1 AND learner_id=$2 AND owner_id=$3 AND status IN ('pending','paid')",args)).rows[0]
  let existing=await current()
  if(action==='verify'||existing?.status==='paid')return res.json(await settle(existing,mode==='demo'))
  check(action==='checkout')
  // An earlier payment page may have expired or been paid since. Ask Moyasar before sending the parent back to it.
  if(existing?.provider_ref&&mode!=='demo'){
   const v=await settle(existing)
   if(v.paid)return res.json(v)
   existing=await current()
  }
  const order=existing||(await db.query(`INSERT INTO course_orders(batch_id,learner_id,owner_id,amount_halalas,status,environment)
   SELECT b.id,r.learner_id,r.owner_id,b.price_sar*100,'pending',$4 FROM course_batches b JOIN seat_reservations r ON b.id=r.batch_id
   WHERE b.id=$1 AND r.learner_id=$2 AND r.owner_id=$3 AND r.expires_at>now() AND b.price_sar>0 AND NOT b.closed AND b.starts_at>now()
   ON CONFLICT DO NOTHING RETURNING *`,[...args,mode])).rows[0]
  check(order&&order.environment===mode,409)
  if(mode==='demo'){
   order.provider_ref='demo-'+order.id
   await db.query('UPDATE course_orders SET provider_ref=$2 WHERE id=$1',[order.id,order.provider_ref])
   return res.json(await settle(order,true))
  }
  if(existing){check(existing.checkout_url,409);return res.json({url:existing.checkout_url})}
  const back=pay.origin+'/academy'
  const v=await pay.invoice(null,{currency:'SAR',amount:order.amount_halalas,description:NAME.en+' Academy '+order.id,metadata:{order:order.id},success_url:back,back_url:back,callback_url:pay.origin+'/api/course-callback/'+order.id,expired_at:new Date(Date.now()+900000).toISOString()}).catch(async e=>{
   if(e.definite)await db.query("UPDATE course_orders SET status='failed' WHERE id=$1 AND status='pending'",[order.id])
   throw e
  })
  await db.query('UPDATE course_orders SET provider_ref=$2,checkout_url=$3 WHERE id=$1',[order.id,v.id,v.url])
  res.json({url:v.url})
 })
 app.post('/api/course-callback/:id',async(req,res)=>{
  check(valid(req.params.id)&&mode!=='demo')
  res.json(await settle((await db.query('SELECT * FROM course_orders WHERE id=$1',[req.params.id])).rows[0]))
 })
}

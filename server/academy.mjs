import {demoFilter} from './demo.mjs'
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x)
export function academy(app,db){
 app.get('/api/academy',async(req,res)=>{
  res.set('Cache-Control','private, no-store')
  const admin=req.user?.role==='admin'
  const invite=uuid(req.query.invite)?req.query.invite:null
  // A private study group has no tutor, so is_demo can be empty.
  const hideDemo=demoFilter('t')&&'AND t.is_demo IS NOT TRUE'
  const {rows}=await db.query(`SELECT b.id,b.invite IS NOT NULL AS private_group,CASE WHEN c.creator=$1 THEN b.invite END AS share,c.title,c.overview,c.title_ar,c.overview_ar,b.starts_at,b.capacity,b.price_sar,b.closed,t.full_name,t.full_name_ar,
    (SELECT count(*)::int FROM batch_sessions WHERE batch_id=b.id) lessons,
    (SELECT max(starts_at) FROM batch_sessions WHERE batch_id=b.id) ends_at,
    b.capacity-(SELECT count(*) FROM batch_enrollments WHERE batch_id=b.id)-(SELECT count(*) FROM seat_reservations WHERE batch_id=b.id AND expires_at>now()) AS remaining,
    (SELECT count(*)::int FROM batch_enrollments WHERE batch_id=b.id) enrolled,
    ARRAY(SELECT learner_id FROM batch_enrollments WHERE batch_id=b.id AND owner_id=$1) mine,
    ARRAY(SELECT learner_id FROM course_waitlist WHERE batch_id=b.id AND owner_id=$1) waiting,
    (SELECT json_object_agg(learner_id,expires_at) FROM seat_reservations WHERE batch_id=b.id AND owner_id=$1 AND expires_at>now()) holds
   FROM course_batches b JOIN courses c ON c.id=b.course_id
   LEFT JOIN batch_instructors i ON i.batch_id=b.id LEFT JOIN tutors t ON t.id=i.tutor_id
   WHERE (b.invite IS NULL OR b.invite=$3 OR c.creator=$1 OR EXISTS(SELECT FROM batch_enrollments WHERE batch_id=b.id AND owner_id=$1)) AND ($2 OR (NOT b.closed AND b.starts_at>now() ${hideDemo}) OR EXISTS(SELECT FROM course_orders WHERE batch_id=b.id AND owner_id=$1 AND (status='pending' OR needs_review)) OR EXISTS(SELECT FROM batch_enrollments WHERE batch_id=b.id AND owner_id=$1))
   ORDER BY b.starts_at`,[req.user?.id||null,admin,invite])
  res.json({rows,tutors:admin?(await db.query('SELECT id,full_name FROM tutors WHERE is_active AND is_verified AND teacher_account IS NOT NULL ORDER BY full_name')).rows:[]})
 })
 app.post('/api/academy',async(req,res)=>{
  const {action,id,learner,title,overview,price,seats,start,weeks,tutor}=req.body
  // Arabic text is optional. The page falls back to the English text.
  const arabic=(v,max)=>v===undefined||v===null||typeof v==='string'&&v.trim().length<=max
  const title_ar=req.body.title_ar?.trim?.()||null,overview_ar=req.body.overview_ar?.trim?.()||null
  const u=req.user
  const manage=['publish','close','open','arabic'].includes(action)
  if(u?.role!==(manage?'admin':'parent'))return res.sendStatus(403)
  const range=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
  const client=await db.connect()
  let state
  try{
   await client.query('BEGIN')
   const q=(s,p)=>client.query(s,p)
   const reject=async(code)=>{await q('ROLLBACK');res.sendStatus(code)}
   if(action==='group'){
    if(!uuid(learner)||!(await q('SELECT FROM learners WHERE id=$1 AND owner_id=$2',[learner,u.id])).rowCount)return await reject(403)
    if(!['IGCSE Maths','Qudurat','STEP English','IB Physics','Arabic'].includes(title)||!range(seats,3,8)||typeof start!=='string'||!(Date.parse(start)>Date.now()))return await reject(400)
    const course=(await q("INSERT INTO courses(title,overview,creator) VALUES($1,'Private study group · Tutor not assigned', $2) RETURNING id",[title,u.id])).rows[0]
    const b=(await q('INSERT INTO course_batches(course_id,capacity,price_sar,starts_at,invite) VALUES($1,$2,0,$3,gen_random_uuid()) RETURNING id',[course.id,seats,start])).rows[0]
    await q('INSERT INTO batch_enrollments(batch_id,learner_id,owner_id) VALUES($1,$2,$3)',[b.id,learner,u.id])
   }else if(action==='publish'){
    if(typeof title!=='string'||!range(title.trim().length,3,100)||typeof overview!=='string'||!range(overview.trim().length,5,600)||!range(price,0,50000)||!range(seats,2,50)||!range(weeks,1,24)||!arabic(req.body.title_ar,100)||!arabic(req.body.overview_ar,600)||!uuid(tutor)||!(Date.parse(start)>Date.now())||!(await q('SELECT FROM tutors WHERE id=$1 AND is_active AND is_verified AND teacher_account IS NOT NULL',[tutor])).rowCount)return await reject(400)
    const course=(await q('INSERT INTO courses(title,overview,creator,title_ar,overview_ar) VALUES($1,$2,$3,$4,$5) RETURNING id',[title.trim(),overview.trim(),u.id,title_ar,overview_ar])).rows[0]
    const batch=(await q('INSERT INTO course_batches(course_id,capacity,price_sar,starts_at) VALUES($1,$2,$3,$4) RETURNING id',[course.id,seats,price,start])).rows[0]
    await q('INSERT INTO batch_instructors VALUES($1,$2)',[batch.id,tutor])
    await q("INSERT INTO batch_sessions(batch_id,starts_at,minutes) SELECT $1,$2::timestamptz+n*interval '168 hours',60 FROM generate_series(0,$3::int-1) n",[batch.id,start,weeks])
   }else{
    if(!uuid(id))return await reject(400)
    const b=(await q('SELECT * FROM course_batches WHERE id=$1 FOR UPDATE',[id])).rows[0]
    if(!b)return await reject(404)
    if(b.invite){
     if(manage)return await reject(403)
     if(action!=='release'&&b.invite!==req.body.invite)return await reject(403)
    }
    if(action==='arabic'){
     if(!arabic(req.body.title_ar,100)||!arabic(req.body.overview_ar,600))return await reject(400)
     await q('UPDATE courses SET title_ar=$2,overview_ar=$3 WHERE id=$1',[b.course_id,title_ar,overview_ar])
    }else if(manage)await q('UPDATE course_batches SET closed=$2 WHERE id=$1',[id,action==='close'])
    else{
     if(!uuid(learner)||!(await q('SELECT FROM learners WHERE id=$1 AND owner_id=$2',[learner,u.id])).rowCount)return await reject(403)
     const pair=[id,learner],args=[...pair,u.id]
     if(action==='release'){
      await q('DELETE FROM seat_reservations WHERE batch_id=$1 AND learner_id=$2',pair)
      await q('DELETE FROM course_waitlist WHERE batch_id=$1 AND learner_id=$2',pair)
      if(+b.starts_at>Date.now())await q('DELETE FROM batch_enrollments WHERE batch_id=$1 AND learner_id=$2 AND $3::int=0',[...pair,b.price_sar])
     }else{
      if(action!=='join'||b.closed||+b.starts_at<=Date.now())return await reject(409)
      await q('DELETE FROM seat_reservations WHERE batch_id=$1 AND expires_at<=now()',[id])
      const count=(await q('SELECT count(*)::int AS total,bool_or(learner_id=$2) AS mine FROM (SELECT learner_id FROM seat_reservations WHERE batch_id=$1 UNION ALL SELECT learner_id FROM batch_enrollments WHERE batch_id=$1) s',pair)).rows[0]
      state=b.price_sar?'held':'enrolled'
      if(!count.mine){
       if(b.invite&&count.total>=b.capacity)return await reject(409)
       if(count.total>=b.capacity){
        await q('INSERT INTO course_waitlist(batch_id,learner_id,owner_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',args)
        state='waitlist'
       }else{
        await q('DELETE FROM course_waitlist WHERE batch_id=$1 AND learner_id=$2',pair)
        await q(b.price_sar?"INSERT INTO seat_reservations VALUES($1,$2,$3,now()+interval '15 minutes')":"INSERT INTO batch_enrollments(batch_id,learner_id,owner_id) VALUES($1,$2,$3)",args)
       }
      }
     }
    }
   }
   await q('COMMIT')
   res.json({ok:true,state})
  }catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}
 })
}

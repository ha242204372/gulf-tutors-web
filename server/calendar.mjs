import {settlement,change} from './settlement.mjs'
import {subjects} from './market.mjs'
import {demoFilter} from './demo.mjs'
import {mayPublish} from './onboarding.mjs'
import {WAIT_MINUTES} from './classes.mjs'
const valid=(ok,code=403)=>{if(!ok)throw Object.assign(Error(),{status:code})}
const paragraph=v=>typeof v==='string' && v.trim().length>=5 && v.length<=600 && !/@|https?:|wa\.me|(?:\p{N}[\s().+-]*){7}/iu.test(v)
const free="NOT EXISTS (SELECT 1 FROM assessment_bookings b WHERE b.teacher_account=s.teacher AND b.intro_time=s.starts_at AND b.status<>'closed')"
export function calendar(app,db){
 settlement(db)
 app.locals.changeEarning=(u,id,action)=>change(db,u,id,action)
 app.get('/api/earnings',async(req,res)=>{
  valid(req.user,401)
  const {rows}=await db.query(`SELECT b.id booking_id,b.intro_time,b.teacher_account,b.seconds_present,b.no_show,o.environment,o.currency,coalesce(f.fee_pct,o.fee_pct) fee_pct,
   (SELECT full_name FROM tutors WHERE teacher_account=b.teacher_account LIMIT 1) tutor_name,
   (SELECT state FROM report_outbox WHERE booking_id=b.id) report_state,
   f.state fund_state,f.gross,f.commission,(SELECT state FROM payouts WHERE id=e.payout_id) payout_state,CASE WHEN b.account_id=$1 OR $2 THEN f.issue END AS issue,e.available_at,
   coalesce(e.amount_minor,f.gross-f.commission) amount_minor,coalesce(e.state,f.state) state,
   f.state='released' AS available,
   ((f.state='held' AND b.intro_time<=now()) OR (f.state='audit' AND f.completed_at+interval '24 hours'>now())) can_dispute
   FROM assessment_bookings b JOIN package_orders o ON o.id=b.order_id
   LEFT JOIN lesson_funds f ON f.booking_id=b.id LEFT JOIN tutor_earnings e ON e.booking_id=b.id
   WHERE b.cancelled_at IS NULL AND (e.booking_id IS NOT NULL OR f.state NOT IN ('legacy','cancelled'))
   AND (b.teacher_account=$1 OR b.account_id=$1 OR $2) ORDER BY b.intro_time DESC`,[req.user.id,req.user.role==='admin'])
  res.json(rows)
 })
 app.post('/api/earnings',async(req,res)=>{
  const u=req.user
  valid(u,401)
  const {action,id}=req.body
  if(action==='retry-report'){
   valid(u.role==='admin')
   valid((await db.query("UPDATE report_outbox SET state='queued' WHERE booking_id=$1 AND state='failed'",[id])).rowCount,409)
   return res.json({ok:true})
  }
  const allowed={parent:['disputed'],tutor:['requested'],admin:['void','review']}
  valid(allowed[u.role]?.includes(action))
  const refund=await change(db,u,id,action,req.body.reason)
  if(refund)app.locals.sendRefund?.(refund)
  res.json({ok:true})
 })
 // slots: open times. booked: times on the same calendars that are already taken (time only, never who took them).
 // ?slug= limits both to one tutor.
 app.get('/api/calendar',async(req,res)=>{
  const u=req.user,slug=typeof req.query.slug==='string'?req.query.slug:null
  // Every tutor's open times are public, so demo tutors are left out. One tutor's times are also used to book paid lessons.
  const slots=(await db.query(`SELECT t.slug,s.starts_at FROM teaching_slots s JOIN tutors t ON t.teacher_account=s.teacher
   JOIN tutor_applications a ON a.id=t.application_id AND a.status='accepted'
   WHERE t.is_active AND t.is_verified AND s.starts_at>now() AND ($1::text IS NULL ${demoFilter('t')} OR t.slug=$1) AND ${free} ORDER BY s.starts_at`,[slug])).rows
  const booked=slug?(await db.query(`SELECT t.slug,s.starts_at FROM teaching_slots s JOIN tutors t ON t.teacher_account=s.teacher
   WHERE t.is_active AND t.is_verified AND s.starts_at>now() AND t.slug=$1 AND NOT ${free} ORDER BY s.starts_at`,[slug])).rows:[]
  const mine=u?.role==='tutor'?(await db.query(`SELECT starts_at FROM teaching_slots s WHERE teacher=$1 AND starts_at>now() AND ${free} ORDER BY starts_at`,[u.id])).rows:[]
  const mineBooked=u?.role==='tutor'?(await db.query(`SELECT starts_at FROM teaching_slots s WHERE teacher=$1 AND starts_at>now() AND NOT ${free} ORDER BY starts_at`,[u.id])).rows:[]
  res.json({slots,booked,mine,mineBooked,role:u?.role})
 })
 app.post('/api/calendar',async(req,res)=>{
  const u=req.user,b=req.body
  valid(u,401)
  const c=await db.connect()
  const run=(sql,args)=>c.query(sql,args)
  const one=async(...args)=>(await run(...args)).rows[0]
  try{
   await run('BEGIN')
   if(['assign','submit','grade'].includes(b.action)){
    const submit=b.action==='submit'
    valid(u.role===(submit?'parent':'tutor'))
    valid(await one(`SELECT b.id FROM assessment_bookings b JOIN assessment_reports r ON r.booking_id=b.id
     WHERE b.id=$1 AND b.status='closed' AND b.cancelled_at IS NULL AND
     CASE WHEN $3 THEN b.account_id=$2 ELSE b.teacher_account=$2 END FOR UPDATE OF b`,[b.id,u.id,submit]))
    valid(typeof b.text==='string'&&b.text.trim().length>=(submit?1:5)&&b.text.length<=600&&!/@|https?:|www\.|wa\.me|t\.me|(?:\p{N}[\s().+-]*){7}/iu.test(b.text),400)
    const args=[b.id,b.text.trim()]
    if(b.action==='assign'){
     const date=new Date(b.due+'T00:00:00Z')
     valid(Number.isFinite(+date)&&date.toISOString().slice(0,10)===b.due&&b.due>=new Date(Date.now()+10800000).toISOString().slice(0,10),400)
     valid((await run('INSERT INTO homework(booking_id,task,due_date) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[...args,b.due])).rowCount,409)
    }else if(submit){
     valid((await run('UPDATE homework SET answer=$2,submitted_at=now() WHERE booking_id=$1 AND answer IS NULL',args)).rowCount,409)
    }else{
     valid(Number.isInteger(b.score)&&b.score>=0&&b.score<=100,400)
     valid((await run('UPDATE homework SET feedback=$2,score=$3,graded_at=now() WHERE booking_id=$1 AND answer IS NOT NULL AND score IS NULL',[...args,b.score])).rowCount,409)
    }
   }else if(b.action==='replace'){
    valid(u.role==='parent')
    const old=await one("SELECT * FROM assessment_bookings WHERE id=$1 AND account_id=$2 AND status='scheduled' AND intro_time=$3 FOR UPDATE",[b.id,u.id,b.previous])
    valid(old,409)
    const target=await one(`SELECT r.* FROM replacement_slots r JOIN teaching_slots s ON s.teacher=r.teacher_account AND s.starts_at=r.starts_at
     WHERE r.booking=$1 AND r.slug=$2 AND r.starts_at=$3 FOR UPDATE OF s`,[b.id,b.slug,b.slot])
    valid(target,409)
    await run("UPDATE assessment_bookings SET status='closed',cancelled_at=now() WHERE id=$1",[b.id])
    const created=await one(`INSERT INTO assessment_bookings(account_id,parent_name,parent_email,tutor_id,teacher_account,student_grade,curriculum_slug,status,intro_time,order_id,learner_id)
     VALUES($1,'Guardian',$2,$3,$4,$5,$6,'scheduled',$7,$8,$9) RETURNING id`,[u.id,u.email,target.tutor,target.teacher_account,old.student_grade,old.curriculum_slug,target.starts_at,old.order_id,old.learner_id])
    await run('INSERT INTO tutor_changes(original,replacement) VALUES($1,$2)',[old.id,created.id])
   }else if(['cancel','move'].includes(b.action)){
    valid(u.role==='parent')
    const row=await one(`SELECT teacher_account,offer_id,intro_time FROM assessment_bookings
      WHERE id=$1 AND account_id=$2 AND status='scheduled' AND teacher_account IS NOT NULL
      AND intro_time=$3 AND intro_time>now()+interval '10 minutes' FOR UPDATE`,[b.id,u.id,b.previous])
    valid(row,409)
    let target=null
    if(b.action==='move'){
     target=new Date(b.slot)
     valid(+target>Date.now()+600000&&+target!==+row.intro_time,400)
     valid(await one(`SELECT s.teacher FROM teaching_slots s JOIN tutors t ON t.teacher_account=s.teacher
       JOIN tutor_applications a ON a.id=t.application_id AND a.status='accepted'
       WHERE t.is_active AND t.is_verified AND s.teacher=$1 AND s.starts_at=$2 AND ${free} FOR UPDATE OF s`,[row.teacher_account,target]),409)
     await run('UPDATE assessment_bookings SET intro_time=$1 WHERE id=$2',[target,b.id])
     if(row.offer_id)await run('UPDATE learning_requests SET first_slot=$1 WHERE id=(SELECT request_id FROM teaching_offers WHERE id=$2)',[target,row.offer_id])
    }else{
     await run("UPDATE assessment_bookings SET status='closed',cancelled_at=now() WHERE id=$1",[b.id])
    }
    await run('INSERT INTO booking_changes(booking_id,actor,previous_time,new_time) VALUES($1,$2,$3,$4)',[b.id,u.id,row.intro_time,target])
   }else if(b.action==='schedule'){
    // The team gives a free assessment that was asked for without a time a tutor and one of that tutor's open times.
    valid(u.role==='admin')
    const row=await one("SELECT * FROM assessment_bookings WHERE id=$1 AND teacher_account IS NULL AND order_id IS NULL AND cancelled_at IS NULL AND status IN ('pending','contacted') FOR UPDATE",[b.id])
    valid(row,409)
    const slot=new Date(b.slot)
    valid(+slot>Date.now(),400)
    // A visitor may have asked before signing up. The class needs an account, because that is where the family joins it.
    const owner=row.account_id||(await one("SELECT id FROM accounts WHERE role='parent' AND disabled_at IS NULL AND lower(email)=lower($1)",[row.parent_email]))?.id
    valid(owner,409)
    const t=await one(`SELECT t.id,t.teacher_account FROM teaching_slots s JOIN tutors t ON t.teacher_account=s.teacher
      JOIN tutor_applications a ON a.id=t.application_id AND a.status='accepted'
      WHERE t.is_active AND t.is_verified AND t.slug=$1 AND s.starts_at=$2 AND ${free} FOR UPDATE OF s`,[b.slug,slot])
    valid(t,409)
    await run("UPDATE assessment_bookings SET status='scheduled',account_id=$2,tutor_id=$3,teacher_account=$4,intro_time=$5 WHERE id=$1",[b.id,owner,t.id,t.teacher_account,slot])
    await run("INSERT INTO review_log(admin_id,entity,item,status) VALUES($1,'assessment_bookings',$2,'tutor and time set')",[u.id,b.id])
   }else if(b.action==='tutorAbsent'){
    // The family waited and the tutor never opened the class. A paid lesson goes back to the package, and the team is told.
    valid(u.role==='parent')
    const row=await one(`UPDATE assessment_bookings b SET status='closed',cancelled_at=now(),no_show='tutor' WHERE id=$1 AND account_id=$2 AND status='scheduled' AND cancelled_at IS NULL
      AND teacher_account IS NOT NULL AND started_at IS NULL AND intro_time+$3::int*interval '1 minute'<=now() AND intro_time>now()-interval '7 days'
      AND NOT EXISTS(SELECT FROM lesson_funds f WHERE f.booking_id=b.id AND f.state NOT IN ('held','cancelled')) RETURNING id`,[b.id,u.id,WAIT_MINUTES])
    valid(row,409)
    await run("INSERT INTO alerts(owner_id,kind,ref) SELECT id,'noShow',$1 FROM accounts WHERE role='admin' ON CONFLICT DO NOTHING",[b.id])
   }else if(b.action==='studentAbsent'){
    // The tutor opened the class and waited. A free assessment can be booked again. A paid lesson stays used and the tutor earns it after the usual 24-hour review (049).
    valid(u.role==='tutor')
    const row=await one(`UPDATE assessment_bookings SET status='closed',no_show='student',attendance='absent',attendance_at=now(),attendance_auto=false WHERE id=$1 AND teacher_account=$2 AND status='scheduled' AND cancelled_at IS NULL
      AND started_at IS NOT NULL AND student_joined_at IS NULL AND intro_time+$3::int*interval '1 minute'<=now() RETURNING id,account_id,order_id`,[b.id,u.id,WAIT_MINUTES])
    valid(row,409)
    await run("INSERT INTO alerts(owner_id,kind,ref) VALUES($1,'missed',$2) ON CONFLICT DO NOTHING",[row.account_id,b.id])
    if(row.order_id)await run("INSERT INTO alerts(owner_id,kind,ref) SELECT id,'noShow',$1 FROM accounts WHERE role='admin' ON CONFLICT DO NOTHING",[b.id])
   }else if(b.action==='giveBack'){
    valid(u.role==='admin')
    // Possible until the tutor's share is in the balance. The tutor then earns nothing for this lesson.
    valid(await one(`UPDATE lesson_funds f SET state='cancelled' FROM assessment_bookings b WHERE f.booking_id=$1 AND b.id=f.booking_id
      AND b.no_show='student' AND b.cancelled_at IS NULL AND f.state IN ('held','audit','disputed') RETURNING f.booking_id`,[b.id]),409)
    await run("WITH e AS (UPDATE tutor_earnings SET state='void' WHERE booking_id=$1 RETURNING booking_id) INSERT INTO earning_events(booking_id,actor_id,decision) SELECT booking_id,$2,'void' FROM e",[b.id,u.id])
    await run('UPDATE assessment_bookings SET cancelled_at=now() WHERE id=$1',[b.id])
    await run("INSERT INTO review_log(admin_id,entity,item,status) VALUES($1,'assessment_bookings',$2,'missed lesson given back')",[u.id,b.id])
   }else if(b.action==='rate'){
    valid(u.role==='parent')
    valid(Number.isInteger(b.stars)&&b.stars>=1&&b.stars<=5,400)
    const comment=b.comment||null
    valid(!comment||(paragraph(comment)&&comment.trim().length>=10&&comment.length<=400&&!/www\.|whatsapp|t\.me/iu.test(comment)),400)
    valid((await run(`INSERT INTO lesson_ratings(booking_id,stars,comment_text,moderation)
     SELECT b.id,$3,$4::text,CASE WHEN $4::text IS NOT NULL THEN 'pending' END FROM assessment_bookings b JOIN assessment_reports r ON r.booking_id=b.id
     WHERE b.id=$1 AND b.account_id=$2 AND b.teacher_account IS NOT NULL AND b.status='closed'
     ON CONFLICT DO NOTHING`,[b.id,u.id,b.stars,comment?.trim()])).rowCount,409)
   }else if(b.action==='moderate'){
    valid(u.role==='admin')
    valid(['published','hidden'].includes(b.state),400)
    valid((await run("UPDATE lesson_ratings SET moderation=$2,reviewed_by=$3 WHERE booking_id=$1 AND moderation IN ('pending','published') AND moderation<>$2",[b.id,b.state,u.id])).rowCount,409)
   }else if(b.action==='publish'){
    valid(u.role==='admin')
    const a=await one("SELECT * FROM tutor_applications WHERE id=$1 AND status='accepted' AND account_id IS NOT NULL FOR UPDATE",[b.id])
    valid(a&&b.checked===true)
    if(!await mayPublish(one,a))throw Object.assign(Error(),{status:409,reason:'documents'})
    valid(paragraph(b.bio)&&[b.sar,b.aed].every(v=>Number.isInteger(v)&&v>0&&v<=30000)&&typeof b.languages==='string'&&b.languages.trim()&&b.languages.length<100,400)
    valid(Array.isArray(b.grades)&&b.grades.length&&b.grades.every(g=>['g6-8','g9-10','g11-12','university','adult'].includes(g)),400)
    const profile=await one(`INSERT INTO tutors(slug,application_id,teacher_account,full_name,origin_country,gender,languages,bio_en,years_experience,monthly_price_sar,monthly_price_aed,grades,is_verified)
     VALUES(gen_random_uuid()::text,$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,true)
     ON CONFLICT(teacher_account) DO UPDATE SET application_id=$1,full_name=$3,origin_country=$4,gender=$5,languages=$6,bio_en=$7,years_experience=$8,monthly_price_sar=$9,monthly_price_aed=$10,grades=$11,is_verified=true,is_active=true RETURNING id`,
     [a.id,a.account_id,a.full_name,a.country,a.gender,b.languages.split(',').map(v=>v.trim()).filter(Boolean),b.bio.trim(),a.years_experience,b.sar,b.aed,b.grades])
    if(b.video){
     valid(typeof b.video==='string'&&/^[a-zA-Z0-9_-]{1,80}\.(mp4|webm)$/.test(b.video),400)
     await run('UPDATE tutors SET intro_file=$1 WHERE id=$2',[b.video,profile.id])
    }else if(b.removeVideo===true)await run('UPDATE tutors SET intro_file=NULL WHERE id=$1',[profile.id])
    await run('DELETE FROM tutor_curricula WHERE tutor_id=$1',[profile.id])
    let count=0
    for(const code of new Set(a.curricula)){
      const matches=a.subjects.filter(s=>Object.hasOwn(subjects,code)&&subjects[code].includes(s))
      if(matches.length)count+=(await run('INSERT INTO tutor_curricula(tutor_id,curriculum_id,subjects) SELECT $1,id,$2 FROM curricula WHERE slug=$3',[profile.id,matches,code])).rowCount
    }
    valid(count,400)
    await run("INSERT INTO review_log(admin_id,entity,item,status) VALUES($1,'tutors',$2,'published')",[u.id,profile.id])
   }else if(b.action==='attendance'){
    valid(u.role==='tutor')
    valid(['present','late','absent'].includes(b.value),400)
    valid((await run(`UPDATE assessment_bookings SET attendance=$3,attendance_at=now(),attendance_auto=false
      WHERE id=$1 AND teacher_account=$2 AND cancelled_at IS NULL AND status IN ('scheduled','closed')
      AND intro_time+interval '1 hour'<=now()`,[b.id,u.id,b.value])).rowCount,409)
   }else if(b.action==='report'){
    valid(u.role==='tutor'&&paragraph(b.strengths)&&paragraph(b.next),400)
    const item=await one("UPDATE assessment_bookings SET status='closed' WHERE id=$1 AND teacher_account=$2 AND status='scheduled' AND intro_time<=now() AND (order_id IS NULL OR intro_time+interval '1 hour'<=now()) RETURNING id,curriculum_slug",[b.id,u.id])
    valid(item,409)
    if(b.subject)valid(Object.hasOwn(subjects,item.curriculum_slug)&&subjects[item.curriculum_slug].includes(b.subject),400)
    await run('INSERT INTO assessment_reports(booking_id,strengths,next_steps,subject) VALUES($1,$2,$3,$4)',[item.id,b.strengths,b.next,b.subject||null])
    if(process.env.WA_ENABLED==='true'&&process.env.WA_REPORT_TEMPLATE&&process.env.WA_TEMPLATE&&process.env.WA_TOKEN&&process.env.WA_GRAPH_VERSION&&process.env.WA_PHONE_ID&&process.env.VIZPROLMS_DEMO_EARLY!=='1')
     await run(`INSERT INTO report_outbox(booking_id,owner_id) SELECT b.id,b.account_id FROM assessment_bookings b JOIN wa_preferences p ON p.owner_id=b.account_id AND p.reports JOIN accounts a ON a.id=b.account_id AND a.verified_at IS NOT NULL WHERE b.id=$1 ON CONFLICT DO NOTHING`,[item.id])
    await run('SELECT settle_lessons()')
   }else{
    const slot=new Date(b.slot)
    valid(+slot>Date.now()&&+slot<=Date.now()+90*86400000&&+slot%3600000===0,400)
    const weeks=Number(b.weeks??1)
    valid(Number.isInteger(weeks)&&weeks>=1&&weeks<=8&&+slot+(weeks-1)*604800000<=Date.now()+90*86400000,400)
    if(b.action==='book'){
      valid(weeks===1||!!b.order,400)
      valid(u.role==='parent')
      if(b.learner)valid((await one('SELECT id FROM learners WHERE owner_id=$1 AND id=$2',[u.id,b.learner])))
      const t=await one(`SELECT t.teacher_account,t.id FROM tutors t JOIN tutor_applications a ON a.id=t.application_id JOIN teaching_slots s ON t.teacher_account=s.teacher
        WHERE t.slug=$1 AND s.starts_at=$2 AND t.is_active AND t.is_verified AND a.status='accepted' AND $3=ANY(t.grades)
        AND EXISTS(SELECT 1 FROM tutor_curricula tc JOIN curricula cu ON cu.id=tc.curriculum_id WHERE tc.tutor_id=t.id AND cu.slug=$4)
        FOR UPDATE OF s`,[b.slug,slot,b.grade,b.curriculum])
      valid(t,409)
      if(!b.order){
       // One free assessment with each tutor for each student. Missed or cancelled ones do not count.
       await run('SELECT id FROM accounts WHERE id=$1 FOR UPDATE',[u.id])
       if(await one('SELECT id FROM assessment_bookings WHERE account_id=$1 AND teacher_account=$2 AND learner_id IS NOT DISTINCT FROM $3 AND order_id IS NULL AND cancelled_at IS NULL AND no_show IS NULL LIMIT 1',[u.id,t.teacher_account,b.learner||null]))
        throw Object.assign(Error(),{status:409,reason:'assessed'})
      }
      if(b.order){
       const receipt=await one("SELECT * FROM package_orders WHERE id=$1 AND account_id=$2 AND status='paid' AND lesson_count IS NOT NULL AND credits_closed_at IS NULL AND environment=$3 AND (offer_id IS NULL OR EXISTS(SELECT FROM matched_plans m WHERE m.id=package_orders.offer_id AND m.tutor_id=$4 AND m.grade=$5 AND m.curriculum=$6 AND m.ready)) FOR UPDATE",[b.order,u.id,app.locals.paymentMode,t.teacher_account,b.grade,b.curriculum])
       valid(receipt)
       valid(!await one("SELECT id FROM support_cases WHERE order_id=$1 AND state='open'",[b.order]),409)
       const used=await one('SELECT count(*)::int AS n FROM assessment_bookings WHERE order_id=$1 AND cancelled_at IS NULL',[b.order])
       valid(used.n+weeks<=receipt.lesson_count,409)
      }
      for(let i=0;i<weeks;i++){
       const start=new Date(+slot+i*604800000)
       valid(await one('SELECT teacher FROM teaching_slots s WHERE teacher=$1 AND starts_at=$2 AND '+free+' FOR UPDATE',[t.teacher_account,start]),409)
      await run(`INSERT INTO assessment_bookings(account_id,parent_name,parent_email,tutor_id,teacher_account,student_grade,curriculum_slug,status,intro_time,order_id,learner_id)
        VALUES($1,'Guardian',$2,$3,$4,$5,$6,'scheduled',$7,$8,$9)`,[u.id,u.email,t.id,t.teacher_account,b.grade,b.curriculum,start,b.order||null,b.learner||null])
      }
    }else{
      valid(u.role==='tutor'&&await one("SELECT id FROM tutor_applications WHERE account_id=$1 AND status='accepted'",[u.id]))
      if(b.action==='add'){for(let i=0;i<weeks;i++)await run('INSERT INTO teaching_slots VALUES($1,$2) ON CONFLICT DO NOTHING',[u.id,new Date(+slot+i*604800000)])}
      else{valid(b.action==='remove',400);valid((await run('DELETE FROM teaching_slots s WHERE teacher=$1 AND starts_at=$2 AND '+free,[u.id,slot])).rowCount,409)}
    }
   }
   await run('COMMIT');res.json({ok:true})
  }catch(e){await run('ROLLBACK');if(e.code==='23505')e.status=409;throw e}finally{c.release()}
 })
}

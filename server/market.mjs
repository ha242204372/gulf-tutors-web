import {hub,settings} from './hub.mjs'
import {showDemo} from './demo.mjs'
export const subjects={igcse:['maths','physics','chemistry','biology','english','arabic'],ib:['maths','physics','chemistry','biology','english'],cbse:['maths','physics','chemistry','biology','english'],american:['maths','physics','chemistry','biology','english'],qudurat:['qudurat-quant','qudurat-verbal','tahsili','maths','physics','chemistry','biology'],quran:['quran','arabic']}
function guard(condition,status=403){if(!condition)throw Object.assign(new Error(),{status})}
const money=n=>Number.isInteger(n)&&n>=50&&n<=30000
const clean=(s,min=8)=>typeof s==='string'&&s.trim().length>=min&&s.length<=350&&!/@|https?:|wa\.me|whatsapp|telegram|skype|(?:\p{N}[\s().+-]*){7}/iu.test(s)
const quota=`SELECT greatest(0,10-count(*)::int) AS remaining FROM bid_usage WHERE tutor_id=$1 AND used_at>=date_trunc('month',now() AT TIME ZONE 'Asia/Riyadh') AT TIME ZONE 'Asia/Riyadh'`
// An award the tutor has not answered yet, still inside the 36 hours.
const liveAward='SELECT FROM teaching_offers WHERE request_id=$1 AND awarded_at IS NOT NULL AND accepted_at IS NULL AND declined_at IS NULL AND not_selected_at IS NULL AND accept_by>now()'
export function market(app,db){
 const demo=(process.env.VIZPROLMS_DEMO_EARLY==='1'||process.env.VIZPROLMS_TEST_HOLDS==='1')&&process.env.NODE_ENV==='development'&&!process.env.MOYASAR_SECRET_KEY
 hub(app,db,demo)
 const funding=demo?`,'demo',true,'hold',(SELECT json_build_object('amount',h.amount_minor,'reason',h.reason,'until',m.approved_at+interval '24 hours','state',
 CASE WHEN h.refunded_at IS NOT NULL THEN 'refunded' WHEN h.disputed_at IS NOT NULL THEN 'disputed'
 WHEN m.approved_at IS NULL THEN 'funded' WHEN now()<m.approved_at+interval '24 hours' THEN 'review' ELSE 'released' END)
 FROM demo_milestone_holds h WHERE h.offer_id=m.offer_id AND h.week=m.week)`:''
 app.get('/api/market',async(req,res)=>{
  const u=req.user
  if(!u)return res.json({role:null,requests:[]})
  const admin=u.role==='admin'
  // In production a real tutor is not offered requests that belong to demo or test parents.
  const demoRequests=showDemo()?'':"AND (EXISTS(SELECT FROM accounts WHERE id=$1 AND (test_account OR email LIKE '%@example.invalid')) OR NOT EXISTS(SELECT FROM accounts WHERE id=r.owner_id AND (test_account OR email LIKE '%@example.invalid'))) "
  // For the admin: how many tutors can see this request once it is published. The same rules as the tutor's own list below.
  const reach=`CASE WHEN $2 AND r.state IN ('pending','open') THEN (SELECT count(DISTINCT a.account_id)::int FROM tutor_applications a JOIN accounts t ON t.id=a.account_id
   WHERE a.status='accepted' AND t.disabled_at IS NULL AND (NOT r.female_only OR a.gender='female') AND r.curriculum=ANY(a.curricula) AND r.subject=ANY(a.subjects)
   ${showDemo()?'':"AND (t.test_account OR t.email LIKE '%@example.invalid' OR NOT EXISTS(SELECT FROM accounts WHERE id=r.owner_id AND (test_account OR email LIKE '%@example.invalid')))"}) END AS reach`
  const {rows}=await db.query(`SELECT ${reach},CASE WHEN r.owner_id=$1 THEN r.learner_id END learner_id,r.id,r.created_at,EXISTS(SELECT FROM saved_jobs sj WHERE sj.request_id=r.id AND sj.tutor_id=$1) saved,EXISTS(SELECT FROM teaching_offers f JOIN assessment_bookings ab ON ab.offer_id=f.id WHERE f.request_id=r.id AND ab.cancelled_at IS NOT NULL) AS cancelled,r.screening,r.baseline,r.min_budget,r.city,r.board,r.target_grade,r.exam_date::text,r.subject,r.grade,r.curriculum,r.other_curriculum,r.other_subject,r.study_times,r.currency,r.budget,r.first_slot,r.sessions,r.goal,r.female_only,r.state,CASE WHEN r.owner_id=$1 OR $2 THEN r.written_by IS NOT NULL END AS advised,
   (SELECT coalesce(json_agg(json_build_object('id',o.id,'mine',o.tutor_id=$1,'name',a.full_name,'country',a.country,'experience',a.years_experience,'verified',a.status='accepted','diagnostic',o.diagnostic,
   'checks',ARRAY(SELECT kind FROM tutor_checks WHERE application_id=a.id),
   'invited',o.invited_at,'started',o.intro_started,'promoted',CASE WHEN $3 THEN o.demo_highlight ELSE EXISTS(SELECT FROM offer_promotions p WHERE p.offer_id=o.id AND p.environment=$4 AND p.status='paid') END,
   'rating',(SELECT round(avg(lr.stars),1) FROM lesson_ratings lr JOIN assessment_bookings ab ON ab.id=lr.booking_id WHERE ab.teacher_account=o.tutor_id AND ab.status='closed' AND lr.moderation='published'),
   'milestones',(SELECT json_agg(json_build_object('week',m.week,'objective',m.objective,'evidence',m.evidence,'approved',m.approved_at${funding}) ORDER BY week) FROM job_milestones m WHERE m.offer_id=o.id),
   'weekly',o.weekly,'intro',(SELECT id FROM class_files WHERE application_id=a.id AND published),'profile',(SELECT bio_en FROM tutors WHERE application_id=a.id AND is_verified AND is_active),'plan',o.plan,'amount',o.amount,'shortlisted',o.shortlisted,'awarded',o.awarded_at,'acceptBy',o.accept_by,'accepted',o.accepted_at,'declined',o.declined_at,'notSelected',o.not_selected_at,'assessed',b.status='closed','paid',(SELECT po.id FROM package_orders po WHERE po.offer_id=o.id AND po.status='paid' ORDER BY po.created_at DESC LIMIT 1),'booked',b.id IS NOT NULL) ORDER BY o.shortlisted DESC),'[]')
    FROM teaching_offers o JOIN tutor_applications a ON o.application_id=a.id LEFT JOIN assessment_bookings b ON b.offer_id=o.id
    WHERE o.request_id=r.id AND (r.owner_id=$1 OR o.tutor_id=$1 OR $2)) offers
    FROM learning_requests r WHERE r.owner_id=$1 OR $2 OR
    EXISTS(SELECT 1 FROM teaching_offers WHERE tutor_id=$1 AND request_id=r.id) OR
    (r.state='open' AND r.first_slot>now() ${demoRequests}AND EXISTS(SELECT 1 FROM tutor_applications a WHERE a.account_id=$1 AND a.status='accepted' AND (NOT r.female_only OR a.gender='female') AND r.curriculum=ANY(a.curricula) AND r.subject=ANY(a.subjects)))
    ORDER BY r.created_at DESC`,[u.id,admin,demo,settings(app,demo).payments])
  res.json({setup:settings(app,demo),role:u.role,remaining:u.role==='tutor'?(await db.query(quota,[u.id])).rows[0].remaining:null,requests:rows,learners:(await db.query('SELECT id,nickname,curriculum,other_curriculum,grade,subjects,other_subject,study_times FROM learners WHERE owner_id=$1 ORDER BY created_at',[u.id])).rows})
 })
 app.post('/api/market',async(req,res)=>{
  const u=req.user,b=req.body
  guard(u,401)
  const client=await db.connect()
  const sql=(q,args)=>client.query(q,args)
  try{
   await sql('BEGIN')
   if(b.action==='create'){
    // An advisor writes the request during a call the parent asked for. It belongs to the parent, who chooses the tutor.
    const advisor=u.role==='admin'
    guard(u.role==='parent'||advisor)
    guard(!advisor||/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(b.call),400)
    const [call]=advisor?(await sql("SELECT id,owner_id FROM call_requests WHERE id=$1 AND state='waiting' FOR UPDATE",[b.call])).rows:[]
    guard(!advisor||call,409)
    const owner=advisor?call.owner_id:u.id
    const [child]=b.learner?(await sql('SELECT study_times FROM learners WHERE id=$1 AND owner_id=$2',[b.learner,owner])).rows:[]
    guard(!b.learner||child)
    const time=new Date(b.slot)
    const otherText=(v)=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=120
    const isOther=b.curriculum==='other'||b.subject==='other'
    // "Other" is either a whole course the list does not have, or a subject missing from a listed curriculum.
    guard(!isOther||b.subject==='other'&&otherText(b.other_subject)&&(b.curriculum==='other'?otherText(b.other_curriculum):Object.hasOwn(subjects,b.curriculum)),400)
    guard((isOther||Object.hasOwn(subjects,b.curriculum)&&subjects[b.curriculum].includes(b.subject))&&['g6-8','g9-10','g11-12','university','adult'].includes(b.grade)&&['SAR','AED'].includes(b.currency)&&money(b.budget)&&Number.isInteger(b.sessions)&&b.sessions>0&&b.sessions<=24&&+time>Date.now()&&+time%3600000===0&&['exam','foundation','revision'].includes(b.goal),400)
    guard(!b.city||['Riyadh','Dammam','Jeddah','Dubai','Abu Dhabi','Sharjah','Doha','Kuwait City'].includes(b.city),400)
    guard(!b.board||(b.curriculum==='igcse'&&['Cambridge','Edexcel'].includes(b.board)),400)
    guard(!b.screening||clean(b.screening),400)
    guard(!b.baseline||typeof b.baseline==='string'&&/^(?:A\*|[A-F]|[0-9]{1,2}%?|100%?)$/.test(b.baseline),400)
    guard(!b.minimum||money(b.minimum)&&b.minimum<=b.budget,400)
    const target=b.target||null,exam=b.exam||null
    if(target)guard(typeof target==='string'&&/^(?:A\*|[A-F]|[1-9]\d?%?|100%?)$/.test(target),400)
    if(exam){
     const day=new Date(exam+'T00:00:00Z')
     const local=new Date(+time+(b.zone==='Dubai'?4:3)*3600000)
     guard(typeof exam==='string'&&Number.isFinite(+day)&&day.toISOString().slice(0,10)===exam&&exam>local.toISOString().slice(0,10),400)
    }
    const [made]=(await sql('INSERT INTO learning_requests(owner_id,curriculum,subject,grade,female_only,sessions,budget,currency,first_slot,goal,target_grade,exam_date,learner_id,city,board,screening,baseline,min_budget,other_curriculum,other_subject,study_times,written_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22) RETURNING id',[owner,b.curriculum,b.subject,b.grade,!!b.female,b.sessions,b.budget,b.currency,time,b.goal,target,exam,b.learner||null,b.city||null,b.board||null,b.screening||null,b.baseline||null,b.minimum||null,isOther&&b.curriculum==='other'?b.other_curriculum.trim():null,isOther&&b.subject==='other'?b.other_subject.trim():null,child?.study_times||[],advisor?u.id:null])).rows
    if(advisor){
     // The team already spoke to the parent, so there is nothing left to check. Only an "other" subject waits, until it is matched to the list.
     if(!isOther)await sql("UPDATE learning_requests SET state='open' WHERE id=$1",[made.id])
     await sql("UPDATE call_requests SET state='done',ended_at=now(),request_id=$2,handled_by=$3 WHERE id=$1",[call.id,made.id,u.id])
     await sql("INSERT INTO alerts(owner_id,kind,ref) VALUES($1,'advisorRequest',$2)",[owner,made.id])
     await sql("INSERT INTO review_log(admin_id,entity,item,status) VALUES($1,'learning_requests',$2,'written for the parent')",[u.id,made.id])
    }
   }else{
    const [r]=(await sql('SELECT * FROM learning_requests WHERE id=$1 FOR UPDATE',[b.id])).rows
    guard(r,404)
    if(b.action==='saveJob'){
     guard(u.role==='tutor'&&typeof b.saved==='boolean')
     if(b.saved){
      guard(r.state==='open'&&r.first_slot>new Date(),409)
      guard((await sql("SELECT FROM tutor_applications WHERE account_id=$1 AND status='accepted' AND (NOT $2 OR gender='female') AND $3=ANY(curricula) AND $4=ANY(subjects)",[u.id,r.female_only,r.curriculum,r.subject])).rowCount)
      await sql('INSERT INTO saved_jobs(tutor_id,request_id) VALUES($1,$2) ON CONFLICT DO NOTHING',[u.id,r.id])
     }else await sql('DELETE FROM saved_jobs WHERE tutor_id=$1 AND request_id=$2',[u.id,r.id])
    }else if(['evidence','approveWeek','fundDemo','disputeDemo','refundDemo'].includes(b.action)){
     guard(r.state==='matched'&&Number.isInteger(b.week))
     const offer=(await sql('SELECT o.* FROM teaching_offers o JOIN assessment_bookings b ON b.offer_id=o.id WHERE o.request_id=$1 AND o.id=$2 AND b.cancelled_at IS NULL',[r.id,b.offer])).rows[0]
     guard(offer)
     const keys=[offer.id,b.week]
     if(b.action==='fundDemo'){
      guard(demo&&u.role==='parent'&&r.owner_id===u.id&&offer.shortlisted)
      guard((await sql(`INSERT INTO demo_milestone_holds(offer_id,week,amount_minor)
       SELECT offer_id,week,$3 FROM job_milestones m WHERE offer_id=$1 AND week=$2 AND approved_at IS NULL
       AND NOT EXISTS(SELECT FROM job_milestones prev WHERE prev.offer_id=m.offer_id AND prev.week<m.week AND prev.approved_at IS NULL)`,[...keys,offer.amount*25])).rowCount,409)
     }else if(b.action==='disputeDemo'){
      guard(demo&&u.role==='parent'&&r.owner_id===u.id)
      guard(clean(b.reason),400)
      guard((await sql(`UPDATE demo_milestone_holds h SET disputed_at=clock_timestamp(),reason=$3 FROM job_milestones m
       WHERE h.offer_id=$1 AND h.week=$2 AND m.offer_id=h.offer_id AND m.week=h.week AND h.disputed_at IS NULL
       AND (m.approved_at IS NULL OR clock_timestamp()<m.approved_at+interval '24 hours')`,[...keys,b.reason.trim()])).rowCount,409)
     }else if(b.action==='refundDemo'){
      guard(demo&&u.role==='admin')
      guard((await sql('UPDATE demo_milestone_holds SET refunded_at=now(),resolved_by=$3 WHERE offer_id=$1 AND week=$2 AND disputed_at IS NOT NULL AND refunded_at IS NULL',[...keys,u.id])).rowCount,409)
     }else{
     if(demo)guard(!(await sql('SELECT FROM demo_milestone_holds WHERE offer_id=$1 AND week=$2 AND disputed_at IS NOT NULL AND refunded_at IS NULL',keys)).rowCount,409)
     if(b.action==='evidence'){
      guard(offer.tutor_id===u.id&&clean(b.evidence))
      guard((await sql('UPDATE job_milestones SET evidence=$3,submitted_at=now() WHERE offer_id=$1 AND week=$2 AND approved_at IS NULL',[offer.id,b.week,b.evidence])).rowCount,409)
     }else{
      guard(r.owner_id===u.id)
      guard((await sql('UPDATE job_milestones SET approved_at=now() WHERE offer_id=$1 AND week=$2 AND evidence IS NOT NULL AND approved_at IS NULL',[offer.id,b.week])).rowCount,409)
     }
     }
    }else if(b.action==='classify'){
     // An admin sets the real curriculum and subject for an "other" request, so tutors can match it.
     guard(u.role==='admin'&&r.state==='pending'&&(r.curriculum==='other'||r.subject==='other'))
     guard(Object.hasOwn(subjects,b.curriculum)&&subjects[b.curriculum].includes(b.subject),400)
     await sql('UPDATE learning_requests SET curriculum=$1,subject=$2 WHERE id=$3',[b.curriculum,b.subject,r.id])
     await sql("INSERT INTO review_log(admin_id,entity,item,status) VALUES($1,'learning_requests',$2,$3)",[u.id,r.id,'classified: '+b.curriculum+'/'+b.subject])
    }else if(b.action==='publish'){
     guard(u.role==='admin')
     guard(r.state==='pending'&&r.curriculum!=='other'&&r.subject!=='other',409)
     await sql("UPDATE learning_requests SET state='open' WHERE id=$1",[r.id])
     await sql("INSERT INTO review_log(admin_id,entity,item,status) VALUES($1,'learning_requests',$2,'publish')",[u.id,r.id])
    }else if(b.action==='close'){
     // The parent can close their own request. A tutor who was just awarded gets to answer first.
     const admin=u.role==='admin'
     guard(admin||r.owner_id===u.id)
     guard(['pending','open'].includes(r.state),409)
     guard(admin||!(await sql(liveAward,[r.id])).rowCount,409)
     await sql("UPDATE learning_requests SET state='closed' WHERE id=$1",[r.id])
     const bids=(await sql('UPDATE teaching_offers SET not_selected_at=now() WHERE request_id=$1 AND accepted_at IS NULL AND declined_at IS NULL AND not_selected_at IS NULL RETURNING id,tutor_id',[r.id])).rows
     for(const x of bids)await sql("INSERT INTO alerts(owner_id,kind,ref) VALUES($1,'requestClosed',$2) ON CONFLICT DO NOTHING",[x.tutor_id,x.id])
     if(admin)await sql("INSERT INTO review_log(admin_id,entity,item,status) VALUES($1,'learning_requests',$2,'close')",[u.id,r.id])
    }else if(b.action==='retime'){
     // A request whose first lesson time has passed takes no bids or awards. A new time puts it back to work.
     guard(r.owner_id===u.id)
     guard(['pending','open'].includes(r.state),409)
     guard(!(await sql(liveAward,[r.id])).rowCount,409)
     const time=new Date(b.slot)
     guard(+time>Date.now()&&+time%3600000===0,400)
     guard(!r.exam_date||+new Date(r.exam_date)>+time,400)
     await sql('UPDATE learning_requests SET first_slot=$2 WHERE id=$1',[r.id,time])
    }else{
     guard(r.state==='open'&&r.first_slot>new Date(),409)
     if(b.action==='offer'){
      guard(u.role==='tutor')
      const [a]=(await sql("SELECT id FROM tutor_applications WHERE account_id=$1 AND status='accepted' AND ($2=false OR gender='female') AND $3=ANY(curricula) AND $4=ANY(subjects) LIMIT 1 FOR SHARE",[u.id,r.female_only,r.curriculum,r.subject])).rows
      guard(a)
      guard(!r.screening||clean(b.diagnostic)&&Array.isArray(b.weekly),400)
      guard(!b.diagnostic||clean(b.diagnostic),400)
      guard(!r.min_budget||b.amount>=r.min_budget,400)
      await sql('SELECT id FROM accounts WHERE id=$1 FOR UPDATE',[u.id])
      guard((await sql(quota,[u.id])).rows[0].remaining>0,429)
      if(b.weekly!==undefined){
       guard(Array.isArray(b.weekly)&&b.weekly.length===4&&b.weekly.every(x=>typeof x==='string'&&x.trim().length>=5&&x.length<=200),400)
       b.plan=b.weekly.map(x=>x.trim()).join('\n')
      }
      guard(money(b.amount)&&b.amount<=r.budget&&typeof b.plan==='string'&&b.plan.trim().length>=12&&b.plan.length<=900&&!/@|https?:|wa\.me|whatsapp|skype|(?:\p{N}[\s().+-]*){7}/iu.test(b.plan),400)
      const placed=(await sql('INSERT INTO teaching_offers(request_id,application_id,tutor_id,plan,amount,weekly,diagnostic) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id',[r.id,a.id,u.id,b.plan.trim(),b.amount,b.weekly||null,b.diagnostic||null])).rows[0]
      await sql('INSERT INTO bid_usage(offer_id,tutor_id) VALUES($1,$2)',[placed.id,u.id])
      if(b.weekly)await sql('INSERT INTO job_milestones(offer_id,week,objective) SELECT $1,n,x FROM unnest($2::text[]) WITH ORDINALITY AS v(x,n)',[placed.id,b.weekly])
     }else if(b.action==='withdraw'){
      // A tutor can take back a bid until the parent acts on it. The monthly credit comes back.
      guard(u.role==='tutor')
      const [o]=(await sql(`SELECT id FROM teaching_offers WHERE id=$1 AND request_id=$2 AND tutor_id=$3 AND NOT shortlisted
       AND awarded_at IS NULL AND invited_at IS NULL AND intro_started IS NULL FOR UPDATE`,[b.offer,r.id,u.id])).rows
      guard(o,409)
      guard(!(await sql('SELECT FROM assessment_bookings WHERE offer_id=$1',[o.id])).rowCount,409)
      guard(!(await sql("SELECT FROM offer_promotions WHERE offer_id=$1 AND status IN ('creating','open','paid')",[o.id])).rowCount,409)
      for(const table of ['bid_usage','offer_promotions','job_milestones'])await sql('DELETE FROM '+table+' WHERE offer_id=$1',[o.id])
      await sql('DELETE FROM teaching_offers WHERE id=$1',[o.id])
     }else if(b.action==='accept'||b.action==='decline'){
      // Only the tutor who received the award answers it, within 36 hours.
      const [o]=(await sql("SELECT o.* FROM teaching_offers o WHERE o.id=$1 AND o.request_id=$2 AND o.tutor_id=$3 FOR UPDATE",[b.offer,r.id,u.id])).rows
      guard(o)
      guard(o.awarded_at&&!o.accepted_at&&!o.declined_at&&!o.not_selected_at&&new Date(o.accept_by)>new Date(),409)
      if(b.action==='decline'){
       await sql('UPDATE teaching_offers SET declined_at=now() WHERE id=$1',[o.id])
       await sql("INSERT INTO alerts(owner_id,kind,ref) VALUES($1,'declined',$2)",[r.owner_id,o.id])
      }else{
       guard(r.state==='open'&&new Date(r.first_slot)>new Date(),409)
       const [owner]=(await sql('SELECT email FROM accounts WHERE id=$1',[r.owner_id])).rows
       guard(owner)
       await sql(`INSERT INTO assessment_bookings(account_id,parent_name,parent_email,student_grade,curriculum_slug,preferred_gender,status,offer_id,intro_time,teacher_account,learner_id)
       VALUES($1,'Guardian',$2,$3,$4,$5,'scheduled',$6,$7,$8,$9)`,[r.owner_id,owner.email,r.grade,r.curriculum,r.female_only?'female':'any',o.id,r.first_slot,o.tutor_id,r.learner_id])
       await sql('UPDATE teaching_offers SET accepted_at=now() WHERE id=$1',[o.id])
       await sql("UPDATE learning_requests SET state='matched' WHERE id=$1",[r.id])
       await sql("INSERT INTO alerts(owner_id,kind,ref) VALUES($1,'accepted',$2)",[r.owner_id,o.id])
       const others=(await sql("UPDATE teaching_offers SET not_selected_at=now() WHERE request_id=$1 AND id<>$2 AND accepted_at IS NULL AND declined_at IS NULL AND not_selected_at IS NULL RETURNING id,tutor_id",[r.id,o.id])).rows
       for(const x of others)await sql("INSERT INTO alerts(owner_id,kind,ref) VALUES($1,'notSelected',$2)",[x.tutor_id,x.id])
      }
     }else{
      // The parent owns the request. An admin may also shortlist or award on the parent's behalf, but only with a reason on record.
      const adminAct=u.role==='admin'&&['shortlist','book'].includes(b.action)
      guard(r.owner_id===u.id||adminAct)
      if(adminAct&&b.action==='book')guard(typeof b.reason==='string'&&b.reason.trim().length>=10,400)
      const [o]=(await sql("SELECT o.* FROM teaching_offers o JOIN tutor_applications a ON a.id=o.application_id WHERE o.id=$1 AND request_id=$2 AND a.status='accepted' FOR SHARE",[b.offer,r.id])).rows
      guard(o)
      if(adminAct)await sql("INSERT INTO review_log(admin_id,entity,item,status) VALUES($1,'learning_requests',$2,$3)",[u.id,r.id,(b.action==='book'?'awarded_by_admin: ':'shortlisted_by_admin: ')+String(b.reason||'').trim().slice(0,300)])
      if(b.action==='shortlist'){
       guard(!o.accepted_at&&!o.not_selected_at&&!(o.awarded_at&&!o.declined_at&&new Date(o.accept_by)>new Date()),409)
       await sql('UPDATE teaching_offers SET shortlisted=NOT shortlisted WHERE id=$1',[o.id])
      }
      else{
       // Award: the tutor has 36 hours to accept. Only one active award per request, and the booking waits for acceptance.
       guard(b.action==='book'&&o.shortlisted&&!o.accepted_at&&!o.declined_at&&!o.not_selected_at,409)
       guard(r.state==='open'&&new Date(r.first_slot)>new Date(),409)
       guard(!(await sql(liveAward,[r.id])).rowCount,409)
       await sql("UPDATE teaching_offers SET awarded_at=now(),accept_by=now()+interval '36 hours' WHERE id=$1",[o.id])
       await sql("INSERT INTO alerts(owner_id,kind,ref) VALUES($1,'awarded',$2) ON CONFLICT(owner_id,kind,ref) DO UPDATE SET created_at=now(),seen_at=NULL",[o.tutor_id,o.id])
      }
     }
    }
   }
   await sql('COMMIT')
   res.json({ok:true})
  }catch(e){await sql('ROLLBACK');if(e.code==='23505')e.status=409;throw e}
  finally{client.release()}
 })
}

const requireOk=(v,status=400)=>{if(!v)throw Object.assign(Error(),{status})}
const str=(x,max=150)=>typeof x==='string'&&x.trim()&&x.length<=max
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x)
export function lms(app,db){
 app.get('/api/certificate/:id',async(req,res)=>{
  requireOk(uuid(req.params.id))
  const row=(await db.query('SELECT x.id,x.issued_at,c.title FROM course_certificates x JOIN course_batches b ON b.id=x.batch_id JOIN courses c ON c.id=b.course_id WHERE x.id=$1',[req.params.id])).rows[0]
  requireOk(row,404);res.json(row)
 })
 app.get('/api/study',async(req,res)=>{
  const u=req.user
  requireOk(u,403)
  const rows=(await db.query(`SELECT DISTINCT b.id,c.title FROM course_batches b JOIN courses c ON c.id=b.course_id
   JOIN batch_instructors i ON i.batch_id=b.id JOIN tutors t ON t.id=i.tutor_id
   WHERE $2 OR (t.teacher_account=$1 AND t.is_active AND t.is_verified) OR EXISTS(SELECT FROM batch_enrollments WHERE batch_id=b.id AND owner_id=$1)
   ORDER BY c.title`,[u.id,u.role==='admin'])).rows
  res.json(rows)
 })
 app.post('/api/study',async(req,res)=>{
  const u=req.user,{batch,learner,action,title,notes,chapter,topic,prompt,choices,correct,kind,minutes,ids,id,question,choice}=req.body
  requireOk(u&&uuid(batch),403)
  const client=await db.connect()
  const q=async(sql,args)=>(await client.query(sql,args)).rows
  try{
   await q('BEGIN')
   const [b]=await q(`SELECT b.*,c.title FROM course_batches b JOIN courses c ON c.id=b.course_id
    WHERE b.id=$1 AND invite IS NULL FOR UPDATE OF b`,[batch])
   requireOk(b,404)
   const staff=u.role==='admin'||(u.role==='tutor'&&(await q('SELECT FROM batch_instructors i JOIN tutors t ON t.id=i.tutor_id WHERE i.batch_id=$1 AND t.teacher_account=$2 AND t.is_verified AND t.is_active',[batch,u.id])).length>0)
   const pair=[batch,staff?null:learner]
   if(!staff)requireOk(u.role==='parent'&&uuid(learner)&&(await q('SELECT FROM batch_enrollments WHERE batch_id=$1 AND learner_id=$2 AND owner_id=$3',[...pair,u.id])).length,403)
   if(['lesson','question','assessment','publish'].includes(action)){
    requireOk(staff&&!b.syllabus_live,403)
    if(action==='lesson'){
     requireOk(str(chapter)&&str(title)&&str(notes,8000))
     let [m]=await q('SELECT id FROM course_modules WHERE course_id=$1 AND title=$2',[b.course_id,chapter])
     if(!m)[m]=await q('INSERT INTO course_modules(course_id,title,position) SELECT $1,$2,count(*)+1 FROM course_modules WHERE course_id=$1 RETURNING id',[b.course_id,chapter])
     await q('INSERT INTO course_lessons(module_id,title,notes,position) SELECT $1,$2,$3,count(*)+1 FROM course_lessons WHERE module_id=$1',[m.id,title,notes])
    }else if(action==='question'){
     requireOk(str(topic)&&str(prompt,1200)&&Array.isArray(choices)&&choices.length===4&&choices.every(x=>str(x,350))&&new Set(choices.map(x=>x.trim())).size===4&&[0,1,2,3].includes(correct))
     await q('INSERT INTO question_bank(batch_id,topic,prompt,choices,correct) VALUES($1,$2,$3,$4,$5)',[batch,topic,prompt,JSON.stringify(choices),correct])
    }else if(action==='assessment'){
     requireOk(str(title)&&['quiz','mock','exam'].includes(kind)&&Number.isInteger(minutes)&&minutes>=1&&minutes<=180&&Array.isArray(ids)&&ids.length&&ids.length<=100&&ids.every(uuid)&&new Set(ids).size===ids.length)
     requireOk((await q('SELECT id FROM question_bank WHERE batch_id=$1 AND id=ANY($2)',[batch,ids])).length===ids.length)
     const [a]=await q('INSERT INTO course_assessments(batch_id,title,minutes,kind) VALUES($1,$2,$3,$4) RETURNING id',[batch,title,minutes,kind])
     await q('INSERT INTO assessment_items SELECT $1,$2,x,n FROM unnest($3::uuid[]) WITH ORDINALITY AS v(x,n)',[batch,a.id,ids])
    }else{
     requireOk((await q('SELECT FROM course_modules m JOIN course_lessons l ON l.module_id=m.id WHERE m.course_id=$1',[b.course_id])).length&&(await q('SELECT FROM course_assessments WHERE batch_id=$1',[batch])).length)
     await q('UPDATE course_batches SET syllabus_live=true WHERE id=$1',[batch]);b.syllabus_live=true
    }
   }else if(action!=='read')requireOk(!staff&&b.syllabus_live&&uuid(id),403)
   if(action==='complete'){
    requireOk((await q('SELECT FROM course_lessons l JOIN course_modules m ON m.id=l.module_id WHERE l.id=$1 AND m.course_id=$2',[id,b.course_id])).length)
    await q('INSERT INTO lesson_checks VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[...pair,id])
   }
   if(action==='start'){
    const [a]=await q('SELECT * FROM course_assessments WHERE id=$1 AND batch_id=$2',[id,batch]);requireOk(a)
    requireOk(!(await q('SELECT FROM assessment_attempts WHERE assessment_id=$1 AND learner_id=$2 AND (score IS NULL OR score>=70)',[id,learner])).length,409)
    await q("INSERT INTO assessment_attempts(batch_id,learner_id,assessment_id,deadline) VALUES($1,$2,$3,now()+$4*interval '1 minute')",[...pair,id,a.minutes])
   }
   if(action==='answer'){
    requireOk(uuid(question)&&[0,1,2,3].includes(choice))
    await q(`UPDATE assessment_attempts a SET answers=answers||jsonb_build_object($4::text,$5::int)
     WHERE batch_id=$1 AND learner_id=$2 AND id=$3 AND score IS NULL AND deadline>clock_timestamp()
     AND EXISTS(SELECT FROM assessment_items WHERE assessment_id=a.assessment_id AND question_id=$4::text::uuid)`,[...pair,id,question,choice])
   }
   await q(`UPDATE assessment_attempts a SET submitted_at=now(),score=(
    SELECT floor(100.0*count(*) FILTER(WHERE a.answers->>q.id::text=q.correct::text)/nullif(count(*),0))
    FROM assessment_items i JOIN question_bank q ON q.id=i.question_id WHERE i.assessment_id=a.assessment_id)
    WHERE a.batch_id=$1 AND a.score IS NULL AND (a.deadline<=clock_timestamp() OR (a.learner_id=$2 AND a.id=$3))`,[...pair,action==='submit'?id:null])
   const visible=staff||b.syllabus_live
   const lessons=visible?await q(`SELECT l.id,l.title,l.notes,m.title chapter,EXISTS(SELECT FROM lesson_checks WHERE lesson_id=l.id AND learner_id=$2 AND batch_id=$3) done
    FROM course_modules m JOIN course_lessons l ON l.module_id=m.id WHERE m.course_id=$1 ORDER BY m.position,l.position`,[b.course_id,pair[1],batch]):[]
   const exams=visible?await q(`SELECT e.*,max(a.score)::int best,round(avg(a.score))::int average,count(a.score)::int attempts
    FROM course_assessments e LEFT JOIN assessment_attempts a ON a.assessment_id=e.id AND ($2::uuid IS NULL OR a.learner_id=$2)
    WHERE e.batch_id=$1 GROUP BY e.id ORDER BY e.title`,pair):[]
   const active=staff?[]:await q(`SELECT a.id,a.assessment_id,a.answers,a.deadline,json_agg(json_build_object('id',q.id,'prompt',q.prompt,'choices',q.choices) ORDER BY i.position) questions
    FROM assessment_attempts a JOIN assessment_items i ON i.assessment_id=a.assessment_id JOIN question_bank q ON q.id=i.question_id
    WHERE a.batch_id=$1 AND a.learner_id=$2 AND a.score IS NULL GROUP BY a.id`,pair)
   const topics=await q(`SELECT q.topic,count(*)::int total,count(*) FILTER(WHERE a.answers->>q.id::text=q.correct::text)::int hits
    FROM assessment_attempts a JOIN assessment_items i ON i.assessment_id=a.assessment_id JOIN question_bank q ON q.id=i.question_id
    WHERE a.batch_id=$1 AND ($2::uuid IS NULL OR a.learner_id=$2) AND a.score IS NOT NULL GROUP BY q.topic`,pair)
   if(!staff&&b.syllabus_live&&lessons.length&&lessons.every(l=>l.done)&&exams.length&&exams.every(e=>e.best>=70))
    await q('INSERT INTO course_certificates(batch_id,learner_id) VALUES($1,$2) ON CONFLICT DO NOTHING',pair)
   const [certificate]=await q('SELECT id,issued_at FROM course_certificates WHERE batch_id=$1 AND learner_id=$2',pair)
   const bank=staff?await q('SELECT * FROM question_bank WHERE batch_id=$1 ORDER BY topic,prompt',[batch]):[]
   await q('COMMIT')
   res.json({staff,live:b.syllabus_live,title:b.title,lessons,exams,bank,active,topics,certificate,now:Date.now()})
  }catch(e){await q('ROLLBACK');throw e}finally{client.release()}
 })
}

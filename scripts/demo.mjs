import express from 'express'
import {spawn} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import pg from 'pg'
import {requireDatabaseUrl} from './load-env.mjs'
import {vet} from './tutor-docs.mjs'
const u=new URL(requireDatabaseUrl())
assert(['localhost','127.0.0.1'].includes(u.hostname))
const schema='demo_'+randomUUID().replaceAll('-','')
const c=new pg.Client({connectionString:u.href})
await c.connect()
let child
try{
await c.query('CREATE SCHEMA '+schema)
await c.query('SET search_path TO '+schema)
for(let f of readdirSync('db/migrations').filter(x=>x.endsWith('.sql')).sort())await c.query(readFileSync('db/migrations/'+f,'utf8'))
u.searchParams.set('options','-c search_path='+schema)
child=spawn(process.execPath,['server/index.mjs'],{env:{...process.env,VIZPROLMS_DEMO_EARLY:'1',VIZPROLMS_PORT:'4094',DATABASE_URL:u.href,MOYASAR_SECRET_KEY:'',BIND_HOST:'127.0.0.1',NODE_ENV:'development'}})
await new Promise((ok,no)=>{child.stdout.once('data',ok);child.once('exit',()=>no(Error('server not started')))})
let cookie=''
async function call(route,body,status=200){
let r=await fetch('http://127.0.0.1:4094/api/'+route,{headers:{cookie,'content-type':'application/json'},method:body?'POST':'GET',body:JSON.stringify(body)})
if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
assert.equal(r.status,status,route+' '+body?.action+' '+r.status)
return r.headers.get('content-type')?.includes('application/json') ? r.json() : r.text()
}
const password=randomUUID()
const register=async(role,name)=>{cookie='';await call('account',{email:name+'@example.invalid',role,password,action:'register'});return cookie}
const parent=await register('parent','parent')
await call('family',{action:'create',nickname:'Amal'})
await call('family',{action:'create',nickname:'Omar'})
await call('family',{action:'create',nickname:'amal'},409)
const [amal,omar]=(await call('workspace')).learners
assert.equal(amal.nickname,'Amal')
await call('bookings',{parent_name:'Demo',parent_email:'parent@example.invalid',student_grade:'10',curriculum_slug:'igcse'},201)
const goalRequest={learner:amal.id,action:'create',curriculum:'igcse',subject:'maths',grade:'g9-10',goal:'exam',female:true,budget:800,currency:'SAR',sessions:8,slot:new Date(Math.ceil(Date.now()/3600000+48)*3600000)}
await call('market',{...goalRequest,exam:'2020-01-01'},400)
await call('market',{...goalRequest,target:'101%'},400)
const examDay=new Date(Date.now()+30*86400000).toISOString().slice(0,10)
await call('market',{...goalRequest,target:'A*',exam:examDay})
const savedGoal=(await call('market')).requests[0]
assert.equal(savedGoal.target_grade,'A*')
assert.equal(savedGoal.exam_date,examDay)
console.log('PASS exam date and target grade')
const id=(await call('market')).requests[0].id
await call('market',{action:'publish',id},403)
const tutor=await register('tutor','tutor')
const roster=JSON.parse(readFileSync('scripts/demo-tutors.json','utf8'))
const app=(await call('tutor-applications',roster[0],201)).application.id
const admin=await register('parent','admin')
await c.query("UPDATE accounts SET role='admin' WHERE email='admin@example.invalid'")
await call('market',{action:'publish',id})
cookie=tutor;assert.equal((await call('market')).requests.length,0)
cookie=admin;await call('review',{kind:'application',id:app,previous:'pending',status:'accepted'})
cookie=tutor;assert.equal((await call('market')).requests.length,1)
const offer={action:'offer',id,amount:700,plan:'Weekly mock assessments'}
await call('market',{...offer,plan:'Contact me at 0591234567'},400)
await call('market',offer);await call('market',offer,409)
cookie=parent
const choice={id,offer:(await call('market')).requests[0].offers[0].id}
await call('market',{...choice,action:'shortlist'})
await call('market',{...choice,action:'book'})
await call('market',{...choice,action:'book'},409)
assert.equal((await call('workspace')).bookings.length,2)
assert.equal((await call('market')).requests[0].state,'matched')

await vet(call,who=>{cookie=who},{tutor,admin,application:app})
await call('calendar',{action:'publish',checked:true,id:app,bio:'Exam preparation and practice',languages:roster[0].languages,grades:['g9-10'],sar:720,aed:705})

let slug=(await call('tutors')).tutors[0].slug
cookie=tutor
const slot=new Date(Math.ceil(Date.now()/3600000+72)*3600000)
await call('calendar',{action:'add',slot})
assert.equal((await call('calendar')).slots.length,1)
cookie=parent
const reserve={learner:omar.id,action:'book',slot,slug,grade:'g9-10',curriculum:'igcse'}
await call('calendar',{...reserve,learner:randomUUID()},403)
await call('calendar',reserve)
assert((await call('workspace')).bookings.some(b=>b.learner_id===amal.id))
assert((await call('workspace')).bookings.some(b=>b.learner_id===omar.id))
console.log('PASS family, direct booking, matched booking')
await call('calendar',reserve,409)
assert.equal((await call('calendar')).slots.length,0)
cookie=tutor
await call('family',{action:'create',nickname:'Demo'},403)
let bookings=(await call('workspace')).bookings
assert(bookings.every(b=>!b.learner_id))
assert.equal(bookings.length,2)
assert(bookings.every(x=>!x.parent_email&&!x.parent_whatsapp))
let report={action:'report',subject:'maths',id:bookings[0].id,strengths:'Strong algebra',next:'Review graphs'}
const presence={action:'attendance',id:report.id,value:'present'}
await call('calendar',presence,409)
await call('calendar',report,409)
const board={action:'board',id:report.id}
await call('lesson',board)
await c.query("UPDATE assessment_bookings SET intro_time=now() WHERE id=$1",[report.id])
await call('lesson',{...board,line:{color:'red',xy:[10,20,30,40]}})
cookie=parent
assert.equal((await call('lesson',{...board,undo:true})).lines.length,1)
await call('lesson',{...board,line:{color:'red',xy:[-1,2,3,4]}},400)
const rating={action:'rate',id:report.id,stars:5,comment:'Clear explanations and practice'}
await call('calendar',rating,409)
cookie=admin
await call('lesson',board,403)
cookie=tutor
assert.equal((await call('lesson',{...board,undo:true})).lines.length,0)
await call('calendar',rating,403)
await call('lesson',{...board,line:{color:'navy',xy:[11,22,33,44]}})
await c.query("UPDATE assessment_bookings SET intro_time=now()-interval '2 hours' WHERE id=$1",[report.id])
await call('calendar',{...report,subject:'unknown'},400)
await call('calendar',report)
await call('calendar',presence)
cookie=parent
await call('calendar',presence,403)
const record=(await call('workspace')).bookings.find(x=>x.id===report.id)
assert.equal(record.subject,'maths')
assert.equal(record.attendance,'present')
console.log('PASS subject and tutor-only attendance')
await call('calendar',{...rating,comment:'Contact 0502222222'},400)
await call('calendar',rating)
const hw={id:report.id,action:'assign',text:'Solve 2x + 4 = 16 and show each step.',due:examDay}
await call('calendar',hw,403)
cookie=tutor
await call('calendar',{...hw,due:'2020-01-01'},400)
await call('calendar',hw)
await call('calendar',hw,409)
const mark={id:report.id,action:'grade',score:90,text:'Correct result. Check by substituting x into the equation.'}
await call('calendar',mark,409)
cookie=parent
const answer={id:report.id,action:'submit',text:'Subtract 4 then divide by 2. x = 6.'}
await call('calendar',{...answer,text:'test@example.com'},400)
await call('calendar',answer)
await call('calendar',answer,409)
await call('calendar',mark,403)
cookie=tutor
await call('calendar',{...mark,score:101},400)
await call('calendar',mark)
await call('calendar',mark,409)
cookie=admin
assert(!(await call('workspace')).bookings.some(b=>b.homework))
cookie=parent
assert.equal((await call('workspace')).bookings.find(b=>b.id===report.id).homework.score,90)
console.log('PASS homework submission, privacy, grade and feedback')
const archive={action:'archive',id:report.id}
assert.deepEqual((await call('lesson',archive)).lines,[{color:'navy',xy:[11,22,33,44]}])
assert.deepEqual((await call('tutors')).tutors[0].comments,[])
const mod={action:'moderate',id:report.id,state:'published'}
await call('calendar',mod,403)
cookie=admin
await call('lesson',archive,403)
assert.equal((await call('workspace')).feedback[0].moderation,'pending')
await call('calendar',mod)
assert.equal((await call('tutors')).tutors[0].comments[0],rating.comment)
await call('calendar',{...mod,state:'hidden'})
assert.deepEqual((await call('tutors')).tutors[0].comments,[])
cookie=parent
console.log('PASS private board archive and moderated review lifecycle')
await call('calendar',rating,409)
assert.equal((await call('tutors')).tutors[0].rating.average,5)
await call('lesson',board,409)
console.log('PASS intro, verified rating, board sharing, undo and permissions')
assert((await call('workspace')).bookings.some(x=>x.strengths===report.strengths))

await call('lesson',{id:bookings[1].id,action:'send',body:'Please practise algebra'})
await call('lesson',{id:bookings[1].id,action:'send',body:'message me 0502222222'},400)
cookie=tutor
assert.equal((await call('lesson',{id:bookings[1].id,action:'read'})).messages[0].mine,false)
cookie=admin
await call('lesson',{id:bookings[1].id,action:'read'},403)
const {gateway}=await import('../server/payments.mjs')
const endpoints={}
process.env.MOYASAR_SECRET_KEY='sk_test_placeholder'
process.env.PUBLIC_ORIGIN='https://test.invalid'
const account=(await c.query("SELECT id FROM accounts WHERE role='parent' LIMIT 1")).rows[0]
const pack=(await c.query("SELECT id,price_sar FROM packages WHERE sessions_per_month IS NOT NULL LIMIT 1")).rows[0]
let v,reply
gateway({post:(path,handler)=>endpoints[path]=handler},c,async(url,init)=>{
 if(init.body)v={...JSON.parse(init.body),id:randomUUID(),url:'https://pay.moyasar.com/qa'}
 return {ok:true,json:async()=>({...v})}
})
const request={user:{id:account.id,role:'parent'},body:{id:pack.id,currency:'SAR',amount:1}}
const response={json:x=>reply=x,sendStatus:x=>reply=x}
await endpoints['/api/checkout'](request,response)
assert.equal(v.amount,Math.round(Number(pack.price_sar)*100))
await assert.rejects(endpoints['/api/checkout'](request,response),{status:409})
request.body.id=v.metadata.order
v.status='paid';v.amount++
await assert.rejects(endpoints['/api/verify'](request,response),{status:409})
v.amount--
await endpoints['/api/moyasar/callback/:id']({params:{id:request.body.id}},response)
await endpoints['/api/verify'](request,response)
assert.equal(reply.status,'paid')
assert.equal((await c.query('SELECT * FROM package_receipts')).rowCount,1)

cookie=tutor
const custom={user:request.user,body:{offerId:choice.offer,currency:'SAR',amount:1}}
const checkout=endpoints['/api/checkout']
await assert.rejects(checkout({...custom,user:{role:'parent',id:randomUUID()}},response),{status:409})
await checkout(custom,response)
assert.equal(v.amount,70000)
v.status='paid'
await endpoints['/api/verify']({...custom,body:{id:v.metadata.order}},response)
await assert.rejects(checkout(custom,response),{status:409})
const extra=new Date(+slot+14400000)
await call('calendar',{action:'add',slot:extra})
cookie=parent
const details=await call('workspace')
assert.equal(details.agreements[0].plan,offer.plan)
assert.equal(details.orders.find(o=>o.offer_id===choice.offer).lesson_count,8)
await call('calendar',{...reserve,slot:extra,order:v.metadata.order})
assert.equal((await call('workspace')).orders.find(o=>o.offer_id===choice.offer).used,1)
console.log('PASS matched checkout, owner, price, duplicate, credits')
cookie=tutor
const paidSlot=new Date(+slot+7200000)
await call('calendar',{action:'add',slot:paidSlot})
cookie=parent
await call('calendar',{...reserve,slot:paidSlot,order:request.body.id})
const paid=(await call('workspace')).bookings.find(x=>x.order_id)
assert(paid)
await c.query("UPDATE assessment_bookings SET seconds_present=2399 WHERE id=$1",[paid.id])
await c.query("UPDATE assessment_bookings SET intro_time=now()-interval '4 hours' WHERE id=$1",[paid.id])
cookie=tutor
await call('calendar',{...report,id:paid.id})
await call('calendar',{...hw,id:paid.id,text:'Factor x² + 5x + 6. Explain how you chose the two numbers.'})
assert.equal((await call('earnings')).find(x=>x.booking_id===paid.id).fund_state,'held')
 await c.query("UPDATE assessment_bookings SET seconds_present=2400 WHERE id=$1",[paid.id])
 await c.query('SELECT settle_lessons()')
 const earnings=await call('earnings')
 assert.equal(earnings.find(x=>x.booking_id===paid.id).fund_state,'audit')
 await call('earnings',{id:paid.id,action:'requested'},409)
 cookie=parent
 await call('earnings',{id:paid.id,action:'disputed'})
 await c.query("UPDATE tutor_earnings SET available_at=now()-interval '1 minute' WHERE booking_id=$1",[paid.id])
 await c.query("UPDATE lesson_funds SET completed_at=now()-interval '25 hours' WHERE booking_id=$1",[paid.id])
 await c.query('SELECT settle_lessons()')
 assert.equal((await c.query('SELECT * FROM lesson_splits WHERE booking_id=$1',[paid.id])).rowCount,0)
 cookie=admin
 await call('earnings',{id:paid.id,action:'review'})
 await c.query('SELECT settle_lessons(); SELECT settle_lessons()')
 const splitRows=(await c.query('SELECT * FROM lesson_splits WHERE booking_id=$1',[paid.id])).rows
 assert.equal(splitRows.length,1)
 assert.equal(splitRows[0].gross,splitRows[0].tutor_minor+splitRows[0].platform_minor)
 cookie=tutor
 if(splitRows[0].tutor_minor>=20000){
  await call('earnings',{id:paid.id,action:'requested'},428)
  await call('payouts',{action:'bank',name:'Demo Tutor',iban:'SA0380000000608010167519',city:'Riyadh',mobile:'+966500000000',password})
 }
 await call('earnings',{id:paid.id,action:'requested'},splitRows[0].tutor_minor>=20000?200:409)
 cookie=admin
 if(splitRows[0].tutor_minor>=20000)await call('finance',{action:'bankPayout',id:(await call('finance?mode=test')).payouts[0].id,reference:'QA-1'})
 console.log('PASS 40-minute joint presence, dispute freeze, unique ledger split and SAR threshold')
console.log('PASS monthly package redemption and review')
console.log('PASS lesson access, messaging and simulated gateway amount checks, callback and single receipt')
console.log('PASS published tutor, slot visibility, conflict, private contacts, assessment report')
console.log('PASS direct assessments, review, permissions, bids, contact blocking, shortlist and booking')
const teachers=[tutor]
for(const [i,t] of roster.entries()){
 if(!i)continue
 teachers.push(await register('tutor','teacher'+i))
 const id=(await call('tutor-applications',t,201)).application.id
 if(i===7)continue
 cookie=admin
 await call('review',{kind:'application',id,previous:'pending',status:'accepted'})
 await vet(call,who=>{cookie=who},{tutor:teachers[i],admin,application:id})
 await call('calendar',{action:'publish',id,checked:true,bio:'Demo profile. I use short diagnostic tasks and weekly practice to track progress.',languages:t.languages,grades:i===6?['adult','g9-10']:['g9-10','g11-12'],sar:t.sar,aed:t.sar-15})
}
const future=h=>new Date((Math.ceil(Date.now()/3600000)+h)*3600000)
for(const who of teachers.slice(0,7)){
 cookie=who
 for(const h of [6,24,29,53,78,221,389,557])await call('calendar',{action:'add',slot:future(h)})
}
for(let i=0;i<4;i++){
 cookie=parent
 await call('market',{...goalRequest,slot:future(94+i),target:'A*',exam:examDay,budget:800+i*50,currency:i===1?'AED':'SAR',goal:['exam','revision','foundation','exam'][i]})
 const job=(await call('market')).requests[0]
 if(i===3)continue
 cookie=admin
 await call('market',{action:'publish',id:job.id})
 if(i===2)continue
 for(const j of (i===0?[0,1,2]:[2])){
  cookie=teachers[j]
  await call('market',{action:'offer',id:job.id,amount:roster[j].sar,plan:['Weekly timed mocks with an error journal and parent feedback.','Two algebra sessions per week followed by exam paper reviews.','Start with a skills check and practise one topic each lesson.'][j]})
 }
}
cookie=parent
await call('calendar',{...reserve,slot:future(6)})
await c.query("UPDATE assessment_bookings SET intro_time=now()-interval '2 minutes' WHERE intro_time=$1 AND account_id=(SELECT id FROM accounts WHERE email='parent@example.invalid')",[future(6)])
await c.query("UPDATE lesson_ratings SET moderation='published' WHERE booking_id=$1",[report.id])
await call('calendar',{action:'rate',id:paid.id,stars:4,comment:'Helpful mock questions and clear feedback.'})
for(const [i,score] of [62,70,78,82,85].entries()){
 const teacherIndex=i%2?4:0
 const name=roster[teacherIndex].email
 const record=(await c.query(`INSERT INTO assessment_bookings(account_id,parent_name,parent_email,tutor_id,teacher_account,student_grade,curriculum_slug,status,intro_time)
 SELECT p.id,'Demo','parent@example.invalid',t.id,t.teacher_account,'g9-10',$2,'scheduled',now()-$3::int*interval '1 day'
 FROM tutors t JOIN accounts a ON t.teacher_account=a.id CROSS JOIN accounts p WHERE p.email='parent@example.invalid' AND a.email=$1 RETURNING id`,[name,teacherIndex?'ib':'igcse',84-i*17])).rows[0]
 cookie=parent
 await call('family',{action:'link',id:record.id,learner:teacherIndex?omar.id:amal.id})
 cookie=teachers[teacherIndex]
 await call('calendar',{...report,id:record.id,subject:teacherIndex?'physics':'maths',strengths:'Good use of diagrams',next:'Practise timed questions'})
 await call('calendar',{...presence,id:record.id,value:i===2?'late':'present'})
 await call('calendar',{...hw,id:record.id,text:'Explain how to read a straight line graph.'})
 cookie=parent
 await call('calendar',{...answer,id:record.id,text:'I checked both axes and calculated the slope.'})
 cookie=teachers[teacherIndex]
 await call('calendar',{...mark,id:record.id,score,text:'Check the axis labels and units.'})
}
for(const table of ['accounts','tutors','learning_requests','teaching_offers','assessment_bookings','package_orders','lesson_ratings','teaching_slots'])console.log(table,(await c.query('SELECT count(*) FROM '+table)).rows[0].count)
await c.end()
const site=express()
site.use((req,res,next)=>{
 if(req.headers.host!=='127.0.0.1:5188'||(req.method!=='GET'&&req.headers.origin!=='http://127.0.0.1:5188'))return res.sendStatus(403)
 res.set('Cache-Control','no-store');next()
})
site.use(express.json())
site.use('/api',async(req,res)=>{
 const login=req.path==='/demo-login'
 if(login&&!['admin','parent','tutor'].includes(req.body?.role))return res.sendStatus(400)
 const session=req.headers.cookie?.match(/(?:^|; *)vz_demo=([a-f0-9]{64})/)?.[1]||''
 const r=await fetch('http://127.0.0.1:4094/api'+(login?'/account':req.url),{method:req.method,headers:{'Content-Type':'application/json',cookie:'vz_session='+session},body:req.method==='GET'?undefined:JSON.stringify(login?{email:req.body.role+'@example.invalid',password,action:'login'}:req.body)})
 const sc=r.headers.get('set-cookie')
 if(sc)res.set('Set-Cookie',sc.replace('vz_session=','vz_demo='))
 res.status(r.status).type(r.headers.get('content-type')||'text/plain').send(await r.text())
})
site.get('/',(_,res)=>res.send(readFileSync('dist/index.html','utf8').replace('<body>',`<body>
<div style="background:#102539;color:white;padding:9px;text-align:center;font:600 14px system-ui" dir="ltr">DEMO · Synthetic data
<button onclick="switchDemo('parent')">Parent</button> <button onclick="switchDemo('tutor')">Tutor</button> <button onclick="switchDemo('admin')">Admin</button> <a href="#jobs">Jobs</a> · <a href="#tutors">Tutors</a></div>
<style>button[onclick^=switchDemo]{background:#ffd680;color:#15232f;border-radius:20px;padding:6px 12px;margin:3px;cursor:pointer}</style>
<script>
async function switchDemo(role){
 const r=await fetch('/api/demo-login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({role})})
 if(!r.ok)return alert('Please wait a minute and retry.')
 location.assign('/?role='+role+'&view='+Date.now()+'#dashboard/home')
}
document.addEventListener('click',e=>{if(e.target.closest('a[href*="wa.me"],a[href^="mailto:"]')){e.preventDefault();e.stopPropagation();alert('Demo only')}},true)
</script>`)))
site.use(express.static('dist'))
site.listen(5188,'127.0.0.1',()=>console.log('DEMO READY http://127.0.0.1:5188'))
}catch(e){child?.kill();await c.end().catch(()=>{});throw e}

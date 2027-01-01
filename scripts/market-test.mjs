import {spawn} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import pg from 'pg'
import {requireDatabaseUrl} from './load-env.mjs'
import {PNG,REQUIRED,sendFile,vet} from './tutor-docs.mjs'
const u=new URL(requireDatabaseUrl())
assert(['localhost','127.0.0.1'].includes(u.hostname))
const schema='qa_'+randomUUID().replaceAll('-','')
const c=new pg.Client({connectionString:u.href})
await c.connect()
let child
try{
await c.query('CREATE SCHEMA '+schema)
await c.query('SET search_path TO '+schema)
for(let f of readdirSync('db/migrations').filter(x=>x.endsWith('.sql')).sort())await c.query(readFileSync('db/migrations/'+f,'utf8'))
u.searchParams.set('options','-c search_path='+schema)
child=spawn(process.execPath,['server/index.mjs'],{env:{...process.env,VIZPROLMS_PORT:'4087',NODE_ENV:'development',VIZPROLMS_TEST_HOLDS:'1',LIVEKIT_URL:'ws://127.0.0.1:1',LIVEKIT_API_KEY:'test',LIVEKIT_API_SECRET:randomUUID(),DATABASE_URL:u.href,MOYASAR_SECRET_KEY:''}})
await new Promise((ok,no)=>{child.stdout.once('data',ok);child.once('exit',()=>no(Error('server not started')))})
let cookie=''
async function call(route,body,status=200){
let r=await fetch('http://127.0.0.1:4087/api/'+route,{headers:{cookie,'content-type':'application/json'},method:body?'POST':'GET',body:JSON.stringify(body)})
if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
assert.equal(r.status,status,route+' '+body?.action+' '+r.status)
return r.headers.get('content-type')?.includes('application/json') ? r.json() : r.text()
}
const as=who=>{cookie=who}
const password=randomUUID()
const register=async(role,name)=>{cookie='';await call('account',{email:name+'@example.invalid',role,password,action:'register'});return cookie}
const parent=await register('parent','parent')
await call('family',{action:'create',nickname:'Amal'})
await call('family',{action:'create',nickname:'Omar'})
await call('family',{action:'create',nickname:'amal'},409)
const [amal,omar]=(await call('workspace')).learners
assert.equal(amal.nickname,'Amal')
await call('bookings',{parent_name:'Demo',parent_email:'parent@example.invalid',student_grade:'10',curriculum_slug:'igcse'},201)
{
 // Sign-up details and the student profile that fills in a request.
 const profile={curriculum:'igcse',grade:'g9-10',subjects:['maths','physics'],times:['evening','weekend']}
 const update=(more,status=200)=>call('family',{action:'update',id:amal.id,nickname:'Amal',profile:{...profile,...more}},status)
 for(const wrong of [{curriculum:'constructor'},{grade:'g1'},{subjects:[]},{subjects:['quran']},{subjects:['maths','maths']},{subjects:'maths'},{times:['midnight']},{subjects:['other']},{curriculum:'other',subjects:['other'],other_subject:'French'}])await update(wrong,400)
 await call('family',{action:'update',id:amal.id,nickname:'Omar',profile},409)
 await call('family',{action:'update',id:amal.id,nickname:'Amal'},400)
 await update({})
 const {exam,...kept}=(await call('workspace')).learners[0]
 assert.equal(exam,null)
 assert.deepEqual([kept.curriculum,kept.grade,kept.subjects,kept.study_times,kept.other_subject],['igcse','g9-10',['maths','physics'],['evening','weekend'],null])
 assert.deepEqual((await call('market')).learners[0],kept)
 await call('family',{action:'rename',id:amal.id,nickname:'Amal'})
 assert.equal((await call('workspace')).learners[0].curriculum,'igcse')
 const account={role:'parent',password,action:'register',email:'mona@example.invalid',name:' Mona ',whatsapp:'+966501234567'}
 cookie='';await call('account',{...account,whatsapp:'0501234567'},400)
 await call('account',{...account,name:'<b>'},400)
 await call('account',account)
 assert.deepEqual((({display_name,whatsapp})=>[display_name,whatsapp])((await call('workspace')).user),['Mona','+966501234567'])
 await update({},403)
 await call('settings',{action:'profile',name:'Mona',avatar:null})
 assert.equal((await call('workspace')).user.whatsapp,'+966501234567')
 await call('settings',{action:'profile',name:'Mona',avatar:null,whatsapp:'+971501234567'})
 assert.equal((await call('workspace')).user.whatsapp,'+971501234567')
 cookie=parent
 console.log('PASS parent sign-up details and student profiles')
}
const goalRequest={learner:amal.id,action:'create',curriculum:'igcse',subject:'maths',grade:'g9-10',goal:'exam',female:true,budget:800,currency:'SAR',sessions:8,slot:new Date(Math.ceil(Date.now()/3600000+48)*3600000)}
await call('market',{...goalRequest,exam:'2020-01-01'},400)
await call('market',{...goalRequest,target:'101%'},400)
const examDay=new Date(Date.now()+30*86400000).toISOString().slice(0,10)
await call('market',{...goalRequest,screening:'How will you diagnose learning gaps?',minimum:600,board:'Edexcel',city:'Dammam',target:'A*',exam:examDay})
const savedGoal=(await call('market')).requests[0]
assert.equal(savedGoal.city,'Dammam');assert.equal(savedGoal.board,'Edexcel')
assert.equal(savedGoal.target_grade,'A*')
assert.deepEqual(savedGoal.study_times,['evening','weekend'])
assert.equal(savedGoal.exam_date,examDay)
assert.deepEqual((await call('workspace')).learners.find(l=>l.id===amal.id).exam,{date:examDay,target:'A*',subject:'maths'})
console.log('PASS exam date and target grade')
const id=(await call('market')).requests[0].id
await call('market',{action:'publish',id},403)
const tutor=await register('tutor','tutor')
const app=(await call('tutor-applications',{full_name:'Demo',email:'tutor@example.invalid',whatsapp:'0000000000',country:'Egypt',gender:'female',curricula:['igcse'],subjects:['maths'],years_experience:5,qualifications:'Test',demo_availability:'weekdays'},201)).application.id
const admin=await register('parent','admin')
await c.query("UPDATE accounts SET role='admin' WHERE email='admin@example.invalid'")
assert.equal((await call('market')).requests.find(r=>r.id===id).reach,0)
await call('market',{action:'publish',id})
cookie=parent;assert.equal((await call('market')).requests.find(r=>r.id===id).reach,null)
cookie=tutor;assert.equal((await call('market')).requests.length,0)
cookie=admin;await call('review',{kind:'application',id:app,previous:'pending',status:'accepted'})
assert.equal((await call('market')).requests.find(r=>r.id===id).reach,1)
cookie=tutor;assert.equal((await call('market')).requests.length,1)
{
 // The tutor sees the study times, never the student.
 const seen=await call('market')
 assert.deepEqual(seen.requests[0].study_times,['evening','weekend'])
 assert.equal(seen.requests[0].learner_id,null);assert.equal(seen.learners.length,0);assert(!JSON.stringify(seen).includes('Amal'))
}
assert((await call('alerts')).items.some(a=>a.kind==='match'&&a.ref===id))
{
 // "Call me": the parent asks, an advisor writes the request, and the parent owns it and chooses.
 const ask={action:'ask',phone:'+966501112233',time:'evening',note:'Maths before the exam'}
 await call('calls',undefined,403);await call('calls',ask,403)
 cookie='';await call('calls',undefined,401);await call('calls',ask,401)
 const caller=await register('parent','caller')
 await call('family',{action:'create',nickname:'Sara',profile:{curriculum:'igcse',grade:'g9-10',subjects:['maths'],times:['evening']}})
 const [sara]=(await call('workspace')).learners
 for(const wrong of [{phone:'0501112233'},{time:'midnight'},{note:'x'.repeat(301)},{action:'other'}])await call('calls',{...ask,...wrong},400)
 await call('calls',ask);await call('calls',{...ask,time:'morning'})
 const mine=(await call('calls')).calls
 assert.equal(mine.length,1);assert.equal(mine[0].best_time,'morning')
 const wanted={...goalRequest,learner:sara.id,female:false,call:mine[0].id}
 await call('calls',{action:'missed',id:mine[0].id},403);await call('calls',{action:'close',id:mine[0].id},403)
 cookie=parent;assert.equal((await call('calls')).calls.length,0)
 cookie=admin
 const waiting=(await call('calls')).calls
 assert.deepEqual([waiting.length,waiting[0].phone,waiting[0].learners[0].nickname],[1,'+966501112233','Sara'])
 assert.equal((await call('alerts')).items.filter(a=>a.kind==='callAsked').length,1)
 await call('calls',{action:'missed',id:mine[0].id})
 await call('market',{...wanted,call:undefined},400)
 await call('market',{...wanted,call:randomUUID()},409)
 await call('market',{...wanted,learner:amal.id},403)
 await call('market',{...wanted,budget:1},400)
 assert.equal((await call('calls')).calls[0].tries,1)
 // Two advisors press the button together: one request.
 const pair=await Promise.all([1,2].map(()=>fetch('http://127.0.0.1:4087/api/market',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify(wanted)}).then(r=>r.status)))
 assert.deepEqual(pair.sort(),[200,409])
 assert.equal((await call('calls')).past[0].state,'done')
 cookie=caller
 const {requests:[written]}=await call('market')
 assert.deepEqual([written.state,written.advised,written.learner_id,written.study_times],['open',true,sara.id,['evening']])
 assert.equal((await call('calls')).calls.length,0)
 const told=(await call('alerts')).items.map(a=>a.kind)
 assert(told.includes('advisorRequest')&&told.includes('callMissed'))
 // The tutor is notified and can bid, and sees neither the number nor who wrote it.
 cookie=tutor
 const seen=await call('market'),job=seen.requests.find(r=>r.id===written.id)
 assert.equal(job.advised,null);assert(!JSON.stringify(seen).includes('501112233'))
 assert((await call('alerts')).items.some(a=>a.kind==='match'&&a.ref===written.id))
 // The parent keeps control, and can ask again and change their mind.
 cookie=caller
 await call('market',{action:'close',id:written.id})
 await call('calls',ask);await call('calls',{action:'cancel'});await call('calls',{action:'cancel'},409)
 await call('calls',ask);const again=(await call('calls')).calls[0].id
 cookie=admin
 await call('calls',{action:'close',id:again,note:'Wrong number'});await call('calls',{action:'close',id:again},409)
 await call('market',{...wanted,call:again},409)
 cookie=caller;assert(!JSON.stringify(await call('calls')).includes('Wrong number'))
 cookie=tutor
 console.log('PASS advisor calls: privacy, one request per call, parent keeps the choice')
}
await call('hub/status',undefined,403)
cookie=admin
const statusCheck=await call('hub/status')
assert(statusCheck.database&&statusCheck.alerts&&statusCheck.room==='error'&&statusCheck.payments==='off')
assert(!JSON.stringify(statusCheck).includes('SECRET'))
cookie=tutor
console.log('PASS admin-only integration checks and unavailable video server')
const saveJob={action:'saveJob',id,saved:true}
await call('market',saveJob);await call('market',saveJob)
assert.equal((await call('market')).requests[0].saved,true)
cookie=parent
assert.equal((await call('market')).requests[0].saved,false)
await call('market',saveJob,403)
cookie=tutor
await call('market',{...saveJob,saved:false})
assert.equal((await call('market')).requests[0].saved,false)
console.log('PASS saved job privacy, duplicate saves and removal')
const offer={action:'offer',id,diagnostic:'I will begin with a topic test.',amount:700,plan:'Diagnostic\nPractice\nTimed mock\nReview mistakes'}
await call('market',{...offer,plan:'Contact me at 0591234567'},400)
await call('market',{...offer,weekly:['short']},400)
await call('market',{...offer,weekly:['Diagnostic','Practice','Timed mock','Review mistakes']})
assert.equal((await call('market')).requests[0].offers[0].weekly.length,4)
await call('market',{...offer,weekly:['Diagnostic','Practice','Timed mock','Review mistakes']},409)
assert.equal((await call('market')).remaining,9)
const firstBid=(await call('market')).requests[0].offers[0]
assert(firstBid.mine)
cookie=parent
await call('market',{id,offer:firstBid.id,action:'withdraw'},403)
await call('market',{id,offer:firstBid.id,action:'shortlist'})
cookie=tutor
await call('market',{id,offer:firstBid.id,action:'withdraw'},409)
cookie=parent
await call('market',{id,offer:firstBid.id,action:'shortlist'})
cookie=tutor
await call('market',{id,offer:firstBid.id,action:'withdraw'})
assert.equal((await call('market')).remaining,10)
assert.equal((await call('market')).requests[0].offers.length,0)
await call('market',{id,offer:firstBid.id,action:'withdraw'},409)
await call('market',{...offer,weekly:['Diagnostic','Practice','Timed mock','Review mistakes']})
assert.equal((await call('market')).remaining,9)
console.log('PASS bid withdrawal returns the credit, and a shortlisted bid stays')
{
 // A second request: "other" subject, new time, award expiry, award again, close.
 cookie=parent
 const later=new Date(+goalRequest.slot+7*86400000)
 await call('market',{...goalRequest,subject:'other',other_subject:'Computer science',budget:10},400)
 await call('market',{...goalRequest,subject:'other'},400)
 await call('market',{...goalRequest,female:false,subject:'other',other_subject:'Computer science'})
 const find=async()=>(await call('market')).requests.find(r=>r.id!==id)
 const two=(await find()).id
 cookie=admin
 await call('market',{action:'publish',id:two},409)
 await call('market',{action:'classify',id:two,curriculum:'igcse',subject:'maths'})
 await call('market',{action:'publish',id:two})
 cookie=tutor
 await call('market',{...offer,id:two,weekly:['Diagnostic','Practice','Timed mock','Review mistakes']})
 await call('market',{action:'retime',id:two,slot:later},403)
 await call('market',{action:'close',id:two},403)
 cookie=parent
 await c.query("UPDATE learning_requests SET first_slot=now()-interval '1 hour' WHERE id=$1",[two])
 const bid=(await find()).offers[0].id
 await call('market',{action:'shortlist',id:two,offer:bid},409)
 await call('market',{action:'retime',id:two,slot:new Date(0)},400)
 await call('market',{action:'retime',id:two,slot:later})
 assert.equal(Date.parse((await find()).first_slot),+later)
 await call('market',{action:'shortlist',id:two,offer:bid})
 await call('market',{action:'book',id:two,offer:bid})
 await call('market',{action:'shortlist',id:two,offer:bid},409)
 await call('market',{action:'retime',id:two,slot:later},409)
 await call('market',{action:'close',id:two},409)
 await c.query("UPDATE teaching_offers SET accept_by=now()-interval '1 minute' WHERE id=$1",[bid])
 cookie=tutor
 await call('market',{action:'accept',id:two,offer:bid},409)
 cookie=parent
 await call('market',{action:'book',id:two,offer:bid})
 await c.query("UPDATE teaching_offers SET accept_by=now()-interval '1 minute' WHERE id=$1",[bid])
 await call('market',{action:'close',id:two})
 assert.equal((await find()).state,'closed')
 await call('market',{action:'close',id:two},409)
 cookie=tutor
 assert((await call('alerts')).items.some(a=>a.kind==='requestClosed'&&a.ref===bid))
 // Remove the second request, so the rest of the script sees one request and one used credit.
 for(const q of ['DELETE FROM bid_usage WHERE offer_id=$1','DELETE FROM job_milestones WHERE offer_id=$1','DELETE FROM teaching_offers WHERE id=$1'])await c.query(q,[bid])
 await c.query('DELETE FROM learning_requests WHERE id=$1',[two])
}
console.log('PASS other subject, new lesson time, award expiry and second award, close by the parent')
cookie=parent
const choice={id,offer:(await call('market')).requests[0].offers[0].id}
await call('hub',{...choice,action:'promote'},403)
cookie=tutor
await call('hub',{...choice,action:'promote'})
await call('hub',{...choice,action:'check',kind:'degree',checked:true},403)
cookie=admin
await call('hub',{...choice,action:'check',kind:'degree',checked:true})
cookie=parent
const featured=(await call('market')).requests[0].offers[0]
assert(featured.promoted&&featured.checks.includes('degree'))
await call('hub',{...choice,action:'join'},409)
console.log('PASS matching alerts, sponsor visibility, verification permissions')
await call('market',{...choice,action:'shortlist'})
await call('hub',{...choice,action:'invite'})
await call('hub',{...choice,action:'join'},409)
cookie=tutor
const joined=await call('hub',{...choice,action:'join'})
assert(joined.token&&joined.end>Date.now()+890000&&joined.end<=Date.now()+900000)
cookie=parent
assert.equal((await call('hub',{...choice,action:'join'})).end,joined.end)
await c.query("UPDATE teaching_offers SET intro_started=now()-interval '16 minutes',intro_closed=true WHERE id=$1",[choice.offer])
await call('hub',{...choice,action:'join'},409)
console.log('PASS interview role, shared deadline and expiry')
await call('market',{...choice,action:'book'})
await call('market',{...choice,action:'book'},409)
// The award waits for the tutor: booking is made only when the tutor accepts (36-hour window).
cookie=tutor
await call('market',{...choice,action:'accept'})
await call('market',{...choice,action:'accept'},409)
cookie=parent
const fund={...choice,week:1,action:'fundDemo'}
await call('market',fund)
await call('market',fund,409)
await call('market',{...fund,week:2},409)
cookie=tutor
await call('market',fund,403)
cookie=tutor
await call('market',{...choice,action:'evidence',week:1,evidence:'Diagnostic test completed'})
await call('market',{...choice,action:'approveWeek',week:1},403)
cookie=parent
await call('market',{...choice,action:'approveWeek',week:1})
assert.ok((await call('market')).requests[0].offers[0].milestones[0].approved)
const hold=async()=> (await call('market')).requests[0].offers[0].milestones[0].hold
assert.equal((await hold()).state,'review')
const dispute={...fund,action:'disputeDemo',reason:'Missing practice exercises'}
await c.query("UPDATE job_milestones SET approved_at=now()-interval '25 hours' WHERE offer_id=$1 AND week=1",[choice.offer])
assert.equal((await hold()).state,'released')
await call('market',dispute,409)
await c.query("UPDATE job_milestones SET approved_at=now() WHERE offer_id=$1 AND week=1",[choice.offer])
await call('market',dispute)
assert.equal((await hold()).state,'disputed')
const demoRefund={...fund,action:'refundDemo'}
await call('market',demoRefund,403)
cookie=admin
await call('market',demoRefund)
await call('market',demoRefund,409)
cookie=parent
assert.equal((await hold()).state,'refunded')
console.log('PASS demo holds, expiry, dispute, refund and access control')
console.log('PASS proposal credit and milestone approvals')
assert.equal((await call('workspace')).bookings.length,2)
assert.equal((await call('market')).requests[0].state,'matched')

await vet(call,as,{tutor,admin,application:app})
await call('calendar',{action:'publish',checked:true,id:app,video:'teacher.mp4',bio:'Exam preparation and practice',languages:'Arabic, English',grades:['g9-10'],sar:800,aed:790})
assert.equal((await call('tutors')).tutors[0].intro_file,'teacher.mp4')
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
const taken=(await call('calendar?slug='+slug)).booked
assert.equal(taken.length,1)
assert.deepEqual(Object.keys(taken[0]).sort(),['slug','starts_at'])
console.log('PASS booked times are shown without who booked them')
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
const consent={action:'consent',id:report.id,body:true}
assert.equal((await call('lesson',consent)).both,false)
await call('clips',{action:'start',id:report.id},403)
await call('lesson',{...board,action:'presence'}).then(x=>assert.equal(x.marked,false))
const file={action:'start',booking:report.id,label:'Algebra.pdf',mime:'application/pdf'}
const upload=async meta=>{
 const {id}=await call('media',meta)
 return call('media',{action:'chunk',id,index:0,last:true,data:Buffer.from(meta.booking?'%PDF-1.4 example':'0000ftypmock').toString('base64')})
}
await call('media',{...file,mime:'text/html'},400)
const pdf=await upload(file)
const intro=await upload({action:'start',application:app,mime:'video/mp4',label:'intro.mp4'})
cookie=parent
assert.equal((await call('lesson',consent)).both,true)
await call('clips',{action:'start',id:report.id},403)
{
const [clip]=(await c.query('INSERT INTO lesson_clips(booking_id,finished) VALUES($1,true) RETURNING id',[report.id])).rows
assert.equal((await call('clips',{id:report.id,action:'list'})).items[0].id,clip.id)
cookie=admin
await call('clips',{id:report.id,action:'read',clip:clip.id,n:0},403)
cookie=parent
}
assert.equal((await call('lesson',{...consent,body:false})).both,false)
assert.equal((await c.query('SELECT FROM lesson_clips WHERE booking_id=$1',[report.id])).rowCount,0)
console.log('PASS recording permissions, private replay and deletion on withdrawal')
assert.equal((await call('media/'+pdf.id+'?json=1')).mime,'application/pdf')
await call('media/'+intro.id+'?json=1',undefined,404)
cookie=admin
await call('media/'+pdf.id+'?json=1',undefined,404)
await call('media',{action:'publish',id:intro.id,publish:true})
cookie=parent
assert.equal((await call('media/'+intro.id+'?json=1')).mime,'video/mp4')
cookie=tutor
console.log('PASS private files, moderated introduction, consent withdrawal, early attendance guard')
await call('lesson',board,409)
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
{
 // Who starts a class, who may join it, what happens when one side does not come, and free assessments the team schedules.
 const hour=n=>new Date(Math.ceil(Date.now()/3600000+n)*3600000)
 const slots=[200,201,202,203,204].map(hour),book={action:'book',slug,grade:'g9-10',curriculum:'igcse'}
 cookie=tutor
 for(const slot of slots)await call('calendar',{action:'add',slot})
 cookie=parent
 // Omar already had one with this tutor. Amal may have one, and only one at a time.
 assert.equal((await call('calendar',{...book,slot:slots[0],learner:omar.id},409)).code,'assessed')
 await call('calendar',{...book,slot:slots[0]})
 assert.equal((await call('calendar',{...book,slot:slots[1]},409)).code,'assessed')
 const newest=async()=>(await c.query("SELECT id FROM assessment_bookings WHERE account_id=(SELECT id FROM accounts WHERE email='parent@example.invalid') AND learner_id IS NULL AND order_id IS NULL AND intro_time>now()+interval '7 days' AND cancelled_at IS NULL")).rows[0].id
 const at=(id,minutes)=>c.query("UPDATE assessment_bookings SET intro_time=now()-$2*interval '1 minute' WHERE id=$1",[id,minutes])
 const near=async id=>(await call('classes')).classes.find(v=>v.id===id)
 let id=await newest()
 assert.equal(await near(id),undefined)
 await at(id,0)
 assert.deepEqual((({kind,paid,teacher,student,started_at,family})=>({kind,paid,teacher,student,started_at,family}))(await near(id)),{kind:'one',paid:false,teacher:false,student:null,started_at:null,family:null})
 // The family cannot enter before the tutor has started the class.
 assert.equal((await call('lesson',{action:'join',id},409)).code,'waiting')
 assert.equal((await call('lesson',{action:'join',id,observe:true},409)).code,'waiting')
 await call('calendar',{action:'tutorAbsent',id},409)
 await call('calendar',{action:'studentAbsent',id},403)
 cookie=tutor
 assert.equal((await near(id)).student,null)
 assert((await call('lesson',{action:'join',id})).token)
 await call('calendar',{action:'tutorAbsent',id},403)
 cookie=admin
 assert((await near(id)).family)
 await call('lesson',{action:'join',id},403)
 // The tutor never came: the booking ends, the team hears about it, and the student can book again.
 cookie=parent
 await at(id,20)
 await call('calendar',{action:'tutorAbsent',id})
 await call('calendar',{action:'tutorAbsent',id},409)
 assert.equal((await call('workspace')).bookings.find(b=>b.id===id).no_show,'tutor')
 cookie=admin
 assert((await call('alerts')).items.some(a=>a.kind==='noShow'&&a.ref===id))
 cookie=parent
 await call('calendar',{...book,slot:slots[1]})
 // The tutor started and the student never came.
 id=await newest()
 await at(id,5)
 await c.query('UPDATE assessment_bookings SET started_at=now() WHERE id=$1',[id])
 assert((await call('lesson',{action:'join',id})).token)
 cookie=tutor
 await call('calendar',{action:'studentAbsent',id},409)
 await at(id,20)
 await call('calendar',{action:'studentAbsent',id})
 cookie=parent
 await call('calendar',{action:'tutorAbsent',id},409)
 assert((await call('alerts')).items.some(a=>a.kind==='missed'&&a.ref===id))
 await call('calendar',{...book,slot:slots[2]})
 await call('calendar',{action:'cancel',id:await newest(),previous:slots[2]})
 console.log('PASS only the tutor starts a class, missed classes on both sides, one free assessment per tutor and student')
 // Asked for without a time: before sign-up with the same email, and by someone who has no account.
 cookie=''
 const ask=email=>call('bookings',{parent_name:'Visitor',parent_email:email,student_grade:'g9-10',curriculum_slug:'igcse'},201).then(v=>v.booking.id)
 const known=await ask('Parent@example.invalid'),unknown=await ask('nobody@example.invalid')
 const plan={action:'schedule',id:known,slug,slot:slots[3]}
 cookie=parent
 await call('calendar',plan,403)
 cookie=admin
 const waiting=(await call('workspace')).bookings
 assert.deepEqual([known,unknown].map(v=>waiting.find(b=>b.id===v).has_account),[true,false])
 await call('review',{kind:'booking',id:known,previous:'pending',status:'scheduled'},409)
 await call('calendar',{...plan,id:unknown},409)
 await call('calendar',{...plan,slot:hour(500)},409)
 await call('calendar',plan)
 await call('calendar',{...plan,slot:slots[4]},409)
 cookie=parent
 const set=(await call('workspace')).bookings.find(b=>b.id===known)
 assert.deepEqual([set.status,set.paired,Date.parse(set.intro_time)],['scheduled',true,+slots[3]])
 // The first time of a request is news of a booking, not of a change.
 assert.equal((await c.query("SELECT kind FROM alerts a JOIN accounts o ON o.id=a.owner_id WHERE o.email='parent@example.invalid' ORDER BY a.id DESC LIMIT 1")).rows[0].kind,'booked')
 await call('calendar',{action:'cancel',id:known,previous:slots[3]})
 cookie=tutor
 for(const slot of slots)await call('calendar',{action:'remove',slot})
 cookie=parent
 console.log('PASS the team gives a requested assessment a tutor and time')
}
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
const change={action:'move',id:(await call('workspace')).bookings.find(x=>x.order_id===v.metadata.order).id,previous:extra,slot:new Date(+extra+7200000)}
await call('calendar',change,409)
cookie=tutor
await call('calendar',change,403)
await call('calendar',{action:'add',slot:change.slot})
cookie=parent
await call('calendar',change)
await call('calendar',change,409)
const cancel={action:'cancel',id:change.id,previous:change.slot}
await call('calendar',cancel)
await call('calendar',cancel,409)
assert.equal((await call('workspace')).orders.find(o=>o.offer_id===v.metadata.order||o.id===v.metadata.order).used,0)
assert((await call('calendar')).slots.some(s=>Date.parse(s.starts_at)===+change.slot))
{
 // A missed paid lesson: the tutor's absence returns it at once, the student's absence only when the team gives it back.
 const used=async()=>(await call('workspace')).orders.find(o=>o.id===v.metadata.order).used
 const miss=async(who,started)=>{
  cookie=parent
  await call('calendar',{...reserve,slot:extra,order:v.metadata.order})
  const {id}=(await call('workspace')).bookings.find(x=>x.order_id===v.metadata.order&&x.status==='scheduled')
  await c.query("UPDATE assessment_bookings SET intro_time=now()-interval '20 minutes',started_at=$2 WHERE id=$1",[id,started])
  cookie=who==='tutor'?parent:tutor
  await call('calendar',{action:who+'Absent',id})
  cookie=parent
  return id
 }
 await miss('tutor',null)
 assert.equal(await used(),0)
 const id=await miss('student',new Date())
 assert.equal(await used(),1)
 // The tutor earns the missed lesson. If the team gives it back during the review, nobody is paid for it.
 await c.query("UPDATE assessment_bookings SET intro_time=now()-interval '61 minutes' WHERE id=$1",[id])
 await c.query('SELECT settle_lessons()')
 assert.equal((await c.query('SELECT state FROM tutor_earnings WHERE booking_id=$1',[id])).rows[0].state,'review')
 await call('calendar',{action:'giveBack',id},403)
 cookie=admin
 await call('calendar',{action:'giveBack',id})
 await call('calendar',{action:'giveBack',id},409)
 cookie=parent
 assert.equal(await used(),0)
 assert.equal((await c.query('SELECT state FROM tutor_earnings WHERE booking_id=$1',[id])).rows[0].state,'void')
 console.log('PASS missed paid lessons go back to the package')
}
await call('calendar',{...reserve,slot:extra,order:v.metadata.order})
console.log('PASS reschedule, stale action, cancellation, credit return and rebooking')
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
console.log('PASS monthly package redemption, review, dispute and payout approval')
console.log('PASS lesson access, messaging and simulated gateway amount checks, callback and single receipt')
console.log('PASS published tutor, slot visibility, conflict, private contacts, assessment report')
console.log('PASS direct assessments, review, permissions, bids, contact blocking, shortlist and booking')
cookie=parent
await call('settings',{action:'profile',name:'Test family',avatar:'javascript:invalid'},400)
await call('settings',{action:'profile',name:'Test family',avatar:null})
assert.equal((await call('workspace')).user.display_name,'Test family')
cookie=tutor
assert(!(await call('workspace')).user.display_name)
cookie=''
const auth={action:'login',email:'parent@example.invalid',password}
await call('account',auth)
const nextPassword=randomUUID()
const changePassword={action:'password',current:password,password:nextPassword}
await call('settings',{...changePassword,current:randomUUID()},401)
await call('settings',changePassword)
assert.equal((await call('workspace')).user.role,'parent')
cookie=parent
assert.equal((await call('workspace')).user,null)
await call('account',auth,401)
await call('account',{...auth,password:nextPassword})
console.log('PASS profile isolation, password change, other sessions revoked')
const alerts=await call('alerts')
assert(alerts.items.some(x=>x.kind==='graded'))
await call('alerts',{id:'all'})
assert.equal((await call('alerts')).unread,0)
cookie=tutor
assert((await call('alerts')).unread>0)
const handlers={}
let link
const {attach}=await import('../server/stage2.mjs')
attach({use(){},get(){},post(path,fn){handlers[path]=fn}},c,async(email,token)=>{link=token})
const resetCall=(path,body)=>handlers['/api/'+path]({ip:'qa',body},{json:x=>x})
await resetCall('recover',{email:auth.email})
assert(link)
const expired=link
await c.query("UPDATE password_links SET expires_at=now()-interval '1 minute'")
await assert.rejects(resetCall('reset',{token:expired,password}),{status:400})
await resetCall('recover',{email:auth.email})
await c.query('UPDATE accounts SET must_change_password=true WHERE id=$1',[account.id])
await resetCall('reset',{token:link,password})
assert.equal((await c.query('SELECT must_change_password FROM accounts WHERE id=$1',[account.id])).rows[0].must_change_password,false)
await assert.rejects(resetCall('reset',{token:link,password}),{status:400})
assert.equal((await c.query("SELECT * FROM sessions WHERE account_id=$1",[account.id])).rowCount,0)
cookie=''
await call('account',auth)
console.log('PASS private alerts, simulated email reset, expiry, replay and logout')
await call('favourite',{slug,save:true})
assert((await call('discover')).items.some(m=>m.saved&&m.familiar))
await call('favourite',{slug,save:false})
const freshParent=cookie
cookie=tutor
await call('favourite',{slug,save:true},403)
const series=new Date(+slot+12*3600000)
await call('calendar',{action:'add',slot:series,weeks:2})
await call('calendar',{action:'add',slot:series,weeks:2})
cookie=freshParent
await call('calendar',{...reserve,slot:series,weeks:2},400)
await call('calendar',{...reserve,slot:series,weeks:3,order:request.body.id},409)
await call('calendar',{...reserve,slot:series,weeks:2,order:request.body.id})
const parentRow=(await call('workspace')).user
await handlers['/api/verify-email']({user:parentRow,body:{}},{json:x=>x})
await resetCall('verify-email',{token:link})
await assert.rejects(resetCall('verify-email',{token:link}),{status:400})
await call('whatsapp',{optIn:true,reports:true,phone:'+966500000000'})
await c.query("UPDATE assessment_bookings SET intro_time=now()+interval '15 minutes' WHERE intro_time=$1",[series])
const {reminders}=await import('../server/reminders.mjs')
let deliveries=0
await reminders(c,async()=>deliveries++)
await reminders(c,async()=>deliveries++)
assert.equal(deliveries,1)
const {sendReports}=await import('../server/reminders.mjs')
await c.query('INSERT INTO report_outbox(booking_id,owner_id) SELECT booking_id,owner_id FROM wa_queue LIMIT 1')
await sendReports(c,async()=>deliveries++)
await sendReports(c,async()=>deliveries++)
assert.equal(deliveries,2)
console.log('PASS report notification deduplication and structured weekly offers')
await call('whatsapp',{optIn:false})
const second=await register('tutor','alternate')
const secondApp=(await call('tutor-applications',{full_name:'Backup',email:'alternate@example.invalid',whatsapp:'0000000000',country:'Egypt',gender:'female',curricula:['igcse'],subjects:['maths'],years_experience:6,qualifications:'Test',demo_availability:'weekdays'},201)).application.id
cookie=admin
{
 // Documents, demo lesson and the publish gate, step by step.
 const row=async()=>(await call('tutor-onboarding')).rows.find(r=>r.id===secondApp)
 const profile={action:'publish',checked:true,id:secondApp,bio:'Exam preparation and practice',languages:'English',grades:['g9-10'],sar:800,aed:790}
 const start=(more,status=200)=>call('tutor-documents',{action:'start',application:secondApp,kind:'identity',mime:'image/png',size:PNG.length,label:'id.png',consent:true,...more},status)
 const review=(id,state,more={},status=200)=>call('tutor-onboarding',{action:'review',id,state,...more},status)
 // The label in the admin's list of users.
 const step=async()=>{const was=cookie;cookie=admin;const u=(await call('admin/users?q=alternate')).find(u=>u.role==='tutor');cookie=was;assert(!('application_status' in u));return u.tutor_step}
 const told=async kind=>(await call('alerts')).items.filter(a=>a.kind===kind).length
 const family=await register('parent','visitor')
 cookie=second
 assert.deepEqual([(await row()).stage,(await row()).documents],['documents',[]])
 assert.equal(await step(),'documents')
 // Type, size and consent.
 for(const wrong of [{mime:'text/html'},{mime:'image/svg+xml'},{mime:'video/mp4'},{kind:'video'},{mime:'constructor'}])await start(wrong,415)
 for(const wrong of [{kind:'selfie'},{size:0},{size:1.5},{size:'9'},{consent:false},{consent:undefined},{application:'x'}])await start(wrong,400)
 await start({size:8*1048576+1},413);await start({kind:'video',mime:'video/mp4',size:40*1048576+1},413)
 // Accepted by its name, refused by its content.
 for(const [mime,text] of [['image/png','<script>alert(1)</script>'],['application/pdf','MZ program'],['image/jpeg','GIF89a']]){
  const bytes=Buffer.from(text),{id}=await start({mime,size:bytes.length})
  await call('tutor-documents',{action:'chunk',id,index:0,data:bytes.toString('base64')},415)
 }
 {const {id}=await start({});await call('tutor-documents',{action:'chunk',id,index:1,data:PNG.toString('base64')},409)
  await call('tutor-documents',{action:'chunk',id,index:0,data:Buffer.alloc(PNG.length+1).toString('base64')},413)}
 assert.deepEqual((await row()).documents,[])
 // Another tutor, a parent and a visitor can neither send nor see anything here.
 cookie=tutor;await start({},403);assert(!await row())
 cookie=family;await start({},403);await call('tutor-onboarding',undefined,403)
 cookie='';await start({},401);await call('tutor-onboarding',undefined,401)
 cookie=second
 const big=Buffer.concat([Buffer.from('%PDF-1.7\n'),Buffer.alloc(2500000,7)])
 const first=await sendFile(call,secondApp,'identity',{mime:'application/pdf',bytes:big,label:'<b>id</b>.pdf'})
 assert.deepEqual((({label,size,state})=>[label,size,state])((await row()).documents[0]),['bidb.pdf',big.length,'submitted'])
 // The file itself: only an admin opens it, and that is recorded before it is sent.
 for(const [who,status] of [[second,403],[tutor,403],[family,403],['',401]]){cookie=who;await call('tutor-documents/'+first,undefined,status);await call('tutor-onboarding/'+secondApp+'/log',undefined,status);await review(first,'verified',{},status);await call('tutor-onboarding',{action:'demo',id:secondApp},status);await call('media/'+first,undefined,404)}
 const events=async()=>(await c.query('SELECT kind,event FROM tutor_document_log WHERE application_id=$1 ORDER BY id',[secondApp])).rows.map(r=>r.kind+' '+r.event)
 assert.deepEqual(await events(),['identity uploaded'])
 const open=(headers={})=>fetch('http://127.0.0.1:4087/api/tutor-documents/'+first,{headers:{cookie:admin,...headers}})
 const whole=await open()
 assert.deepEqual([whole.status,whole.headers.get('content-type'),whole.headers.get('cache-control'),whole.headers.get('x-content-type-options')],[200,'application/pdf','private, no-store','nosniff'])
 assert(Buffer.from(await whole.arrayBuffer()).equals(big))
 const piece=await open({range:'bytes=5-7'})
 assert.deepEqual([piece.status,piece.headers.get('content-range'),await piece.text()],[206,`bytes 5-7/${big.length}`,'1.7'])
 assert.equal((await open({range:'bytes='+big.length+'-'})).status,416)
 assert.deepEqual(await events(),['identity uploaded','identity viewed'])
 cookie=admin;await call('tutor-documents/'+randomUUID(),undefined,404);await call('tutor-documents/x',undefined,404)
 assert((await call('tutor-onboarding/'+secondApp+'/log')).rows.length===2)
 // Status changes.
 await call('tutor-onboarding',{action:'demo',id:secondApp},409)
 await review(first,'returned',{},400);await review(first,'returned',{reason:'other'},400);await review(first,'returned',{reason:'ugly'},400)
 await review(first,'returned',{reason:'blurry',note:'Bottom corner'})
 cookie=second
 assert.deepEqual((({status,stage,documents:[d]})=>[status,stage,d.state,d.reason,d.note])(await row()),['reviewing','documents','returned','blurry','Bottom corner'])
 assert.equal(await told('documentReturned'),1)
 const ids=[]
 for(const kind of REQUIRED){assert.equal((await row()).stage,'documents');ids.push(await sendFile(call,secondApp,kind))}
 assert.equal((await row()).stage,'review');assert.equal(await step(),'review')
 cookie=admin
 assert.equal((await call('alerts')).items.filter(a=>a.kind==='documents'&&a.ref===ids[3]).length,1)
 // The old file is gone, and a decision on it cannot land on the new one.
 await review(first,'verified',{},409);await call('tutor-documents/'+first,undefined,404)
 for(const id of ids.slice(0,3))await review(id,'verified')
 await review(ids[0],'verified',{},409)
 assert.equal((await row()).stage,'review')
 await call('tutor-onboarding',{action:'demo',id:secondApp},409)
 // Accepting by hand does not open the gate.
 await call('review',{kind:'application',id:secondApp,previous:'reviewing',status:'accepted'})
 await call('tutor-checks',{application:secondApp,kinds:['identity','degree','demo']})
 await call('calendar',profile,409)
 await call('tutor-checks',{application:secondApp,kinds:['identity','degree']})
 await review(ids[3],'verified')
 assert.equal((await row()).stage,'demo');assert.equal(await step(),'demo');await call('calendar',profile,409)
 assert(!(await call('tutors')).tutors.some(t=>t.full_name==='Backup'))
 cookie=second;assert.equal(await told('documentsVerified'),1);await start({},409)
 cookie=admin;await call('tutor-onboarding',{action:'demo',id:secondApp})
 assert.equal((await row()).stage,'publish');await call('tutor-onboarding',{action:'demo',id:secondApp},409)
 assert.equal(await step(),'publish');await call('calendar',profile);assert.equal((await row()).stage,'published');assert.equal(await step(),'published')
 // A published profile keeps its flow: it can be published again without the documents.
 await review(ids[1],'returned',{reason:'expired'})
 assert.deepEqual((await c.query('SELECT kind FROM tutor_checks WHERE application_id=$1 ORDER BY kind',[secondApp])).rows.map(r=>r.kind),['demo','identity'])
 await call('calendar',profile)
 await review(ids[1],'verified')
 cookie=second;assert.equal(await told('tutorApproved'),1)
 const video=Buffer.concat([Buffer.from('00000018','hex'),Buffer.from('ftypmp42'),Buffer.alloc(3000000)])
 await sendFile(call,secondApp,'video',{mime:'video/mp4',bytes:video,label:'hello.mp4'})
 assert.equal((await row()).stage,'published')
 // Nothing about the documents reaches the public list or the tutor's own workspace.
 const seen=JSON.stringify([await call('tutors'),await call('workspace')])
 for(const id of ids)assert(!seen.includes(id))
 {
  // The public trust page: checks, days and badges only.
  const {slug,id:tutorId}=(await c.query('SELECT slug,id FROM tutors WHERE application_id=$1',[secondApp])).rows[0]
  const trust=async()=>{const before=cookie;cookie='';const v=await call('tutors/'+slug+'/trust');cookie=before;return v}
  const badges=async()=>(await trust()).badges.map(b=>b.kind)
  const paper=(kind,until,status)=>call('tutor-papers',{application:secondApp,kind,until},status)
  const country=v=>c.query('UPDATE tutor_applications SET country=$2,permit_number=$3 WHERE id=$1',[secondApp,v,'PERMIT-778899'])
  const later=new Date(Date.now()+400*86400000).toISOString().slice(0,10)
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Riyadh'}).format(new Date())
  cookie=admin
  // A demo tutor never has a badge. With an ordinary address the same tutor counts as a real one.
  assert.deepEqual(await trust(),{verified_on:null,checks:[],badges:[]})
  const address=v=>c.query('UPDATE accounts SET email=$2 WHERE id=(SELECT account_id FROM tutor_applications WHERE id=$1) RETURNING (SELECT email FROM accounts o WHERE o.id=accounts.id) AS email',[secondApp,v])
  const usual=(await address('second@site.test')).rows[0].email
  assert.deepEqual(await badges(),['verified','female'])
  assert.equal((await trust()).verified_on,today)
  // No UAE permit badge outside the UAE, whether it is asked for or already in the table.
  for(const place of ['Pakistan','Egypt','Saudi Arabia','Pakistan, before that Dubai']){
   await country(place)
   await paper('permit',later,409)
   await c.query("INSERT INTO tutor_papers(application_id,kind,expires_on,checked_by) SELECT $1,'permit',$2,id FROM accounts WHERE role='admin' LIMIT 1",[secondApp,later])
   assert(!(await badges()).includes('permit'),place)
   assert(!(await call('tutors')).tutors.find(t=>t.slug===slug).badges.includes('permit'),place)
   await c.query('DELETE FROM tutor_papers WHERE application_id=$1',[secondApp])
  }
  await country('Dubai, UAE')
  assert(!(await badges()).includes('permit'))
  await paper('freelance',later,409);await paper('permit','2020-01-01',400);await paper('permit','2027-02-31',400);await paper('visa',later,400)
  cookie=second;await paper('permit',later,403);await call('tutor-papers/'+secondApp,undefined,403)
  cookie='';await paper('permit',later,401)
  cookie=admin;await paper('permit',later);await paper('police',later)
  assert.deepEqual(await badges(),['verified','permit','background','female'])
  assert.deepEqual((await call('tutors')).tutors.find(t=>t.slug===slug).badges,['verified','permit','background','female'])
  // After its last day a paper shows no badge.
  await c.query("UPDATE tutor_papers SET expires_on=current_date-2 WHERE application_id=$1 AND kind='permit'",[secondApp])
  assert(!(await badges()).includes('permit'));await paper('permit',later)
  // Nothing about the documents themselves, and only the known fields.
  const v=await trust(),text=JSON.stringify([v,(await call('tutors')).tutors])
  assert.deepEqual(Object.keys(v).sort(),['badges','checks','verified_on'])
  for(const x of [...v.badges,...v.checks])for(const k of Object.keys(x))assert(['kind','checked_on'].includes(k))
  const kept=(await c.query('SELECT id FROM tutor_documents WHERE application_id=$1',[secondApp])).rows.map(r=>r.id)
  assert(kept.length>=4)
  for(const secret of [...kept,secondApp,'PERMIT-778899','Dubai, UAE','expires',later,'checked_by','alternate@example.invalid'])assert(!text.replaceAll('"origin_country":"Dubai, UAE"','').includes(secret),secret)
  await paper('permit',null);await paper('permit',null,409)
  await country('Saudi Arabia');await paper('freelance',later);assert((await badges()).includes('freelance'))
  // A document that goes back takes the Verified badge with it.
  await call('tutor-checks',{application:secondApp,kinds:['identity','demo']})
  assert(!(await badges()).includes('verified'));assert.equal((await trust()).verified_on,null)
  await call('tutor-checks',{application:secondApp,kinds:['identity','degree','demo']})
  // Top-Rated: ratings from enough families, enough reported lessons, none missed.
  const {rows:[{teacher_account:me}]}=await c.query('SELECT teacher_account FROM tutors WHERE id=$1',[tutorId])
  const people=(await c.query("INSERT INTO accounts(email,password_hash,role) SELECT 'rated'||n||'@example.invalid','x:00','parent' FROM generate_series(1,3) n RETURNING id")).rows.map(r=>r.id)
  const lessons=[]
  for(let i=0;i<10;i++){
   const b=(await c.query("INSERT INTO assessment_bookings(parent_name,parent_email,student_grade,curriculum_slug,account_id,teacher_account,intro_time,status) VALUES('P','p@example.invalid','10','igcse',$1,$2,date_trunc('hour',now())-$3*interval '1 day','closed') RETURNING id",[people[i%3],me,i+400])).rows[0].id
   lessons.push(b)
   await c.query("INSERT INTO assessment_reports(booking_id,strengths,next_steps) VALUES($1,'Works well','Fractions')",[b])
   if(i<4)await c.query('INSERT INTO lesson_ratings(booking_id,stars) VALUES($1,5)',[b])
  }
  assert(!(await badges()).includes('top'))
  await c.query('INSERT INTO lesson_ratings(booking_id,stars) VALUES($1,5)',[lessons[4]])
  assert((await badges()).includes('top'))
  await c.query("UPDATE assessment_bookings SET no_show='tutor',intro_time=now()-interval '5 days' WHERE id=$1",[lessons[9]])
  assert(!(await badges()).includes('top'))
  await c.query('DELETE FROM lesson_ratings WHERE booking_id=ANY($1)',[lessons]);await c.query('DELETE FROM assessment_reports WHERE booking_id=ANY($1)',[lessons])
  await c.query('DELETE FROM assessment_bookings WHERE id=ANY($1)',[lessons]);await c.query('DELETE FROM accounts WHERE id=ANY($1)',[people])
  // Hidden tutors have no trust page.
  await c.query('UPDATE tutors SET is_active=false WHERE id=$1',[tutorId]);await call('tutors/'+slug+'/trust',undefined,404)
  await c.query('UPDATE tutors SET is_active=true WHERE id=$1',[tutorId]);await call('tutors/nobody/trust',undefined,404)
  await address(usual);await country('Egypt');await c.query('DELETE FROM tutor_papers WHERE application_id=$1',[secondApp])
  console.log('PASS trust page: badges, UAE permit rule, last day, and no document data in public answers')
 }
 await c.query('DELETE FROM tutor_checks WHERE application_id=$1',[secondApp])
 cookie=admin
 console.log('PASS tutor documents: type, size, consent, private access, access log, status changes and publish gate')
}
{
 // An application sent without signing in: an admin connects the tutor account with the same email, then can publish it.
 const form={full_name:'Late',email:' Late@Example.invalid',whatsapp:'0000000000',country:'Egypt',gender:'male',curricula:['igcse'],subjects:['maths'],years_experience:3,qualifications:'Test',demo_availability:'weekdays'}
 const profile={action:'publish',checked:true,bio:'Exam preparation and practice',languages:'English',grades:['g9-10'],sar:800,aed:790}
 cookie='';const sent=(await call('tutor-applications',form,201)).application
 assert.equal(sent.linked,false)
 const seen=async()=>(await call('workspace')).applications.find(x=>x.id===sent.id)
 cookie=admin
 assert.equal((await seen()).login,null)
 await call('tutor-link',{application:sent.id},409)
 await call('review',{kind:'application',id:sent.id,previous:'pending',status:'accepted'})
 await call('calendar',{...profile,id:sent.id},403)
 const late=await register('parent','late')
 cookie=admin;assert.equal((await seen()).login.role,'parent')
 await call('tutor-link',{application:sent.id},409)
 await c.query("UPDATE accounts SET role='tutor' WHERE email='late@example.invalid'")
 cookie=late
 // Signing up with an email gives no access to the application by itself.
 assert.equal((await call('workspace')).applications.length,0)
 await call('tutor-link',{application:sent.id},403)
 cookie=admin
 assert.deepEqual((await seen()).login,{role:'tutor',confirmed:false,disabled:false})
 await c.query("UPDATE accounts SET disabled_at=now() WHERE email='late@example.invalid'")
 await call('tutor-link',{application:sent.id},409)
 await c.query("UPDATE accounts SET disabled_at=NULL WHERE email='late@example.invalid'")
 await call('tutor-link',{application:'x'},400)
 await call('tutor-link',{application:sent.id})
 await call('tutor-link',{application:sent.id},409)
 await call('calendar',{...profile,id:sent.id},409)
 await vet(call,as,{tutor:late,admin,application:sent.id})
 await call('calendar',{...profile,id:sent.id})
 assert.equal((await seen()).login,null)
 cookie=late
 assert.deepEqual((await call('workspace')).applications.map(x=>[x.id,x.status]),[[sent.id,'accepted']])
 assert((await call('tutors')).tutors.some(x=>x.full_name==='Late'))
 // Out of the way of the checks below.
 await c.query("UPDATE tutors SET is_active=false WHERE full_name='Late'")
 console.log('PASS application sent without an account is connected and published')
}
cookie=second
await call('calendar',{action:'add',slot:series})
cookie=freshParent
const before=await call('workspace')
const rslot=before.bookings.find(x=>Date.parse(x.intro_time)===+series+604800000)
const replacements=await call('replacements?id='+rslot.id)
assert.equal(replacements.length,1)
await call('calendar',{action:'replace',previous:rslot.intro_time,id:rslot.id,slug:replacements[0].slug,slot:series})
const after=await call('workspace')
assert(after.bookings.some(b=>b.teacher_name==='Backup'&&b.learner_id===rslot.learner_id))
assert.equal(after.orders.find(x=>x.id===rslot.order_id).used,before.orders.find(x=>x.id===rslot.order_id).used)
await call('business?currency=SAR&mode=test',undefined,403)
await call('commission',{rate:20},403)
await call('support',{body:'I need help with my lesson.'})
const partly=after.orders.find(x=>x.id===rslot.order_id)
const unused=(await call('support')).eligible.find(x=>x.id===rslot.order_id)
assert(partly.used>0&&unused.amount_minor<partly.amount_minor&&unused.amount_minor>0)
const ticket=(await call('support')).tickets[0]
cookie=second
assert.equal((await call('support')).tickets.length,0)
cookie=admin
await call('support',{id:ticket.id,state:'resolved',body:'Please check your lesson calendar.'})
const insights=await call('business?currency=SAR&mode=test')
assert.equal(insights.months.reduce((n,m)=>n+m.orders,0),2)
assert.equal((await call('business?currency=SAR&mode=live')).months.reduce((n,m)=>n+m.orders,0),0)
await call('site',{palette:'neon'},400);await call('site',{palette:'lime'});await call('site',{palette:'rose'});assert.equal((await call('site')).palette,'rose')
await call('commission',{version:insights.rate.id,rate:35})
await call('commission',{version:insights.rate.id,rate:20},409)
assert.equal(Number((await c.query('SELECT fee_pct FROM package_orders LIMIT 1')).rows[0].fee_pct),30)
const order=(await c.query("INSERT INTO package_orders(account_id,package_id,amount_minor,currency,status,lesson_count,environment) VALUES($1,$2,10000,'SAR','paid',4,'test') RETURNING id,fee_pct",[account.id,pack.id])).rows[0]
assert.equal(Number(order.fee_pct),35)
{
 // Commission per tier and per tutor, the public checks and the open-time labels.
 const backup=insights.tutors.find(t=>t.full_name==='Backup')
 assert.deepEqual([Number(backup.rate),insights.tiers.map(t=>[t.code,Number(t.rate)])],[30,[['proven',25],['top',20]]])
 for(const wrong of [{tutor:backup.id,tier:'gold',rate:null},{tutor:backup.id,tier:null,rate:120},{tutor:'x',tier:null,rate:null},{tier:'gold',rate:20},{tier:'top',rate:-1}])await call('commission',wrong,400)
 await call('commission',{tutor:randomUUID(),tier:'top',rate:null},404)
 await call('commission',{tier:'top',rate:21})
 await call('commission',{tutor:backup.id,tier:'top',rate:null})
 const {rows:[who]}=await c.query('SELECT id,teacher_account FROM tutors WHERE id=$1',[backup.id])
 const lesson=async days=>(await c.query(`INSERT INTO assessment_bookings(account_id,parent_name,parent_email,tutor_id,teacher_account,student_grade,curriculum_slug,status,intro_time,order_id)
  VALUES($1,'Guardian','p@example.invalid',$2,$3,'g9-10','igcse','scheduled',now()+$4*interval '1 day',$5) RETURNING id`,[account.id,who.id,who.teacher_account,days,order.id])).rows[0].id
 const cut=async id=>(await c.query('SELECT commission,fee_pct::float FROM lesson_funds WHERE booking_id=$1',[id])).rows[0]
 const ids=[await lesson(40)]
 assert.deepEqual(await cut(ids[0]),{commission:525,fee_pct:21})
 await call('commission',{tutor:backup.id,tier:'top',rate:10})
 ids.push(await lesson(41));assert.deepEqual(await cut(ids[1]),{commission:250,fee_pct:10})
 assert.deepEqual(await cut(ids[0]),{commission:525,fee_pct:21})
 cookie=second;assert.equal(Number((await call('commission')).rate),10);await call('commission',{tutor:backup.id,tier:null,rate:0},403);await call('tutor-checks',{application:secondApp,kinds:['identity']},403)
 cookie=freshParent;await call('commission',undefined,403)
 cookie=admin
 await call('commission',{tutor:backup.id,tier:null,rate:null})
 ids.push(await lesson(42));assert.deepEqual(await cut(ids[2]),{commission:875,fee_pct:35})
 await c.query("UPDATE assessment_bookings SET status='closed',cancelled_at=now() WHERE id=ANY($1)",[ids])
 const shown=async()=>(await call('tutors')).tutors.find(t=>t.id===backup.id)
 assert.deepEqual((await shown()).checks,[])
 await call('tutor-checks',{application:secondApp,kinds:['identity','audit']});await call('tutor-checks',{application:secondApp,kinds:['identity','degree']})
 assert.deepEqual((await shown()).checks.sort(),['degree','identity'])
 await call('tutor-checks',{application:secondApp,kinds:['english']},400)
 cookie=second
 const day=new Date(Date.now()+3*86400000);while(new Date(+day+10800000).getUTCDay()!==1)day.setTime(+day+86400000)
 day.setUTCHours(15,0,0,0);await call('calendar',{action:'add',slot:day})
 assert((await shown()).open_times.includes('evening'))
 cookie=admin
 const {weeklyReports}=await import('../server/reminders.mjs')
 const sent=async()=>(await c.query("SELECT owner_id,ref FROM alerts WHERE kind='weekly' AND owner_id=$1",[account.id])).rows
 await c.query("DELETE FROM alerts WHERE kind='weekly'")
 const {rows:[past]}=await c.query(`INSERT INTO assessment_bookings(account_id,parent_name,parent_email,tutor_id,teacher_account,student_grade,curriculum_slug,status,intro_time)
  VALUES($1,'Guardian','p@example.invalid',$2,$3,'g9-10','igcse','closed',((date_trunc('week',now() AT TIME ZONE 'Asia/Riyadh'+interval '1 day')-interval '1 day'-interval '1 minute') AT TIME ZONE 'Asia/Riyadh')) RETURNING id`,[account.id,who.id,who.teacher_account])
 await weeklyReports(c);await weeklyReports(c)
 assert.equal((await sent()).length,1);assert.equal(new Date((await sent())[0].ref+'T00:00:00Z').getUTCDay(),0)
 await c.query('DELETE FROM assessment_bookings WHERE id=$1',[past.id])
 {
  const h={},{site:mount}=await import('../server/site.mjs')
  mount({get:(_p,f)=>{h.get=f},post:(_p,f)=>{h.post=f}},c)
  const site=async(role,body)=>{let out;await h[body?'post':'get']({user:{role,id:account.id},body},{set(){},json:v=>{out=v}});return out}
  await c.query("UPDATE site_settings SET pay_methods='{}',cr_number=NULL,nelc_number=NULL,mohre_number=NULL")
  const before=await site();assert.deepEqual([before.pay,before.numbers],[[],{}])
  await assert.rejects(site('parent',{pay:['mada'],numbers:{}}));await assert.rejects(site('admin',{pay:['tabby'],numbers:{}}));await assert.rejects(site('admin',{pay:[],numbers:{cr:'<b>1</b>'}}))
  const saved=await site('admin',{pay:['applepay','mada'],numbers:{cr:' 1010123456 '}});assert.deepEqual([saved.pay,saved.numbers],[['mada','applepay'],{cr:'1010123456'}])
  await site('admin',{palette:'sky'});assert.deepEqual((await site()).pay,['mada','applepay'])
  console.log('PASS payment methods and licence numbers appear only after an admin enters them')
 }
 console.log('PASS commission per tier and tutor, public tutor checks, open times and one weekly report notice')
}
cookie=freshParent
await call('support',{order:order.id,body:'Unused package refund please.'})
await call('support',{order:order.id,body:'Duplicate request'},409)
const refund=(await call('support')).tickets.find(t=>t.order_id)
cookie=admin
await call('support',{id:refund.id,state:'approved',body:'Approved.'})
await call('support',{id:refund.id,state:'declined',body:'Duplicate decision'},409)
cookie=freshParent
assert((await call('workspace')).orders.find(o=>o.id===order.id).closed)
console.log('PASS insights, rate snapshot, ticket privacy and refund hold')
console.log('PASS tutor replacement with preserved credits')
console.log('PASS saved tutors, recommendations, recurring atomic booking, email verification, simulated reminder')
{
 cookie=admin
 const course={action:'publish',title:'QA Academy',overview:'Weekly practice',price:0,seats:2,weeks:4,start:new Date(Date.now()+86400000),tutor:(await call('academy')).tutors[0].id}
 await call('academy',course)
 const batch=(await call('academy')).rows[0]
 assert.equal(batch.lessons,4)
 const other=await register('parent','academyfamily')
 await call('family',{action:'create',nickname:'Test'})
 const child=(await call('workspace')).learners[0]
 const join={action:'join',id:batch.id,learner:amal.id}
 await call('academy',join,403)
 cookie=freshParent
 await call('academy',course,403)
 await call('academy',join)
 await call('academy',join)
 await Promise.all([[freshParent,omar],[other,child]].map(async([key,kid])=>{
 const r=await fetch('http://127.0.0.1:4087/api/academy',{method:'POST',headers:{cookie:key,'content-type':'application/json'},body:JSON.stringify({...join,learner:kid.id})})
 assert.equal(r.status,200)
 }))
 assert.equal((await call('academy')).rows[0].enrolled,2)
 assert.equal((await c.query('SELECT * FROM course_waitlist')).rowCount,1)
 cookie=admin
 await call('academy',{...course,price:399,title:'Paid'})
 const paid=(await call('academy')).rows.find(x=>x.title==='Paid')
 cookie=freshParent
 await call('academy',{...join,id:paid.id})
 const held=(await call('academy')).rows.find(x=>x.id===paid.id)
 assert.ok(held.holds[amal.id]);assert.equal(held.enrolled,0)
 const routes={}
 const pool=new pg.Pool({connectionString:u.href})
 let invoice
 const {groups}=await import('../server/groups.mjs')
 const app={locals:{courseGateway:{enabled:true,mode:'test',currencies:['SAR'],origin:'https://example.invalid',
  invoice:async(id,body)=>body?(invoice={...body,id:randomUUID(),url:'https://moyasar.com/mock'}):invoice}},
  get(){},post(path,handler){routes[path]=handler}}
 try{
  groups(app,pool)
  const owner=(await c.query('SELECT owner_id FROM learners WHERE id=$1',[amal.id])).rows[0].owner_id
  const payment=action=>routes['/api/course-payment']({user:{id:owner,role:'parent'},body:{id:paid.id,learner:amal.id,action}},{json:v=>v})
  await payment('checkout')
  assert.equal(invoice.amount,39900)
  invoice.status='paid'
  invoice.amount=1
  await assert.rejects(payment('verify'),{status:409})
  invoice.amount=39900
  await Promise.all([payment('verify'),payment('verify')])
  assert.equal((await c.query('select * from batch_enrollments where batch_id=$1',[paid.id])).rowCount,1)
  console.log('PASS group mock invoice amount mismatch and duplicate payment verification')
 }finally{await pool.end()}
 cookie=admin
 cookie=freshParent
 await call('academy',{action:'group',title:'IGCSE Maths',seats:4,learner:amal.id,start:course.start})
 const privateRow=(await call('academy')).rows.find(x=>x.share)
 assert.ok(privateRow)
 cookie=other
 assert.ok(!(await call('academy')).rows.some(x=>x.id===privateRow.id))
 const attempt={action:'join',id:privateRow.id,learner:child.id}
 await call('academy',attempt,403)
 await call('academy',{...attempt,invite:privateRow.share})
 assert.equal((await call('academy')).rows.find(x=>x.id===privateRow.id).enrolled,2)
 { const study=(action,body={},status=200)=>call('study',{action,batch:batch.id,learner:amal.id,...body},status)
 await study('read',{},403)
 cookie=admin
 await study('lesson',{chapter:'Core',title:'Addition',notes:'Count up'})
 const question=await study('question',{topic:'Addition',prompt:'2 + 3',choices:['1','2','3','5'],correct:3})
 await study('assessment',{title:'Maths',kind:'mock',minutes:1,ids:[question.bank[0].id]})
 const live=await study('publish')
 cookie=freshParent
 await study('question',{},403)
 {
 const {interaction}=await import('../server/interactions.mjs')
 const session=(await c.query('select id from batch_sessions where batch_id=$1 limit 1',[batch.id])).rows[0]
 const {member}=(await c.query('select member from batch_enrollments where batch_id=$1 limit 1',[batch.id])).rows[0]
 const act=(action,body,teacher=false,pen=false)=>interaction({body:{id:session.id,action,...body}},{json:v=>v},c,teacher,teacher?'teacher':member,pen)
 const line={color:'teal',xy:[100,100,200,200]}
 await assert.rejects(act('board',{line}),{status:400})
 assert.equal((await act('board',{line},false,true)).lines.length,1)
 assert.equal((await act('board',{undo:true},false,true)).lines.length,0)
 const {current}=await act('poll',{options:['A','B'],prompt:'Pick'},true)
 const vote={poll:current.id,answer:0}
 assert.equal((await act('vote',vote)).current.results,undefined)
 await assert.rejects(act('vote',vote),{status:400})
 assert.deepEqual((await act('closePoll',vote,true)).current.results,[1,0])
 console.log('PASS board permission, undo, single vote and closed poll tally')
 }
 const [exam]=live.exams
 const [attempt]=(await study('start',{id:exam.id})).active
 assert.equal(attempt.questions[0].correct,undefined)
 await c.query("update assessment_attempts set deadline=now()-interval '10 seconds' where id=$1",[attempt.id])
 const late=await study('answer',{id:attempt.id,question:attempt.questions[0].id,choice:3})
 assert.equal(late.exams[0].best,0)
 const [retry]=(await study('start',{id:exam.id})).active
 await study('answer',{id:retry.id,question:attempt.questions[0].id,choice:3})
 const result=await study('submit',{id:retry.id})
 assert.equal(result.exams[0].best,100)
 assert.ok(!result.certificate)
 const pass=await study('complete',{id:live.lessons[0].id})
 assert.ok(pass.certificate.id)
 assert.equal((await call('certificate/'+pass.certificate.id)).title,course.title)
 console.log('PASS LMS privacy, deadline, retake, automatic grading, certificate verification')
 } console.log('PASS private group invite')
 console.log('PASS Academy role, family, last seat race, waitlist and paid hold')
}
}finally{
child?.kill()
await c.query('DROP SCHEMA '+schema+' CASCADE')
await c.end()
}




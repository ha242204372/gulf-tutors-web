// The AI summary of a parent's periodic report, against a stand-in for the AI service. Nothing leaves this computer and no key is needed.
import {randomUUID} from 'node:crypto'
import {createServer} from 'node:http'
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import Anthropic from '@anthropic-ai/sdk'
import pg from 'pg'
import {requireDatabaseUrl} from './load-env.mjs'
import {reportSummary,withoutName} from '../server/report-summary.mjs'
const u=new URL(requireDatabaseUrl())
assert(['localhost','127.0.0.1'].includes(u.hostname))

assert.equal(withoutName('Amal solved it. amal\'s work, Amalia too','Amal'),"the student solved it. the student's work, Amalia too")
assert.equal(withoutName('تقدمت أمل كثيراً','أمل'),'تقدمت the student كثيراً')
assert.equal(withoutName('a (b','(b'),'a the student')

const asked=[]
const good={en:'Your child had a good week.',ar:'كان أسبوع طفلك جيداً.'}
let answer
const reply=(text,stop_reason='end_turn')=>({status:200,body:{id:'msg_1',type:'message',role:'assistant',model:'claude-opus-5-6',content:[{type:'text',text}],stop_reason,stop_sequence:null,usage:{input_tokens:1,output_tokens:1}}})
const service=createServer((req,res)=>{let s='';req.on('data',d=>s+=d).on('end',()=>{asked.push({url:req.url,beta:req.headers['anthropic-beta'],body:JSON.parse(s)});const r=answer();res.writeHead(r.status,{'content-type':'application/json'}).end(JSON.stringify(r.body))})})
await new Promise(ok=>service.listen(0,'127.0.0.1',ok))

const schema='qa_'+randomUUID().replaceAll('-',''),c=new pg.Client({connectionString:u.href})
await c.connect()
try{
 await c.query('CREATE SCHEMA '+schema);await c.query('SET search_path TO '+schema)
 for(const f of readdirSync('db/migrations').filter(x=>x.endsWith('.sql')).sort())await c.query(readFileSync('db/migrations/'+f,'utf8'))
 const account=async(role)=>(await c.query("INSERT INTO accounts(email,password_hash,role) VALUES($1,'x:00',$2) RETURNING id",[randomUUID()+'@example.invalid',role])).rows[0].id
 const parent=await account('parent'),other=await account('parent'),tutor=await account('tutor')
 const learner=(await c.query("INSERT INTO learners(owner_id,nickname) VALUES($1,'Amal') RETURNING id",[parent])).rows[0].id
 const {rows:[{week,running}]}=await c.query("SELECT to_char(s-interval '7 days','YYYY-MM-DD') AS week,to_char(s,'YYYY-MM-DD') AS running FROM (SELECT date_trunc('week',now() AT TIME ZONE 'Asia/Riyadh'+interval '1 day')-interval '1 day' AS s) x")
 const lesson=async(hours,who,note,cancelled=false)=>{
  const {rows:[b]}=await c.query(`INSERT INTO assessment_bookings(parent_name,parent_email,student_grade,curriculum_slug,account_id,learner_id,teacher_account,status,attendance,intro_time,cancelled_at)
   VALUES('Mona Secret','mona@example.invalid','g9-10','igcse',$1,$2,$3,'closed','present',($4::timestamp+$5*interval '1 hour') AT TIME ZONE 'Asia/Riyadh',CASE WHEN $6 THEN now() END) RETURNING id`,[parent,who,tutor,week,hours,cancelled])
  if(note)await c.query("INSERT INTO assessment_reports(booking_id,strengths,next_steps,subject) VALUES($1,$2,'Amal: fractions','maths')",[b.id,note])
  return b.id
 }
 // The first and the last hour of the week count, the hours around it do not.
 const first=await lesson(0,learner,'Amal solves equations');await lesson(167,learner,null)
 await lesson(-1,learner,'week before');await lesson(168,learner,'week after');await lesson(20,learner,'cancelled lesson',true);await lesson(30,null,'not linked')
 await c.query("INSERT INTO homework(booking_id,task,due_date,answer,submitted_at,score,feedback,graded_at) VALUES($1,'Page 4',now(),'done',now(),80,'Good',now())",[first])

 const mount=client=>{let handler;reportSummary({post:(_p,f)=>{handler=f}},c,client)
  return async(body,user={id:parent,role:'parent'})=>{let out;await handler({user,body},{set(){},json:v=>{out=v}});return out.summary}}
 const ask=mount(new Anthropic({apiKey:'test',baseURL:`http://127.0.0.1:${service.address().port}`,maxRetries:0}))
 const ready=()=>c.query("UPDATE report_summaries SET tried_at=now()-interval '3 minutes'")
 answer=()=>reply(JSON.stringify(good))

 for(const user of [undefined,{id:tutor,role:'tutor'},{id:other,role:'admin'}])await assert.rejects(ask({week,learner},user??null),{status:403})
 for(const body of [undefined,{},{week:'2026-12-28'},{week:'2026-13-45'},{week:7},{week,learner:'x'},{week,learner:{}}])await assert.rejects(ask(body),{status:400})
 assert.equal(await ask({week,learner},{id:other,role:'parent'}),null)
 assert.equal(await ask({week:running,learner}),null)
 assert.equal(await mount(null)({week,learner}),null)
 assert.equal(asked.length,0)
 console.log('PASS only the parent of the student, only a finished week, and nothing without a key')

 assert.deepEqual(await ask({week,learner}),good);assert.deepEqual(await ask({week,learner}),good)
 assert.equal(asked.length,1)
 const sent=JSON.parse(asked[0].body.messages[0].content)
 assert.deepEqual(sent,{lessons:[{subject:'maths',attendance:'present',homework:{handed_in:true,score_percent:80},going_well:'the student solves equations',next_focus:'the student: fractions'},{attendance:'present',homework:'none set'}]})
 assert(!/amal|mona|secret|example\.invalid/i.test(JSON.stringify(asked[0].body)))
 assert.deepEqual(await ask({week}),good);assert.equal(JSON.parse(asked[1].body.messages[0].content).lessons.length,1)
 console.log('PASS the right lessons are sent, without names or contact details, and a saved summary is not paid for twice')

 const change=n=>c.query('UPDATE assessment_reports SET strengths=$2 WHERE booking_id=$1',[first,'Note '+n])
 await change(1);assert.equal(await ask({week,learner}),null);assert.equal(asked.length,2)
 await ready();assert.deepEqual(await ask({week,learner}),good);assert.equal(asked.length,3)
 const quiet=console.warn,warned=[];console.warn=(...a)=>warned.push(a.join(' '))
 const bad=[()=>({status:500,body:{type:'error',error:{type:'api_error',message:'x'}}}),()=>reply('',"refusal"),()=>reply(JSON.stringify({en:'Good',ar:'Good'}))]
 for(const [i,b] of bad.entries()){answer=b;await change(10+i);await ready();assert.equal(await ask({week,learner}),null)}
 console.warn=quiet
 assert.equal(warned.length,3);assert(!warned.join().includes('Note '))
 answer=()=>reply(JSON.stringify(good));await ready();assert.equal(await ask({week,learner}),null);assert.equal(asked.length,6)
 console.log('PASS a changed report is written again, a failed one shows no summary, and one report has at most 5 tries')
}finally{
 await c.query('DROP SCHEMA IF EXISTS '+schema+' CASCADE');await c.end();service.close()
}

import pg from 'pg'
import {readFileSync} from 'node:fs'
import {requireDatabaseUrl} from './load-env.mjs'
const root='http://127.0.0.1:5188'
const r=await fetch(root+'/api/demo-login',{method:'POST',headers:{origin:root,'content-type':'application/json'},body:JSON.stringify({role:'parent'})})
const {user}=await (await fetch(root+'/api/workspace',{headers:{cookie:r.headers.get('set-cookie').split(';')[0]}})).json()
const u=new URL(requireDatabaseUrl())
const c=new pg.Client({connectionString:u.href})
await c.connect()
for(const {nspname:s} of (await c.query("select nspname from pg_namespace where nspname ~ '^demo_[a-f0-9]{32}$'")).rows){
 if(!(await c.query('select to_regclass($1) as t',[s+'.accounts'])).rows[0].t)continue
 if((await c.query('select id from '+s+'.accounts where id=$1',[user.id])).rowCount){
 await c.query('SET search_path TO '+s)

 const fields='tutor_id,parent_name,parent_whatsapp,parent_email,student_grade,curriculum_slug,preferred_gender,account_id,teacher_account,learner_id'
 if(process.argv[2]==='create'){
 const result=await c.query("insert into assessment_bookings ("+fields+",intro_time,status,notes) select "+fields+",date_trunc('second',now())-interval '2 minutes','scheduled','Timed demo test' from assessment_bookings where account_id=$1 and status='scheduled' and intro_time='2026-12-25T16:00:00Z' limit 1 returning id,intro_time",[user.id])
 console.log(result.rows)
 }else{
 const result=await c.query("select attendance,attendance_auto from assessment_bookings where id=$1 and notes='Timed demo test' and account_id=$2",[process.argv[2],user.id])
 console.log(result.rows)
 if(process.argv[3]==='cleanup')await c.query("delete from assessment_bookings where id=$1 and notes='Timed demo test' and account_id=$2",[process.argv[2],user.id])
 }
 break
 }
}
await c.end()

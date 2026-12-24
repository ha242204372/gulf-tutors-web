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
 await c.query(readFileSync('db/migrations/020_classroom.sql','utf8'))
 await c.query(readFileSync('db/migrations/021_academy_core.sql','utf8'))
 await c.query(readFileSync('db/migrations/022_group.sql','utf8'))
 await c.query(readFileSync('db/migrations/023_lms.sql','utf8'))
 await c.query(readFileSync('db/migrations/024_matching.sql','utf8'))
 await c.query(readFileSync('db/migrations/025_advanced.sql','utf8'))
 await c.query(readFileSync('db/migrations/026_bids.sql','utf8'))
 await c.query(readFileSync('db/migrations/027_saved_jobs.sql','utf8'))
 await c.query(readFileSync('db/migrations/028_demo_holds.sql','utf8'))
 await c.query(readFileSync('db/migrations/029_interviews.sql','utf8'))
 await c.query(readFileSync('db/migrations/030_settlement.sql','utf8'))
 console.log(s)
 break
 }
}
await c.end()
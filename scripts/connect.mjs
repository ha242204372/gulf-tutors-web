import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import pg from 'pg'
import {loadEnv} from './load-env.mjs'
loadEnv()
async function main(){
 const url=new URL(process.env.DATABASE_URL)
 if(!['localhost','127.0.0.1'].includes(url.hostname)||url.pathname!='/gulf_tutors'||url.port!=='5432'||url.search)throw Error()
 let raw=''
 process.stdin.setEncoding('utf8')
 for await(const chunk of process.stdin)raw+=chunk
 url.password=encodeURIComponent(Buffer.from(raw.trim(),'base64').toString('utf8'))
 const connect=async(database,fn)=>{
   const target=new URL(url)
   target.pathname='/'+database
   const c=new pg.Client({connectionString:target.href,connectionTimeoutMillis:5000})
   try{await c.connect();return await fn(c)}finally{await c.end()}
 }
 await connect('postgres',async c=>{
   const found=await c.query("SELECT 1 FROM pg_database WHERE datname='gulf_tutors'")
   if(!found.rowCount)await c.query('CREATE DATABASE gulf_tutors TEMPLATE template0')
 })
 const count=await connect('gulf_tutors',async c=>(await c.query("SELECT count(*)::int AS n FROM pg_tables WHERE schemaname NOT IN ('pg_catalog','information_schema')")).rows[0].n)
 console.log('Windows PostgreSQL 17 / gulf_tutors / user tables:',count)
 if(count!==0){console.log('Existing data preserved. No changes made.');return}
 const file=readFileSync('.env','utf8')
 if(!/^DATABASE_URL=/m.test(file))throw Error()
 const temp='.env.'+randomUUID()+'.local'
 writeFileSync(temp,file.replace(/^DATABASE_URL=[^\r\n]*/m,()=> 'DATABASE_URL='+url.href),{flag:'wx',mode:0o600})
 renameSync(temp,'.env')
 console.log('Empty database verified. Local .env updated. No migrations or seed.')
}
main().catch(e=>{console.error('Database setup stopped. Code:',e.code||'CONFIG');process.exitCode=1})

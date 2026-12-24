import pg from 'pg'
import { requireDatabaseUrl } from './load-env.mjs'
const email=process.argv[2]?.trim().toLowerCase()
if(!email) throw Error('Provide the registered account email')
const client=new pg.Client({connectionString:requireDatabaseUrl()})
await client.connect()
try{
 const r=await client.query("UPDATE accounts SET role='admin' WHERE email=$1 RETURNING id",[email])
 if(!r.rowCount)throw Error('Account not found')
 await client.query('DELETE FROM sessions WHERE account_id=$1',[r.rows[0].id])
 console.log('Admin granted. Sign in again.')
}finally{await client.end()}

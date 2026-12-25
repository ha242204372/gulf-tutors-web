import {randomBytes} from 'node:crypto'
import {hashPassword} from './stage2.mjs'

const need=(ok,status=403)=>{if(!ok)throw Object.assign(Error(),{status})}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const roles=['parent','tutor','admin']
const emailPattern=/^\S+@\S+\.\S+$/
// 12 URL-safe characters: long enough for the 10-character minimum, short enough to read out.
const temporaryPassword=()=>randomBytes(9).toString('base64url')

// Admin-only user management: list, create, change role, and issue temporary passwords.
export function users(app,db){
 // Runs one statement group in a transaction; rolls back on any thrown error.
 async function inTransaction(work){
  const client=await db.connect()
  try{
   await client.query('BEGIN')
   const result=await work(client)
   await client.query('COMMIT')
   return result
  }catch(error){
   await client.query('ROLLBACK').catch(()=>{})
   throw error
  }finally{
   client.release()
  }
 }

 app.get('/api/admin/users',async(req,res)=>{
  need(req.user?.role==='admin')
  const q=typeof req.query.q==='string'?req.query.q.trim().toLowerCase().slice(0,254):''
  const {rows}=await db.query(`SELECT a.id,a.email,a.role,a.created_at,a.must_change_password,a.disabled_at,
    (SELECT t.status FROM tutor_applications t WHERE t.account_id=a.id ORDER BY t.created_at DESC LIMIT 1) AS application_status
    FROM accounts a WHERE ($1='' OR strpos(a.email,$1)>0) ORDER BY a.created_at DESC LIMIT 50`,[q])
  res.set('Cache-Control','no-store').json(rows)
 })

 // Creates an account with a temporary password. The password is returned once and stored only as a hash.
 app.post('/api/admin/users',async(req,res)=>{
  need(req.user?.role==='admin')
  const email=typeof req.body?.email==='string'?req.body.email.trim().toLowerCase():''
  need(email.length<=254&&emailPattern.test(email),400)
  need(roles.includes(req.body?.role),400)
  const password=temporaryPassword()
  const hash=await hashPassword(password)
  const created=await inTransaction(async(client)=>{
   const {rows:[row]}=await client.query(
    'INSERT INTO accounts(email,password_hash,role,must_change_password) VALUES($1,$2,$3,true) ON CONFLICT DO NOTHING RETURNING id',
    [email,hash,req.body.role])
   need(row,409)
   await client.query("INSERT INTO review_log(admin_id,entity,item,status) VALUES($1,'accounts',$2,'created')",[req.user.id,row.id])
   return row
  })
  res.status(201).set('Cache-Control','no-store').json({id:created.id,email,role:req.body.role,temporaryPassword:password})
 })

 app.post('/api/admin/users/:id/role',async(req,res)=>{
  need(req.user?.role==='admin')
  need(uuid.test(req.params.id),400)
  need(roles.includes(req.body?.role),400)
  // An admin cannot change their own role: prevents locking the last admin out.
  need(req.params.id!==req.user.id,409)
  await inTransaction(async(client)=>{
   const {rows:[target]}=await client.query('SELECT id FROM accounts WHERE id=$1 FOR UPDATE',[req.params.id])
   need(target,404)
   await client.query('UPDATE accounts SET role=$2 WHERE id=$1',[target.id,req.body.role])
   // Existing sessions keep the old role, so drop them: the user signs in again with the new role.
   await client.query('DELETE FROM sessions WHERE account_id=$1',[target.id])
   await client.query("INSERT INTO review_log(admin_id,entity,item,status) VALUES($1,'accounts',$2,$3)",[req.user.id,target.id,req.body.role])
  })
  res.json({ok:true,role:req.body.role})
 })

 // Disables or re-enables an account. A disabled account cannot sign in and its sessions end; its history is kept.
 app.post('/api/admin/users/:id/disabled',async(req,res)=>{
  need(req.user?.role==='admin')
  need(uuid.test(req.params.id),400)
  need(typeof req.body?.disabled==='boolean',400)
  need(req.params.id!==req.user.id,409)
  await inTransaction(async(client)=>{
   const {rows:[target]}=await client.query('SELECT id FROM accounts WHERE id=$1 FOR UPDATE',[req.params.id])
   need(target,404)
   await client.query('UPDATE accounts SET disabled_at=CASE WHEN $2 THEN now() ELSE NULL END WHERE id=$1',[target.id,req.body.disabled])
   if(req.body.disabled)await client.query('DELETE FROM sessions WHERE account_id=$1',[target.id])
   await client.query("INSERT INTO review_log(admin_id,entity,item,status) VALUES($1,'accounts',$2,$3)",[req.user.id,target.id,req.body.disabled?'disabled':'enabled'])
  })
  res.json({ok:true,disabled:req.body.disabled})
 })

 // Replaces a forgotten password with a new temporary one, signs the user out everywhere, and forces a change.
 app.post('/api/admin/users/:id/password',async(req,res)=>{
  need(req.user?.role==='admin')
  need(uuid.test(req.params.id),400)
  need(req.params.id!==req.user.id,409)
  const password=temporaryPassword()
  const hash=await hashPassword(password)
  const email=await inTransaction(async(client)=>{
   const {rows:[target]}=await client.query('SELECT id,email FROM accounts WHERE id=$1 FOR UPDATE',[req.params.id])
   need(target,404)
   await client.query('UPDATE accounts SET password_hash=$2,must_change_password=true WHERE id=$1',[target.id,hash])
   await client.query('DELETE FROM sessions WHERE account_id=$1',[target.id])
   await client.query('DELETE FROM password_links WHERE owner_id=$1',[target.id])
   await client.query("INSERT INTO review_log(admin_id,entity,item,status) VALUES($1,'accounts',$2,'password_reset')",[req.user.id,target.id])
   return target.email
  })
  res.set('Cache-Control','no-store').json({ok:true,email,temporaryPassword:password})
 })
}

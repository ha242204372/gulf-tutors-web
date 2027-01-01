import {createHash, randomBytes, randomInt} from 'node:crypto'
import {hashPassword} from './stage2.mjs'
import {stagesOf} from './onboarding.mjs'

const digest=x=>createHash('sha256').update(x).digest('hex')
const cookieValue=(req,name)=>req.headers.cookie?.match(new RegExp('(?:^|; *)'+name+'=([a-f0-9]{64})'))?.[1]||''
const cookieBase=()=>({httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production'||/^https:\/\//.test(process.env.PUBLIC_ORIGIN||'')})

const need=(ok,status=403)=>{if(!ok)throw Object.assign(Error(),{status})}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const roles=['parent','tutor','admin']
const emailPattern=/^\S+@\S+\.\S+$/
// 12 characters without look-alikes (0 and o, 1 and l and i), because people often retype it from a message.
const letters='abcdefghjkmnpqrstuvwxyz23456789'
const temporaryPassword=()=>Array.from({length:12},()=>letters[randomInt(letters.length)]).join('')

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
  const {rows}=await db.query(`SELECT a.id,a.email,a.display_name,a.whatsapp,a.role,a.created_at,a.must_change_password,a.disabled_at,a.test_account
    FROM accounts a WHERE ($1='' OR strpos(a.email,$1)>0) ORDER BY a.created_at DESC LIMIT 50`,[q])
  const stages=await stagesOf(db,rows.filter(r=>r.role==='tutor').map(r=>r.id))
  res.set('Cache-Control','no-store').json(rows.map(r=>({...r,tutor_step:stages[r.id]||null})))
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

 // Marks an account as a test account. Only test accounts can be entered by an admin.
 app.post('/api/admin/users/:id/test-account',async(req,res)=>{
  need(req.user?.role==='admin')
  need(uuid.test(req.params.id),400)
  need(typeof req.body?.test==='boolean',400)
  await inTransaction(async(client)=>{
   const {rows:[target]}=await client.query('SELECT id,role FROM accounts WHERE id=$1 FOR UPDATE',[req.params.id])
   need(target,404)
   need(target.role!=='admin',409)
   await client.query('UPDATE accounts SET test_account=$2 WHERE id=$1',[target.id,req.body.test])
   await client.query("INSERT INTO review_log(admin_id,entity,item,status) VALUES($1,'accounts',$2,$3)",[req.user.id,target.id,req.body.test?'test_on':'test_off'])
  })
  res.json({ok:true,test:req.body.test})
 })

 // Enters a test account (parent or tutor) for testing. The admin's key moves to the vz_admin cookie, so it can return.
 app.post('/api/admin/users/:id/sign-in-as',async(req,res)=>{
  need(req.user?.role==='admin'&&!req.user.impersonator_id)
  need(uuid.test(req.params.id),400)
  need(req.params.id!==req.user.id,409)
  const adminKey=cookieValue(req,'vz_session')
  need(adminKey,401)
  const key=randomBytes(32).toString('hex')
  await inTransaction(async(client)=>{
   const {rows:[target]}=await client.query('SELECT id,role,test_account FROM accounts WHERE id=$1 AND disabled_at IS NULL FOR UPDATE',[req.params.id])
   need(target,404)
   // Real customers cannot be entered: only accounts marked as test accounts, and never another admin.
   need(target.test_account&&target.role!=='admin',403)
   await client.query("INSERT INTO sessions(digest,account_id,expires_at,impersonator_id) VALUES($1,$2,now()+interval '1 hour',$3)",[digest(key),target.id,req.user.id])
   await client.query("INSERT INTO review_log(admin_id,entity,item,status) VALUES($1,'accounts',$2,'impersonate_start')",[req.user.id,target.id])
  })
  res.set('Cache-Control','no-store')
  res.cookie('vz_admin',adminKey,{...cookieBase(),maxAge:3600000})
   .cookie('vz_session',key,{...cookieBase(),maxAge:3600000})
   .json({ok:true})
 })

 // Ends an entered test account and restores the admin session.
 app.post('/api/admin/return',async(req,res)=>{
  need(req.user?.impersonator_id,403)
  const adminKey=cookieValue(req,'vz_admin')
  const {rows:[admin]}=await db.query(
   "SELECT a.id FROM sessions s JOIN accounts a ON a.id=s.account_id WHERE s.digest=$1 AND s.expires_at>now() AND s.impersonator_id IS NULL AND a.role='admin'",
   [digest(adminKey)])
  need(admin,401)
  await inTransaction(async(client)=>{
   await client.query('DELETE FROM sessions WHERE digest=$1',[req.digest])
   await client.query("INSERT INTO review_log(admin_id,entity,item,status) VALUES($1,'accounts',$2,'impersonate_end')",[admin.id,req.user.id])
  })
  res.set('Cache-Control','no-store')
  res.clearCookie('vz_admin',cookieBase())
   .cookie('vz_session',adminKey,{...cookieBase(),maxAge:43200000})
   .json({ok:true})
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

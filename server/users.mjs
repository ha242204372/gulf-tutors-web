const need=(ok,status=403)=>{if(!ok)throw Object.assign(Error(),{status})}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const roles=['parent','tutor','admin']

// Admin-only user management: list accounts and change their single role.
export function users(app,db){
 app.get('/api/admin/users',async(req,res)=>{
  need(req.user?.role==='admin')
  const q=typeof req.query.q==='string'?req.query.q.trim().toLowerCase().slice(0,254):''
  const {rows}=await db.query(`SELECT a.id,a.email,a.role,a.created_at,
    (SELECT t.status FROM tutor_applications t WHERE t.account_id=a.id ORDER BY t.created_at DESC LIMIT 1) AS application_status
    FROM accounts a WHERE ($1='' OR strpos(a.email,$1)>0) ORDER BY a.created_at DESC LIMIT 50`,[q])
  res.set('Cache-Control','no-store').json(rows)
 })
 app.post('/api/admin/users/:id/role',async(req,res)=>{
  need(req.user?.role==='admin')
  need(uuid.test(req.params.id),400)
  need(roles.includes(req.body?.role),400)
  // An admin cannot change their own role: prevents locking the last admin out.
  need(req.params.id!==req.user.id,409)
  const client=await db.connect()
  try{
   await client.query('BEGIN')
   const {rows:[target]}=await client.query('SELECT id FROM accounts WHERE id=$1 FOR UPDATE',[req.params.id])
   need(target,404)
   await client.query('UPDATE accounts SET role=$2 WHERE id=$1',[target.id,req.body.role])
   // Existing sessions keep the old role, so drop them: the user signs in again with the new role.
   await client.query('DELETE FROM sessions WHERE account_id=$1',[target.id])
   await client.query("INSERT INTO review_log(admin_id,entity,item,status) VALUES($1,'accounts',$2,$3)",[req.user.id,target.id,req.body.role])
   await client.query('COMMIT')
   res.json({ok:true,role:req.body.role})
  }catch(error){
   await client.query('ROLLBACK').catch(()=>{})
   throw error
  }finally{
   client.release()
  }
 })
}

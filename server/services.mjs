import nodemailer from 'nodemailer'
export function services(app,query,{random,digest,derive,demand,limits},send){
 const env=process.env
 const origin=env.PUBLIC_ORIGIN
 const demo=env.MUTQAN_DEMO_EARLY==='1'
 if(!demo&&!send&&/^https:\/\/[a-z0-9.-]+$/i.test(origin)&&env.SMTP_HOST&&env.SMTP_USER&&env.SMTP_PASS&&env.MAIL_FROM){
  const port=Number(env.SMTP_PORT||587)
  const smtp=nodemailer.createTransport({host:env.SMTP_HOST,port,secure:port===465,requireTLS:true,auth:{user:env.SMTP_USER,pass:env.SMTP_PASS}})
  send=(email,token,verify=false)=>smtp.sendMail({from:env.MAIL_FROM,to:{address:email,name:''},subject:verify?'Verify your Mutqan email':'Mutqan password reset',text:verify?'Confirm your email within 20 minutes: '+origin+'/#verify-email/'+token:'Choose a new password within 20 minutes. If you did not request this, ignore this email.\n'+origin+'/#reset/'+token})
 }
 function limit(key,max){
  const now=Date.now()
  for(const [k,v] of limits)if(v.until<=now)limits.delete(k)
  const n=limits.get(key)||{count:0,until:now+900000}
  limits.set(key,n);return ++n.count<=max
 }
 app.get('/api/discover',async(req,res)=>{
  if(req.user?.role!=='parent')return res.json({parent:false,items:[]})
  const items=await query(`SELECT t.slug,f.parent_id IS NOT NULL saved,
   EXISTS(SELECT FROM assessment_bookings b JOIN tutor_curricula tc ON tc.tutor_id=t.id JOIN curricula c ON c.id=tc.curriculum_id
    WHERE b.account_id=$1 AND b.curriculum_slug=c.slug AND b.student_grade=ANY(t.grades) AND b.cancelled_at IS NULL) AS familiar,
   EXISTS(SELECT FROM teaching_slots s WHERE s.teacher=t.teacher_account AND s.starts_at BETWEEN now() AND now()+interval '7 days'
    AND NOT EXISTS(SELECT FROM assessment_bookings b WHERE b.teacher_account=s.teacher AND b.intro_time=s.starts_at AND b.status<>'closed')) AS soon
   FROM tutors t LEFT JOIN favourites f ON f.tutor_id=t.id AND f.parent_id=$1 WHERE t.is_active AND t.is_verified`,[req.user.id])
  res.json({parent:true,items})
 })
 app.post('/api/favourite',async(req,res)=>{
  demand(req.user?.role==='parent'&&typeof req.body.save==='boolean')
  await query(req.body.save?'INSERT INTO favourites SELECT $1,id FROM tutors WHERE slug=$2 AND is_verified AND is_active ON CONFLICT DO NOTHING':'DELETE FROM favourites WHERE parent_id=$1 AND tutor_id=(SELECT id FROM tutors WHERE slug=$2)',[req.user.id,req.body.slug])
  res.json({ok:true})
 })
 app.get('/api/replacements',async(req,res)=>{
  demand(req.user?.role==='parent')
  res.json(await query('SELECT slug,full_name,starts_at FROM replacement_slots WHERE account_id=$1 AND booking=$2 ORDER BY starts_at LIMIT 100',[req.user.id,req.query.id]))
 })
 app.post('/api/verify-email',async(req,res)=>{
  demand(!demo&&send,503)
  if(req.body.token){
   demand(typeof req.body.token==='string'&&req.body.token.length===64,400)
   const rows=await query(`WITH used AS (DELETE FROM email_checks WHERE digest=$1 AND expires_at>now() RETURNING owner_id)
   UPDATE accounts SET verified_at=now() WHERE id IN (SELECT owner_id FROM used) RETURNING id`,[digest(req.body.token)])
   demand(rows.length,400)
  }else{
   demand(req.user,401)
   demand(limit('verify:'+req.user.id,3),429)
   const token=random()
   await query("INSERT INTO email_checks VALUES($1,$2,now()+interval '20 minutes') ON CONFLICT(owner_id) DO UPDATE SET digest=$2,expires_at=excluded.expires_at",[req.user.id,digest(token)])
   await send(req.user.email,token,true)
  }
  res.json({ok:true})
 })
 app.post('/api/whatsapp',async(req,res)=>{
  demand(req.user?.role==='parent')
  if(req.body.optIn===false)await query('DELETE FROM wa_preferences WHERE owner_id=$1',[req.user.id])
  else{
   demand(req.body.optIn===true&&typeof req.body.phone==='string'&&/^\+(9665\d{8}|9715\d{8})$/.test(req.body.phone),400)
   await query('INSERT INTO wa_preferences(owner_id,phone,reports) VALUES($1,$2,$3) ON CONFLICT(owner_id) DO UPDATE SET phone=$2,reports=$3,opted_at=now()',[req.user.id,req.body.phone,req.body.reports===true])
  }
  res.json({ok:true})
 })
 app.post('/api/recover',async(req,res)=>{
  demand(!demo&&send,503)
  const email=String(req.body.email||'').trim().toLowerCase()
  demand(email.length<=254&&/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email),400)
  demand(limit('recover:'+req.ip,20),429)
  if(limit('mail:'+digest(email),3)){
   const token=random()
   const rows=await query(`INSERT INTO password_links(owner_id,digest,expires_at)
    SELECT id,$2,now()+interval '20 minutes' FROM accounts WHERE email=$1
    ON CONFLICT(owner_id) DO UPDATE SET digest=excluded.digest,expires_at=excluded.expires_at RETURNING owner_id`,[email,digest(token)])
   if(rows.length)void Promise.resolve().then(()=>send(email,token)).catch(async()=>{
    console.warn('Reset delivery failed')
    await query('DELETE FROM password_links WHERE digest=$1',[digest(token)]).catch(()=>{})
   })
  }
  res.json({ok:true})
 })
 app.post('/api/reset',async(req,res)=>{
  demand(!demo&&send,503)
  demand(limit('reset:'+req.ip,12),429)
  const {token,password}=req.body
  demand(typeof token==='string'&&/^[a-f0-9]{64}$/.test(token)&&typeof password==='string'&&password.length>=10&&password.length<=200,400)
  const salt=random(),hash=salt+':'+(await derive(password,salt,64)).toString('hex')
  const rows=await query(`WITH used AS (DELETE FROM password_links WHERE digest=$1 AND expires_at>now() RETURNING owner_id),
   changed AS (UPDATE accounts SET password_hash=$2 WHERE id IN (SELECT owner_id FROM used) RETURNING id),
   revoked AS (DELETE FROM sessions WHERE account_id IN (SELECT id FROM changed))
   SELECT id FROM changed`,[digest(token),hash])
  demand(rows.length,400)
  res.json({ok:true})
 })
 app.get('/api/alerts',async(req,res)=>{
  demand(req.user,401)
  const args=[req.user.id]
  await query(`INSERT INTO alerts(owner_id,kind,ref)
   SELECT $1,'soon',id::text||intro_time::text FROM assessment_bookings WHERE (account_id=$1 OR teacher_account=$1)
    AND status='scheduled' AND intro_time BETWEEN now() AND now()+interval '30 minutes' ON CONFLICT DO NOTHING`,args)
  res.json({items:await query('SELECT id,kind,ref,created_at,seen_at FROM alerts WHERE owner_id=$1 ORDER BY (seen_at IS NULL) DESC,id DESC LIMIT 50',args),
   unread:(await query('SELECT count(*)::int AS n FROM alerts WHERE owner_id=$1 AND seen_at IS NULL',args))[0].n})
 })
 app.post('/api/alerts',async(req,res)=>{
  demand(req.user,401)
  const id=req.body.id
  demand(id==='all'||/^\d{1,18}$/.test(String(id)),400)
  await query('UPDATE alerts SET seen_at=now() WHERE owner_id=$1 AND seen_at IS NULL AND ($2::bigint IS NULL OR id=$2)',[req.user.id,id==='all'?null:id])
  res.json({ok:true})
 })
}

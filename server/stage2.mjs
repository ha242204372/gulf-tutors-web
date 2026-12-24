import {services} from './services.mjs'
import {gateway} from './payments.mjs'
import {randomBytes, scrypt, timingSafeEqual, createHash} from 'node:crypto'
import {promisify} from 'node:util'
const derive=promisify(scrypt)
const digest=x=>createHash('sha256').update(x).digest('hex')
const random=()=>randomBytes(32).toString('hex')
const limits=new Map()
function demand(condition,status=403){
  if(!condition) throw Object.assign(new Error(),{status})
}
export function attach(app,db,send){
 const query=async(sql,values=[])=>(await db.query(sql,values)).rows
 app.use('/api',async(req,res,next)=>{
  res.set('Cache-Control','no-store')
  if(req.method!=='GET'){
   demand(req.is('application/json')&&req.get('sec-fetch-site')!=='cross-site')
   // When the public origin is configured, a browser POST must come from it.
   // Requests without an Origin header (non-browser clients) are still gated by the JSON check above.
   const origin=req.get('origin')
   if(origin&&process.env.PUBLIC_ORIGIN)demand(origin===process.env.PUBLIC_ORIGIN)
  }
  req.digest=digest(req.headers.cookie?.match(/(?:^|; *)mq_session=([a-f0-9]{64})/)?.[1]||'')
  ;[req.user]=await query('SELECT a.id,a.email,a.role FROM accounts a JOIN sessions s ON a.id=s.account_id WHERE digest=$1 AND expires_at>now()',[req.digest])
  next()
 })
 services(app,query,{random,digest,derive,demand,limits},send)
 const {enabled,mode,currencies}=gateway(app,db)
 app.post('/api/account',async(req,res)=>{
  const {email:raw,password,role,action}=req.body
  demand(typeof raw==='string'&&typeof password==='string'&&password.length>=10&&password.length<=200,400)
  const email=raw.trim().toLowerCase()
  demand(email.length<=254&&/^\S+@\S+\.\S+$/.test(email),400)
  const now=Date.now()
  for(const [k,v] of limits)if(v.until<now)limits.delete(k)
  const n=limits.get(req.ip)||{until:now+60000,count:0}
  limits.set(req.ip,n);demand(++n.count<=20,429)
  let uid
  if(action==='register'){
   demand(['parent','tutor'].includes(role))
   const salt=random(), hash=(await derive(password,salt,64)).toString('hex')
   const [user]=await query('INSERT INTO accounts(email,password_hash,role) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id',[email,salt+':'+hash,role])
   demand(user,409);uid=user.id
  }else{
   const [user]=await query('SELECT id,password_hash FROM accounts WHERE email=$1',[email])
   const [salt,h]=user?.password_hash.split(':')||[random()]
   const provided=await derive(password,salt,64)
   demand(user&&timingSafeEqual(provided,Buffer.from(h,'hex')),401);uid=user.id
  }
  const key=random()
  await query('DELETE FROM sessions WHERE digest=$1 OR expires_at<now()',[req.digest])
  await query("INSERT INTO sessions VALUES($1,$2,now()+interval '12 hours')",[digest(key),uid])
  res.cookie('mq_session',key,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production'||/^https:\/\//.test(process.env.PUBLIC_ORIGIN||''),maxAge:43200000}).json({ok:true})
 })
 app.post('/api/settings',async(req,res)=>{
  demand(req.user,401)
  const {name,avatar,action,current,password}=req.body
  const uid=req.user.id
  if(action==='profile'){
   demand(typeof name==='string'&&name.trim().length<=48&&!/[\p{Cc}<>]/u.test(name),400)
   demand(avatar===null||(typeof avatar==='string'&&avatar.length<=80000&&/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/.test(avatar)),400)
   await query('UPDATE accounts SET display_name=$2,avatar=$3 WHERE id=$1',[uid,name.trim()||null,avatar])
  }else if(action==='password'){
   demand(process.env.MUTQAN_DEMO_EARLY!=='1')
   demand(typeof current==='string'&&current.length<=200&&typeof password==='string'&&password.length>=10&&password.length<=200&&password!==current,400)
   const k='password-'+uid,now=Date.now()
   const n=limits.get(k)?.until>now?limits.get(k):{until:now+60000,count:0}
   limits.set(k,n);demand(++n.count<=6,429)
   const [user]=await query('SELECT password_hash FROM accounts WHERE id=$1',[uid])
   const [salt,h]=user.password_hash.split(':')
   demand(timingSafeEqual(await derive(current,salt,64),Buffer.from(h,'hex')),401)
   const fresh=random(),hash=fresh+':'+(await derive(password,fresh,64)).toString('hex')
   const changed=await query(`WITH updated AS (UPDATE accounts SET password_hash=$2 WHERE id=$1 AND password_hash=$3 RETURNING id),
    invalidated AS (DELETE FROM password_links WHERE owner_id IN (SELECT id FROM updated)),
    revoked AS (DELETE FROM sessions WHERE account_id IN (SELECT id FROM updated) AND digest<>$4)
    SELECT id FROM updated`,[uid,hash,user.password_hash,req.digest])
   demand(changed.length,409)
  }else demand(false,400)
  res.json({ok:true})
 })
 app.post('/api/logout',async(req,res)=>{
  await query('DELETE FROM sessions WHERE digest=$1',[req.digest])
  res.clearCookie('mq_session').json({ok:true})
 })
 app.post('/api/family',async(req,res)=>{
  demand(req.user?.role==='parent')
  const owner=req.user.id,{action,id,nickname,learner}=req.body
  if(action==='link'){
   demand((await query(`UPDATE assessment_bookings SET learner_id=$1 WHERE id=$2 AND account_id=$3 AND learner_id IS NULL
    AND EXISTS(SELECT FROM learners WHERE id=$1 AND owner_id=$3) RETURNING id`,[learner,id,owner])).length,409)
  }else{
   demand(typeof nickname==='string'&&/^[\p{L}][\p{L}\p{M} '-]{0,31}$/u.test(nickname.trim()),400)
   if(action==='create')demand((await query('INSERT INTO learners(owner_id,nickname) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING id',[owner,nickname.trim()])).length,409)
   else if(action==='rename'){
    try{demand((await query('UPDATE learners SET nickname=$3 WHERE id=$1 AND owner_id=$2 RETURNING id',[id,owner,nickname.trim()])).length)}
    catch(e){if(e.code==='23505')e.status=409;throw e}
   }else demand(false,400)
  }
  res.json({ok:true})
 })
 app.get('/api/workspace',async(req,res)=>{
  let user=req.user
  if(!user)return res.json({user:null})
  const admin=user.role==='admin'
  const [profile]=await query('SELECT display_name,avatar,verified_at,EXISTS(SELECT FROM wa_preferences WHERE owner_id=$1) AS wa FROM accounts WHERE id=$1',[user.id])
  user={...user,...profile,demoMode:process.env.MUTQAN_DEMO_EARLY==='1'}
  const records=table=>query('SELECT * FROM '+table+' WHERE account_id=$1 OR $2 ORDER BY created_at DESC LIMIT 200',[user.id,admin])
  res.json({user,learners:await query('SELECT id,nickname FROM learners WHERE owner_id=$1 ORDER BY created_at',[user.id]),bookings:await query(`SELECT CASE WHEN b.account_id=$1 THEN b.learner_id END AS learner_id,b.id,b.order_id,b.attendance,b.attendance_auto,r.subject,
    CASE WHEN NOT $2 THEN (SELECT to_jsonb(h)-'booking_id' FROM homework h WHERE h.booking_id=b.id) END AS homework,(SELECT stars FROM lesson_ratings WHERE booking_id=b.id) AS stars,(b.teacher_account IS NOT NULL AND b.account_id IS NOT NULL) AS paired,CASE WHEN b.cancelled_at IS NULL THEN b.status ELSE 'cancelled' END AS status,
    (SELECT slug FROM tutors WHERE teacher_account=b.teacher_account) AS teacher_slug,b.student_grade,b.curriculum_slug,b.intro_time,b.preferred_gender,
    CASE WHEN b.teacher_account<>$1 OR b.teacher_account IS NULL THEN b.parent_name END AS parent_name,
    CASE WHEN $2 THEN b.parent_email END AS parent_email, CASE WHEN $2 THEN b.parent_whatsapp END AS parent_whatsapp,
    CASE WHEN $2 OR b.account_id=$1 THEN b.notes END AS notes,coalesce(t.full_name,a.full_name) AS teacher_name,r.strengths,r.next_steps
    FROM assessment_bookings b LEFT JOIN tutors t ON t.id=b.tutor_id LEFT JOIN teaching_offers o ON o.id=b.offer_id
    LEFT JOIN tutor_applications a ON o.application_id=a.id LEFT JOIN assessment_reports r ON r.booking_id=b.id
    WHERE b.account_id=$1 OR b.teacher_account=$1 OR $2 ORDER BY b.created_at DESC LIMIT 200`,[user.id,admin]),applications:await records('tutor_applications'),enabled,mode,currencies,
   packages:await query('SELECT id,name_en,name_ar,price_sar,price_aed,sessions_per_month FROM packages ORDER BY sort_order'),
   feedback:admin?await query("SELECT booking_id,comment_text,stars,moderation FROM lesson_ratings WHERE moderation IN ('pending','published') ORDER BY moderation,created_at DESC"):[],
   agreements:await query('SELECT * FROM matched_plans WHERE owner_id=$1',[user.id]),
   orders:await query(`SELECT o.id,o.status,o.package_id,o.currency,o.amount_minor,o.environment,o.lesson_count,EXISTS(SELECT FROM support_cases s WHERE s.order_id=o.id AND s.state IN ('open','approved')) AS held,(SELECT count(*)::int FROM assessment_bookings b WHERE b.order_id=o.id AND b.cancelled_at IS NULL) AS used,o.created_at,o.paid_at,
    CASE WHEN o.account_id=$1 AND o.environment=$3 THEN o.checkout_url END checkout_url,o.offer_id,m.slug,m.grade,m.curriculum,coalesce(o.agreed_label,p.name_en) name_en,coalesce(o.agreed_label,p.name_ar) name_ar,r.issued_at
    FROM package_orders o LEFT JOIN matched_plans m ON m.id=o.offer_id LEFT JOIN packages p ON p.id=o.package_id LEFT JOIN package_receipts r ON r.order_id=o.id
    WHERE o.account_id=$1 OR $2 ORDER BY o.created_at DESC LIMIT 200`,[user.id,admin,mode])})
 })
 app.post('/api/review',async(req,res)=>{
  demand(req.user?.role==='admin')
  const {kind,id,status,previous}=req.body
  const table=kind==='booking'?'assessment_bookings':'tutor_applications'
  demand((kind==='booking'?['pending','scheduled','contacted','closed']:['pending','reviewing','accepted','rejected']).includes(status),400)
  const changed=await query(`WITH changed AS (UPDATE ${table} SET status=$1 WHERE id=$2 AND status=$3 ${kind==='booking'?'AND order_id IS NULL AND cancelled_at IS NULL':''} RETURNING id)
    INSERT INTO review_log(admin_id,entity,item,status) SELECT $4,$5,id,$1 FROM changed RETURNING id`,[status,id,previous,req.user.id,table])
  demand(changed.length,409);res.json({ok:true})
 })
}

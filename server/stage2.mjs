import {services} from './services.mjs'
import {subjects as catalog} from './market.mjs'
import {gateway} from './payments.mjs'
import {randomBytes, scrypt, timingSafeEqual, createHash} from 'node:crypto'
import {promisify} from 'node:util'
const derive=promisify(scrypt)
// Same stored format as sign-up: "salt:hex(scrypt(password, salt, 64))".
export const hashPassword=async password=>{const salt=randomBytes(32).toString('hex');return salt+':'+(await derive(password,salt,64)).toString('hex')}
const digest=x=>createHash('sha256').update(x).digest('hex')
const random=()=>randomBytes(32).toString('hex')
import {allow} from './ratelimit.mjs'
const nameOk=name=>typeof name==='string'&&name.trim().length<=48&&!/[\p{Cc}<>]/u.test(name)
export const phoneOk=phone=>typeof phone==='string'&&/^\+[1-9]\d{8,14}$/.test(phone)
const shortText=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=120
// The columns of a student profile, checked against the same lists a request uses. A profile is saved whole or not at all.
function profileValues(p){
 const {curriculum,grade,subjects,times=[]}=p&&typeof p==='object'?p:{}
 const list=(v,allowed)=>Array.isArray(v)&&new Set(v).size===v.length&&v.every(x=>allowed.includes(x))
 const other=curriculum==='other'
 demand(other||typeof curriculum==='string'&&Object.hasOwn(catalog,curriculum),400)
 demand(['g6-8','g9-10','g11-12','university','adult'].includes(grade),400)
 demand(list(subjects,other?['other']:[...catalog[curriculum],'other'])&&subjects.length,400)
 demand(list(times,['morning','afternoon','evening','weekend']),400)
 demand((!other||shortText(p.other_curriculum))&&(!subjects.includes('other')||shortText(p.other_subject)),400)
 return [curriculum,other?p.other_curriculum.trim():null,grade,subjects,subjects.includes('other')?p.other_subject.trim():null,times]
}
// `reason` is a short word the sign-in page turns into a clear message. It never says whether an email exists.
function demand(condition,status=403,reason){
  if(!condition) throw Object.assign(new Error(),{status,reason})
}
const cookieBase=()=>({httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production'||/^https:\/\//.test(process.env.PUBLIC_ORIGIN||'')})
const adminDigest=req=>digest(req.headers.cookie?.match(/(?:^|; *)vz_admin=([a-f0-9]{64})/)?.[1]||'')
// The page's own address: the public one, or the host this request was sent to (localhost on the server PC).
function sameSite(req,origin){
  if(origin===process.env.PUBLIC_ORIGIN)return true
  try{return new URL(origin).host===req.get('host')}catch{return false}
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
   if(origin&&process.env.PUBLIC_ORIGIN)demand(sameSite(req,origin),403,'address')
  }
  req.digest=digest(req.headers.cookie?.match(/(?:^|; *)vz_session=([a-f0-9]{64})/)?.[1]||'')
  ;[req.user]=await query('SELECT a.id,a.email,a.role,a.must_change_password,s.impersonator_id FROM accounts a JOIN sessions s ON a.id=s.account_id WHERE digest=$1 AND expires_at>now() AND a.disabled_at IS NULL',[req.digest])
  // An account with a temporary password can only sign out, read its workspace, or choose a new password.
  if(req.user?.must_change_password&&!['/account','/settings','/workspace','/logout','/admin/return'].includes(req.path))return demand(false,403)
  next()
 })
 services(app,query,{random,digest,derive,demand},send)
 const {enabled,mode,currencies,...payments}=gateway(app,db)
 if(app.locals)app.locals.payments=payments
 app.post('/api/account',async(req,res)=>{
  const {email:raw,password,role,action,name,whatsapp}=req.body
  demand(typeof raw==='string'&&typeof password==='string'&&password.length<=200&&(action!=='register'||password.length>=10),400)
  const email=raw.trim().toLowerCase()
  demand(email.length<=254&&/^\S+@\S+\.\S+$/.test(email),400)
  demand(await allow(query,'account:'+req.ip,20,60000),429)
  let uid
  if(action==='register'){
   demand(['parent','tutor'].includes(role))
   demand((name===undefined||nameOk(name))&&(whatsapp===undefined||phoneOk(whatsapp)),400)
   const salt=random(), hash=(await derive(password,salt,64)).toString('hex')
   const [user]=await query('INSERT INTO accounts(email,password_hash,role,display_name,whatsapp) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING id',[email,salt+':'+hash,role,name?.trim()||null,whatsapp||null])
   demand(user,409,'taken');uid=user.id
  }else{
   // Guessing one account's password stops after 10 tries. A correct sign-in clears the count.
   const tries='login:'+digest(req.ip+' '+email)
   demand(await allow(query,tries,10,900000),429,'tries')
   const [user]=await query('SELECT id,password_hash,disabled_at FROM accounts WHERE email=$1',[email])
   const [salt,h]=user?.password_hash.split(':')||[random()]
   const matches=async value=>{const provided=await derive(value,salt,64),stored=Buffer.from(h||'','hex');return stored.length===64&&timingSafeEqual(provided,stored)}
   // A password copied from a message often brings a space along.
   demand(await matches(password)||password!==password.trim()&&await matches(password.trim()),401)
   // Checked after the password, so a disabled account is not revealed to anyone who does not know its password.
   demand(!user.disabled_at,403,'disabled');uid=user.id
   await query('DELETE FROM rate_limits WHERE key=$1',[tries])
  }
  const key=random()
  await query('DELETE FROM sessions WHERE digest IN ($1,$2) OR expires_at<now()',[req.digest,adminDigest(req)])
  await query("INSERT INTO sessions VALUES($1,$2,now()+interval '12 hours')",[digest(key),uid])
  res.cookie('vz_session',key,{...cookieBase(),maxAge:43200000}).clearCookie('vz_admin',cookieBase()).json({ok:true})
 })
 app.post('/api/settings',async(req,res)=>{
  demand(req.user,401)
  const {name,avatar,action,current,password,whatsapp}=req.body
  const uid=req.user.id
  demand(!req.user.must_change_password||action==='password',403)
  if(action==='profile'){
   demand(nameOk(name)&&(whatsapp===undefined||phoneOk(whatsapp)),400)
   demand(avatar===null||(typeof avatar==='string'&&avatar.length<=80000&&/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/.test(avatar)),400)
   await query('UPDATE accounts SET display_name=$2,avatar=$3,whatsapp=coalesce($4,whatsapp) WHERE id=$1',[uid,name.trim()||null,avatar,whatsapp??null])
  }else if(action==='password'){
   // Password changes are a demo-only feature, except for an account that must replace its temporary password.
   demand(process.env.VIZPROLMS_DEMO_EARLY!=='1'||req.user.must_change_password)
   demand(typeof current==='string'&&current.length<=200&&typeof password==='string'&&password.length>=10&&password.length<=200&&password!==current,400)
   demand(await allow(query,'password:'+uid,6,60000),429)
   const [user]=await query('SELECT password_hash FROM accounts WHERE id=$1',[uid])
   const [salt,h]=user.password_hash.split(':')
   demand(timingSafeEqual(await derive(current,salt,64),Buffer.from(h,'hex')),401)
   const fresh=random(),hash=fresh+':'+(await derive(password,fresh,64)).toString('hex')
   const changed=await query(`WITH updated AS (UPDATE accounts SET password_hash=$2,must_change_password=false WHERE id=$1 AND password_hash=$3 RETURNING id),
    invalidated AS (DELETE FROM password_links WHERE owner_id IN (SELECT id FROM updated)),
    revoked AS (DELETE FROM sessions WHERE account_id IN (SELECT id FROM updated) AND digest<>$4)
    SELECT id FROM updated`,[uid,hash,user.password_hash,req.digest])
   demand(changed.length,409)
  }else demand(false,400)
  res.json({ok:true})
 })
 app.post('/api/logout',async(req,res)=>{
  // Signing out of a test account also ends the admin session kept behind it.
  await query('DELETE FROM sessions WHERE digest IN ($1,$2)',[req.digest,adminDigest(req)])
  res.clearCookie('vz_admin',cookieBase()).clearCookie('vz_session',cookieBase()).json({ok:true})
 })
 app.post('/api/family',async(req,res)=>{
  demand(req.user?.role==='parent')
  const owner=req.user.id,{action,id,nickname,learner,profile}=req.body
  let created
  if(action==='link'){
   demand((await query(`UPDATE assessment_bookings SET learner_id=$1 WHERE id=$2 AND account_id=$3 AND learner_id IS NULL
    AND EXISTS(SELECT FROM learners WHERE id=$1 AND owner_id=$3) RETURNING id`,[learner,id,owner])).length,409)
  }else{
   demand(typeof nickname==='string'&&/^[\p{L}][\p{L}\p{M} '-]{0,31}$/u.test(nickname.trim()),400)
   if(action==='create'){
    // Course enrolment adds a student by name only; the profile can follow later.
    const values=profile===undefined?[null,null,null,[],null,[]]:profileValues(profile)
    ;[created]=await query('INSERT INTO learners(owner_id,nickname,curriculum,other_curriculum,grade,subjects,other_subject,study_times) VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING RETURNING id',[owner,nickname.trim(),...values])
    demand(created,409)
   }
   else if(action==='rename'){
    try{demand((await query('UPDATE learners SET nickname=$3 WHERE id=$1 AND owner_id=$2 RETURNING id',[id,owner,nickname.trim()])).length)}
    catch(e){if(e.code==='23505')e.status=409;throw e}
   }else if(action==='update'){
    try{[created]=await query('UPDATE learners SET nickname=$3,curriculum=$4,other_curriculum=$5,grade=$6,subjects=$7,other_subject=$8,study_times=$9 WHERE id=$1 AND owner_id=$2 RETURNING id',[id,owner,nickname.trim(),...profileValues(profile)])}
    catch(e){if(e.code==='23505')e.status=409;throw e}
    demand(created)
   }else demand(false,400)
  }
  res.json({ok:true,id:created?.id})
 })
 app.get('/api/workspace',async(req,res)=>{
  let user=req.user
  if(!user)return res.json({user:null})
  const admin=user.role==='admin'
  const [profile]=await query('SELECT display_name,whatsapp,avatar,verified_at,EXISTS(SELECT FROM wa_preferences WHERE owner_id=$1) AS wa FROM accounts WHERE id=$1',[user.id])
  user={...user,...profile,demoMode:process.env.VIZPROLMS_DEMO_EARLY==='1'}
  res.json({user,learners:await query(`SELECT id,nickname,curriculum,other_curriculum,grade,subjects,other_subject,study_times,(SELECT json_build_object('date',to_char(r.exam_date,'YYYY-MM-DD'),'target',r.target_grade,'subject',r.subject) FROM learning_requests r WHERE r.learner_id=learners.id AND r.owner_id=learners.owner_id AND r.state<>'closed' AND r.exam_date>=current_date ORDER BY r.exam_date LIMIT 1) AS exam FROM learners WHERE owner_id=$1 ORDER BY created_at`,[user.id]),bookings:await query(`SELECT CASE WHEN b.account_id=$1 THEN b.learner_id END AS learner_id,b.id,b.order_id,b.no_show,$2 AND b.no_show='student' AND EXISTS(SELECT FROM lesson_funds f WHERE f.booking_id=b.id AND f.state IN ('held','audit','disputed')) AS returnable,b.started_at,b.offer_id IS NOT NULL AS bid,
    CASE WHEN $2 THEN b.account_id IS NOT NULL OR EXISTS(SELECT FROM accounts c WHERE c.role='parent' AND c.disabled_at IS NULL AND lower(c.email)=lower(b.parent_email)) END AS has_account,b.attendance,b.attendance_auto,r.subject,
    CASE WHEN NOT $2 THEN (SELECT to_jsonb(h)-'booking_id' FROM homework h WHERE h.booking_id=b.id) END AS homework,(SELECT stars FROM lesson_ratings WHERE booking_id=b.id) AS stars,(b.teacher_account IS NOT NULL AND b.account_id IS NOT NULL) AS paired,CASE WHEN b.cancelled_at IS NULL THEN b.status ELSE 'cancelled' END AS status,
    (SELECT slug FROM tutors WHERE teacher_account=b.teacher_account) AS teacher_slug,b.student_grade,b.curriculum_slug,b.intro_time,b.preferred_gender,
    CASE WHEN b.teacher_account<>$1 OR b.teacher_account IS NULL THEN b.parent_name END AS parent_name,
    CASE WHEN $2 THEN b.parent_email END AS parent_email, CASE WHEN $2 THEN b.parent_whatsapp END AS parent_whatsapp,
    CASE WHEN $2 OR b.account_id=$1 THEN b.notes END AS notes,coalesce(t.full_name,a.full_name) AS teacher_name,r.strengths,r.next_steps
    FROM assessment_bookings b LEFT JOIN tutors t ON t.id=b.tutor_id LEFT JOIN teaching_offers o ON o.id=b.offer_id
    LEFT JOIN tutor_applications a ON o.application_id=a.id LEFT JOIN assessment_reports r ON r.booking_id=b.id
    WHERE b.account_id=$1 OR b.teacher_account=$1 OR $2 ORDER BY b.created_at DESC LIMIT 200`,[user.id,admin]),applications:await query(`SELECT a.*,ARRAY(SELECT kind FROM tutor_checks WHERE application_id=a.id) AS checks,CASE WHEN $2 AND a.account_id IS NULL THEN (SELECT json_build_object('role',c.role,'confirmed',c.verified_at IS NOT NULL,'disabled',c.disabled_at IS NOT NULL) FROM accounts c WHERE c.email=lower(trim(a.email))) END AS login FROM tutor_applications a WHERE account_id=$1 OR $2 ORDER BY created_at DESC LIMIT 200`,[user.id,admin]),enabled,mode,currencies,
   packages:await query('SELECT id,name_en,name_ar,price_sar,price_aed,sessions_per_month FROM packages ORDER BY sort_order'),
   feedback:admin?await query("SELECT booking_id,comment_text,stars,moderation FROM lesson_ratings WHERE moderation IN ('pending','published') ORDER BY moderation,created_at DESC"):[],
   agreements:await query('SELECT * FROM matched_plans WHERE owner_id=$1',[user.id]),
   orders:await query(`SELECT o.id,o.status,o.package_id,o.currency,o.amount_minor,o.environment,o.lesson_count,EXISTS(SELECT FROM support_cases s WHERE s.order_id=o.id AND s.state='open') AS held,(SELECT count(*)::int FROM assessment_bookings b WHERE b.order_id=o.id AND b.cancelled_at IS NULL) AS used,o.created_at,o.paid_at,
    o.credits_closed_at IS NOT NULL AS closed,coalesce((SELECT sum(amount_minor) FROM refunds WHERE package_order=o.id AND status='succeeded'),0)::int AS refunded,
    (SELECT id FROM payment_documents WHERE order_id=o.id AND kind='receipt') AS document_id,
    ARRAY(SELECT id FROM payment_documents WHERE order_id=o.id AND kind='refund' ORDER BY number) AS refund_documents,
    CASE WHEN o.account_id=$1 AND o.environment=$3 THEN o.checkout_url END checkout_url,o.offer_id,m.slug,m.grade,m.curriculum,coalesce(o.agreed_label,p.name_en) name_en,coalesce(o.agreed_label,p.name_ar) name_ar,r.issued_at
    FROM package_orders o LEFT JOIN matched_plans m ON m.id=o.offer_id LEFT JOIN packages p ON p.id=o.package_id LEFT JOIN package_receipts r ON r.order_id=o.id
    WHERE o.account_id=$1 OR $2 ORDER BY o.created_at DESC LIMIT 200`,[user.id,admin,mode])})
 })
 app.post('/api/review',async(req,res)=>{
  demand(req.user?.role==='admin')
  const {kind,id,status,previous}=req.body
  const table=kind==='booking'?'assessment_bookings':'tutor_applications'
  demand((kind==='booking'?['pending','scheduled','contacted','closed']:['pending','reviewing','accepted','rejected']).includes(status),400)
  const changed=await query(`WITH changed AS (UPDATE ${table} SET status=$1 WHERE id=$2 AND status=$3 ${kind==='booking'?"AND order_id IS NULL AND cancelled_at IS NULL AND ($1<>'scheduled' OR teacher_account IS NOT NULL)":''} RETURNING id)
    INSERT INTO review_log(admin_id,entity,item,status) SELECT $4,$5,id,$1 FROM changed RETURNING id`,[status,id,previous,req.user.id,table])
  demand(changed.length,409);res.json({ok:true})
 })
}

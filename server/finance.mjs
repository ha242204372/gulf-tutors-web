import {scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {allow} from './ratelimit.mjs'
import {refunds} from './refunds.mjs'
import {payouts,validIban,MINIMUM_PAYOUT} from './payouts.mjs'
import {seller} from './moyasar.mjs'
const derive=promisify(scrypt)
const need=(ok,status=403)=>{if(!ok)throw Object.assign(Error(),{status})}
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v)
const masked=iban=>iban&&iban.slice(0,4)+' •••• '+iban.slice(-4)
// The QR code of a Saudi simplified tax invoice: tag, length, value for five fields, in base64.
function taxCode(d){
 const fields=[d.seller,d.vat_number,new Date(d.issued_at).toISOString().replace(/\.\d+/,''),(d.amount_minor/100).toFixed(2),(d.vat_minor/100).toFixed(2)]
 return Buffer.concat(fields.map((v,i)=>{const b=Buffer.from(v,'utf8');return Buffer.concat([Buffer.from([i+1,b.length]),b])})).toString('base64')
}
export function finance(app,db){
 const {api,reconcile}=app.locals.payments
 const back=refunds(db,api),out=payouts(db,api)
 const query=async(sql,args)=>(await db.query(sql,args)).rows
 const quietly=work=>work().catch(e=>console.error('Payment task failed:',e.gateway||e.code||e.status||e.name))
 // Refunds are saved first and sent after the answer, so a slow gateway never blocks the admin.
 app.locals.sendRefund=id=>void quietly(()=>back.run(id))
 let running=false,lastCheck=null
 async function tick(){
  if(running)return
  running=true
  try{for(const work of [api.check,reconcile,back.tick,out.tick])await quietly(work);lastCheck=new Date().toISOString()}finally{running=false}
 }
 const pause=Number(process.env.PAYMENT_CHECK_SECONDS)
 setInterval(tick,(pause>=1&&pause<=600?pause:60)*1000).unref()
 void tick()

 // ---- Tutor: bank details and payouts
 app.get('/api/payouts',async(req,res)=>{
  need(req.user?.role==='tutor')
  const [bank]=await query('SELECT name,iban,city,mobile,updated_at FROM payout_accounts WHERE tutor_id=$1',[req.user.id])
  const available=await query(`SELECT s.environment,s.currency,sum(s.tutor_minor)::int amount_minor,count(*)::int lessons FROM lesson_splits s JOIN tutor_earnings e USING(booking_id)
   WHERE s.tutor_id=$1 AND e.state='review' AND e.payout_id IS NULL GROUP BY 1,2 ORDER BY 1,2`,[req.user.id])
  const rows=await query('SELECT id,environment,currency,amount_minor,lessons,state,iban,reference,CASE WHEN state=\'rejected\' THEN failure END failure,requested_at,paid_at FROM payouts WHERE tutor_id=$1 ORDER BY requested_at DESC LIMIT 100',[req.user.id])
  res.json({bank:bank?{...bank,iban:masked(bank.iban)}:null,available,minimum:MINIMUM_PAYOUT,rows:rows.map(r=>({...r,iban:masked(r.iban)}))})
 })
 app.post('/api/payouts',async(req,res)=>{
  const u=req.user,b=req.body
  need(u?.role==='tutor')
  if(b.action==='bank'){
   need(await allow(query,'bank:'+u.id,6,900000),429)
   const iban=String(b.iban||'').replace(/\s/g,'').toUpperCase(),name=String(b.name||'').trim(),city=String(b.city||'').trim(),mobile=String(b.mobile||'').replace(/[\s-]/g,'')
   need(validIban(iban)&&/^[\p{L}][\p{L}\p{M} .'-]{2,69}$/u.test(name)&&/^[\p{L}][\p{L}\p{M} .'-]{1,49}$/u.test(city)&&/^\+\d{8,15}$/.test(mobile),400)
   // Asking for the password stops someone at an open session from redirecting the money.
   need(typeof b.password==='string'&&b.password.length<=200,400)
   const [{password_hash}]=await query('SELECT password_hash FROM accounts WHERE id=$1',[u.id])
   const [salt,hash]=password_hash.split(':')
   need(timingSafeEqual(await derive(b.password,salt,64),Buffer.from(hash,'hex')),401)
   await query('INSERT INTO payout_accounts(tutor_id,name,iban,city,mobile) VALUES($1,$2,$3,$4,$5) ON CONFLICT(tutor_id) DO UPDATE SET name=$2,iban=$3,city=$4,mobile=$5,updated_at=now()',[u.id,name,iban,city,mobile])
   await query("INSERT INTO alerts(owner_id,kind) VALUES($1,'bankChanged')",[u.id])
   return res.json({ok:true})
  }
  need(b.action==='request'&&['live','test'].includes(b.environment)&&['SAR','AED'].includes(b.currency),400)
  const [row]=await query(`SELECT s.booking_id FROM lesson_splits s JOIN tutor_earnings e USING(booking_id) WHERE s.tutor_id=$1 AND s.environment=$2 AND s.currency=$3 AND e.state='review' LIMIT 1`,[u.id,b.environment,b.currency])
  need(row,409)
  await app.locals.changeEarning(u,row.booking_id,'requested')
  res.json({ok:true})
 })

 // ---- Admin
 app.get('/api/finance',async(req,res)=>{
  need(req.user?.role==='admin')
  const env=req.query.mode==='live'?'live':'test'
  const totals=await query(`WITH money AS (
    SELECT currency,'collected' k,amount_minor n FROM package_orders WHERE status IN ('paid','refunded') AND environment=$1
    UNION ALL SELECT 'SAR','collected',amount_halalas FROM course_orders WHERE status IN ('paid','refunded') AND environment=$1
    UNION ALL SELECT currency,'refunded',amount_minor FROM refunds WHERE status='succeeded' AND environment=$1
    UNION ALL SELECT currency,'paid_out',amount_minor FROM payouts WHERE state='paid' AND environment=$1
    UNION ALL SELECT s.currency,'owed',s.tutor_minor FROM lesson_splits s JOIN tutor_earnings e USING(booking_id) WHERE e.state IN ('review','requested') AND s.environment=$1)
   SELECT currency,coalesce(sum(n) FILTER(WHERE k='collected'),0)::float8 collected,coalesce(sum(n) FILTER(WHERE k='refunded'),0)::float8 refunded,
    coalesce(sum(n) FILTER(WHERE k='paid_out'),0)::float8 paid_out,coalesce(sum(n) FILTER(WHERE k='owed'),0)::float8 owed FROM money GROUP BY 1 ORDER BY 1 DESC`,[env])
  const refundRows=await query(`SELECT r.id,r.amount_minor,r.currency,r.reason,r.status,r.method,r.reference,r.failure,r.created_at,r.finished_at,coalesce(r.package_order,r.course_order) order_id,a.email,
    (SELECT id FROM payment_documents WHERE refund_id=r.id) document_id
   FROM refunds r LEFT JOIN package_orders o ON o.id=r.package_order LEFT JOIN course_orders c ON c.id=r.course_order JOIN accounts a ON a.id=coalesce(o.account_id,c.owner_id)
   WHERE r.environment=$1 ORDER BY (r.status<>'succeeded') DESC,r.created_at DESC LIMIT 100`,[env])
  const payoutRows=await query(`SELECT p.*,a.email FROM payouts p JOIN accounts a ON a.id=p.tutor_id WHERE p.environment=$1
   ORDER BY (p.state IN ('requested','failed','processing')) DESC,p.requested_at DESC LIMIT 100`,[env])
  const courses=await query(`SELECT o.id,o.amount_halalas amount_minor,o.status,o.needs_review,o.created_at,c.title,a.email,
    (SELECT id FROM payment_documents WHERE order_id=o.id AND kind='receipt') document_id,EXISTS(SELECT FROM refunds WHERE course_order=o.id) refunding
   FROM course_orders o JOIN course_batches b ON b.id=o.batch_id JOIN courses c ON c.id=b.course_id JOIN accounts a ON a.id=o.owner_id
   WHERE o.environment=$1 AND o.status<>'pending' ORDER BY o.needs_review DESC,o.created_at DESC LIMIT 100`,[env])
  const [event]=await query('SELECT max(received_at) at FROM payment_events')
  const [name,vat]=seller()
  res.json({totals,refunds:refundRows,courses,
   payouts:payoutRows.map(({attempt,decided_by,checked_at,...p})=>({...p,iban:['paid','rejected'].includes(p.state)?masked(p.iban):p.iban,sendable:out.sendable(p)})),
   setup:{payments:api.enabled?api.mode:'off',connection:api.health.connection,checkout:api.health.checkout,currencies:api.currencies,webhook:(process.env.MOYASAR_WEBHOOK_SECRET||'').length>=16,lastEvent:event.at,lastCheck,payouts:out.automatic,seller:name,vat:!!vat}})
 })
 app.post('/api/finance',async(req,res)=>{
  const u=req.user,{action,id}=req.body
  need(u?.role==='admin')
  need(uuid(id),400)
  if(action==='sendPayout')await out.send(id,u.id)
  else if(action==='bankPayout')await out.byBank(id,u.id,req.body.reference)
  else if(action==='rejectPayout')await out.reject(id,u.id,req.body.reason)
  else if(action==='retryRefund'){
   need((await query("UPDATE refunds SET status='queued',failure=NULL WHERE id=$1 AND status='failed' AND method<>'dashboard' RETURNING id",[id])).length,409)
   await back.run(id)
  }else if(action==='bankRefund'){
   const ref=req.body.reference
   need(typeof ref==='string'&&/^[\p{L}\p{N} ._/-]{3,60}$/u.test(ref.trim()),400)
   need((await query("UPDATE refunds SET method='bank',reference=$2 WHERE id=$1 AND (status='failed' OR status='queued' AND environment<>$3) AND method<>'dashboard' RETURNING id",[id,ref.trim(),api.enabled?api.mode:'none'])).length,409)
   await back.finish(id)
  }else{
   need(action==='refundCourse',400)
   const refund=await refundCourse(id,u.id)
   await back.run(refund)
  }
  res.json({ok:true})
 })
 // Returns a course payment in full. Possible until the learner has attended a class.
 async function refundCourse(id,admin){
  const c=await db.connect()
  try{
   await c.query('BEGIN')
   const {rows:[o]}=await c.query("SELECT * FROM course_orders WHERE id=$1 AND status='paid' AND environment IN ('test','live') FOR UPDATE",[id])
   need(o&&o.amount_halalas>0,409)
   need(!(await c.query('SELECT FROM refunds WHERE course_order=$1',[id])).rowCount,409)
   if(!o.needs_review)await c.query('DELETE FROM batch_enrollments WHERE batch_id=$1 AND learner_id=$2 AND owner_id=$3',[o.batch_id,o.learner_id,o.owner_id])
   const {rows:[r]}=await c.query("INSERT INTO refunds(course_order,environment,currency,amount_minor,reason,created_by) VALUES($1,$2,'SAR',$3,$4,$5) RETURNING id",
    [id,o.environment,o.amount_halalas,o.needs_review?'No seat was available':'Course refund',admin])
   await c.query('COMMIT');return r.id
  }catch(e){await c.query('ROLLBACK');if(e.code==='23503')e.status=409;throw e}finally{c.release()}
 }

 // ---- Receipts and refund notes
 app.get('/api/documents',async(req,res)=>{
  need(req.user,401)
  res.json(await query('SELECT id,number,kind,order_id,label,amount_minor,currency,environment,issued_at FROM payment_documents WHERE owner_id=$1 ORDER BY issued_at DESC LIMIT 200',[req.user.id]))
 })
 app.get('/api/documents/:id',async(req,res)=>{
  need(req.user,401);need(uuid(req.params.id),400)
  const [d]=await query(`SELECT d.*,a.email,a.display_name,(SELECT number FROM payment_documents r WHERE d.kind='refund' AND r.order_id=d.order_id AND r.kind='receipt') receipt_number
   FROM payment_documents d JOIN accounts a ON a.id=d.owner_id WHERE d.id=$1 AND (d.owner_id=$2 OR $3)`,[req.params.id,req.user.id,req.user.role==='admin'])
  need(d,404)
  res.json({...d,qr:d.vat_number?taxCode(d):null})
 })
}

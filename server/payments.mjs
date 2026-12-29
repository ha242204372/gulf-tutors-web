import {timingSafeEqual,createHash} from 'node:crypto'
import {moyasar,settledPayment,returnedMinor,seller} from './moyasar.mjs'
const requireValue=(ok,status=403)=>{if(!ok)throw Object.assign(Error(),{status})}
const hosted=/^https:\/\/([\w-]+\.)*moyasar\.com\//i
const same=(a,b)=>timingSafeEqual(...[a,b].map(v=>createHash('sha256').update(String(v)).digest()))
export function gateway(app,db,transport=fetch){
 const api=moyasar(transport)
 const {enabled,mode,currencies,origin,invoice}=api
 if(app.locals){app.locals.paymentMode=mode;app.locals.courseGateway=api;app.locals.verifyPackage=verify}
 async function verify(row){
  requireValue(enabled&&row?.invoice_id&&mode===row.environment)
  if(['paid','refunded'].includes(row.status))return row.status
  const v=await invoice(row.invoice_id)
  requireValue(v.id===row.invoice_id&&v.currency===row.currency&&Number(v.amount)===row.amount_minor&&(!v.metadata?.order||v.metadata.order===row.id),409)
  // An order that was cancelled or expired here can still have been paid a moment earlier, so "paid" always wins.
  if(v.status==='paid'||['refunded','voided'].includes(v.status)&&settledPayment(v))await db.query('SELECT mark_package_paid($1,$2,$3,$4,$5)',[row.id,settledPayment(v)?.id||null,...seller()])
  else if(['expired','canceled'].includes(v.status))await db.query("UPDATE package_orders SET status=$1 WHERE id=$2 AND status='open'",[v.status,row.id])
  return (await db.query('SELECT status FROM package_orders WHERE id=$1',[row.id])).rows[0].status
 }
 app.post('/api/checkout',async(req,res)=>{
  requireValue(req.user?.role==='parent');requireValue(enabled,503)
  const {id,currency,offerId}=req.body
  requireValue(Boolean(id)!==Boolean(offerId),400)
  requireValue(currencies.includes(currency),400)
  const {rows:[row]}=offerId?await db.query(`INSERT INTO package_orders(account_id,offer_id,amount_minor,currency,environment,lesson_count,agreed_label)
    SELECT owner_id,id,amount*100,currency,$4,sessions,full_name||' · '||subject||' · '||curriculum||' · '||grade
    FROM matched_plans WHERE owner_id=$1 AND currency=$2 AND id=$3 AND ready
    ON CONFLICT DO NOTHING RETURNING *`,[req.user.id,currency,offerId,mode]):await db.query(`INSERT INTO package_orders(account_id,package_id,amount_minor,currency,environment,lesson_count)
    SELECT $1,id,((CASE WHEN $2='SAR' THEN price_sar ELSE price_aed END)*100)::int,$2,$4,sessions_per_month FROM packages WHERE id=$3 AND sessions_per_month IS NOT NULL
    ON CONFLICT DO NOTHING RETURNING *`,[req.user.id,currency,id,mode])
  requireValue(row,409)
  try{
   const url=origin+'/#dashboard/orders'
   const v=await invoice(null,{amount:row.amount_minor,currency,description:'Vizprolms learning package '+row.id,metadata:{order:row.id},success_url:url,back_url:url,callback_url:origin+'/api/moyasar/callback/'+row.id,
    expired_at:new Date(Date.now()+86400000).toISOString()})
   requireValue(v.id&&hosted.test(v.url),502)
   await db.query("UPDATE package_orders SET invoice_id=$1,checkout_url=$2,status='open' WHERE id=$3",[v.id,v.url,row.id])
   res.json({url:v.url})
  }catch(e){
   if(e.definite)await db.query("UPDATE package_orders SET status='failed' WHERE id=$1 AND status='creating'",[row.id])
   throw e
  }
 })
 app.post('/api/verify',async(req,res)=>{
  requireValue(req.user)
  const {rows:[row]}=await db.query('SELECT * FROM package_orders WHERE id=$1 AND (account_id=$2 OR $3)',[req.body.id,req.user.id,req.user.role==='admin'])
  res.json({status:await verify(row)})
 })
 // The parent gives up an unpaid order, for example to pay in another currency.
 app.post('/api/checkout/cancel',async(req,res)=>{
  requireValue(req.user?.role==='parent')
  const {rows:[row]}=await db.query("SELECT * FROM package_orders WHERE id=$1 AND account_id=$2 AND status='open'",[req.body.id,req.user.id])
  requireValue(row,409)
  requireValue(enabled&&mode===row.environment,503)
  // If it was paid meanwhile Moyasar refuses, and verify() below records the payment instead.
  await api.cancelInvoice(row.invoice_id).catch(e=>{if(!e.definite)throw e})
  res.json({status:await verify(row)})
 })
 app.post('/api/moyasar/callback/:id',async(req,res)=>{
  const {rows:[row]}=await db.query("SELECT * FROM package_orders WHERE id=$1",[req.params.id])
  await verify(row)
  res.sendStatus(200)
 })

 // ---- Webhook. The body only says which invoice to look at; amounts and status are read from Moyasar.
 app.post('/api/moyasar/webhook',async(req,res)=>{
  const expected=process.env.MOYASAR_WEBHOOK_SECRET
  requireValue(expected?.length>=16,503)
  const {id,type,secret_token,live,data}=req.body||{}
  requireValue(typeof secret_token==='string'&&same(secret_token,expected))
  requireValue(typeof id==='string'&&id.length<=100&&typeof type==='string'&&type.length<=60,400)
  if(type==='webhook_verification')console.log('Moyasar webhook verification code: '+String(data?.verification_code).replace(/\D/g,'').slice(0,10))
  const ref=v=>typeof v==='string'&&v.length<=100?v:null
  const relevant=enabled&&live===(mode==='live')&&/^payment_/.test(type)&&ref(data?.invoice_id)
  await db.query('INSERT INTO payment_events(id,type,invoice_id,payment_id,handled_at) VALUES($1,$2,$3,$4,CASE WHEN $5 THEN NULL ELSE now() END) ON CONFLICT DO NOTHING',
   [id,type,ref(data?.invoice_id),ref(data?.id),!!relevant])
  res.sendStatus(200)
  // Answered first, because Moyasar expects a quick reply. A failure here is retried by the regular check.
  if(relevant)handleEvent(id).catch(e=>console.error('Payment event is waiting for a retry:',e.gateway||e.code||e.status||e.name))
 })
 async function handleEvent(id){
  const {rows:[event]}=await db.query('SELECT * FROM payment_events WHERE id=$1 AND handled_at IS NULL',[id])
  if(!event)return
  await syncInvoice(event.invoice_id)
  await db.query('UPDATE payment_events SET handled_at=now() WHERE id=$1',[id])
 }
 async function syncInvoice(ref){
  const {rows:[order]}=await db.query('SELECT * FROM package_orders WHERE invoice_id=$1',[ref])
  if(order){if(order.environment===mode){await verify(order);await syncReturned('package_order',order.id,order.invoice_id)}return}
  const {rows:[course]}=await db.query('SELECT * FROM course_orders WHERE provider_ref=$1',[ref])
  if(course){if(course.environment===mode){if(course.status==='pending')await app.locals.verifyCourse(course);await syncReturned('course_order',course.id,ref)}return}
  const {rows:[promo]}=await db.query('SELECT * FROM offer_promotions WHERE invoice_id=$1',[ref])
  if(promo?.environment===mode)await app.locals.verifyPromotion(promo)
 }
 // Records money that was returned from the Moyasar dashboard, outside this system.
 async function syncReturned(column,id,ref){
  const p=settledPayment(await invoice(ref))
  if(!p)return
  const table=column==='package_order'?'package_orders':'course_orders'
  const {rows:[r]}=await db.query(`WITH o AS (SELECT * FROM ${table} WHERE id=$1 AND status IN ('paid','refunded') FOR UPDATE)
   INSERT INTO refunds(${column},environment,currency,amount_minor,reason,method,status,payment_id,invoice_id)
   SELECT o.id,o.environment,$5,$2-known.total,'Returned in the Moyasar dashboard','dashboard','failed',$3,$4 FROM o,
    LATERAL(SELECT coalesce(sum(amount_minor) FILTER(WHERE status='succeeded' AND method<>'bank'),0)::int total,count(*) FILTER(WHERE status='processing') busy FROM refunds WHERE ${column}=o.id) known
   WHERE known.busy=0 AND $2>known.total RETURNING id`,[id,returnedMinor(p),p.id,ref,p.currency||'SAR'])
  if(!r)return
  // The same amount waiting or failed here means that this is that refund, completed in the dashboard.
  const {rows:[ours]}=await db.query(`UPDATE refunds SET status='failed',method='dashboard' WHERE id=(SELECT f.id FROM refunds f JOIN refunds n ON n.id=$1
   WHERE f.${column}=n.${column} AND f.id<>n.id AND f.amount_minor=n.amount_minor AND f.status IN ('failed','queued') ORDER BY f.created_at LIMIT 1) RETURNING id`,[r.id])
  if(ours){
   await db.query('DELETE FROM refunds WHERE id=$1',[r.id])
   r.id=ours.id
  }
  await db.query('SELECT finish_refund($1,$2,$3,$4)',[r.id,...seller()])
  await db.query("INSERT INTO alerts(owner_id,kind,ref) SELECT id,'dashboardRefund',$1 FROM accounts WHERE role='admin' ON CONFLICT DO NOTHING",[r.id])
 }

 // ---- Regular check, for payments whose callback and webhook were both missed (PC off, network down).
 async function reconcile(){
  await db.query("UPDATE package_orders SET status='failed' WHERE status='creating' AND invoice_id IS NULL AND created_at<now()-interval '30 minutes'")
  await db.query("UPDATE course_orders SET status='failed' WHERE status='pending' AND provider_ref IS NULL AND created_at<now()-interval '30 minutes'")
  await db.query("UPDATE offer_promotions SET status='failed' WHERE status='creating' AND invoice_id IS NULL AND created_at<now()-interval '30 minutes'")
  if(!enabled)return
  const due=async(table,status)=>(await db.query(`UPDATE ${table} SET checked_at=now() WHERE id IN (SELECT id FROM ${table} WHERE status=$1 AND environment=$2
   AND created_at<now()-interval '1 minute' AND (checked_at IS NULL OR checked_at<now()-CASE WHEN created_at>now()-interval '2 hours' THEN interval '3 minutes' ELSE interval '1 hour' END)
   ORDER BY checked_at NULLS FIRST LIMIT 20) RETURNING *`,[status,mode])).rows
  const quietly=async(name,work)=>{try{await work()}catch(e){console.error(`Payment check failed (${name}):`,e.gateway||e.code||e.status||e.name)}}
  for(const o of await due('package_orders','open'))await quietly('package',()=>verify(o))
  for(const o of await due('course_orders','pending'))if(o.provider_ref)await quietly('course',()=>app.locals.verifyCourse(o))
  for(const o of await due('offer_promotions','open'))await quietly('promotion',()=>app.locals.verifyPromotion(o))
  for(const e of (await db.query("SELECT id FROM payment_events WHERE handled_at IS NULL AND received_at BETWEEN now()-interval '3 days' AND now()-interval '1 minute' ORDER BY received_at LIMIT 20")).rows)await quietly('event',()=>handleEvent(e.id))
 }
 return {enabled,mode,currencies,reconcile,api}
}

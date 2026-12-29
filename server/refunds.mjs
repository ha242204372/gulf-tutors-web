import {settledPayment,returnedMinor,seller} from './moyasar.mjs'
// Sends queued refunds to Moyasar. A refund has no idempotency key there, so the amount already returned is
// saved before the request. After a timeout the payment is read back, and the request is never repeated blindly.
export function refunds(db,api){
 const query=async(sql,args)=>(await db.query(sql,args)).rows
 const finish=id=>query('SELECT finish_refund($1,$2,$3,$4)',[id,...seller()])
 async function fail(id,reason){
  const changed=await query("UPDATE refunds SET status='failed',failure=$2,finished_at=now() WHERE id=$1 AND status='processing' RETURNING id",[id,reason])
  if(changed.length)await query("INSERT INTO alerts(owner_id,kind,ref) SELECT id,'refundFailed',$1||clock_timestamp()::text FROM accounts WHERE role='admin'",[id])
 }
 async function run(id){
  let r
  try{
   [r]=await query(`UPDATE refunds SET status='processing',started_at=now(),refunded_before=NULL,failure=NULL,method='moyasar',
     invoice_id=coalesce((SELECT invoice_id FROM package_orders WHERE id=package_order),(SELECT provider_ref FROM course_orders WHERE id=course_order))
    WHERE id=$1 AND status='queued' AND environment=$2 RETURNING *`,[id,api.mode])
  }catch(e){if(e.code==='23505')return;throw e} // Another refund of this payment is in flight; the next check takes this one.
  if(!r)return
  let payment
  try{
   if(!r.invoice_id)return await fail(id,'This order has no Moyasar invoice')
   payment=settledPayment(await api.invoice(r.invoice_id))
   if(!payment)return await fail(id,'Moyasar shows no completed payment for this order')
   // Money that went back without being recorded here is this refund: an earlier try that was never confirmed.
   const [known]=await query("SELECT coalesce(sum(amount_minor),0)::int n FROM refunds WHERE invoice_id=$1 AND status='succeeded' AND method<>'bank'",[r.invoice_id])
   if(returnedMinor(payment)-known.n>=r.amount_minor){await query('UPDATE refunds SET payment_id=$2 WHERE id=$1',[id,payment.id]);return await finish(id)}
   if(Number(payment.amount)-returnedMinor(payment)<r.amount_minor)return await fail(id,'Moyasar shows less money left on this payment than the refund amount')
   await query('UPDATE refunds SET payment_id=$2,refunded_before=$3 WHERE id=$1',[id,payment.id,returnedMinor(payment)])
  }catch(e){
   // Nothing was sent yet, so it is safe to queue it again.
   if(e.definite)return fail(id,e.reason)
   await query("UPDATE refunds SET status='queued' WHERE id=$1 AND status='processing'",[id]);throw e
  }
  let answer
  try{answer=await api.refund(payment.id,r.amount_minor)}
  catch(e){
   if(e.definite)return fail(id,e.reason)
   return // Result unknown: settleUnknown() reads it back.
  }
  if(returnedMinor(answer)>=returnedMinor(payment)+r.amount_minor)await finish(id)
 }
 async function settleUnknown(){
  for(const r of await query("SELECT *,started_at<now()-interval '15 minutes' AS old FROM refunds WHERE status='processing' AND environment=$1 AND started_at<now()-interval '1 minute' LIMIT 20",[api.mode])){
   try{
    if(!r.payment_id||r.refunded_before===null){await query("UPDATE refunds SET status='queued' WHERE id=$1 AND status='processing'",[r.id]);continue}
    if(returnedMinor(await api.payment(r.payment_id))>=r.refunded_before+r.amount_minor)await finish(r.id)
    else if(r.old)await fail(r.id,'Moyasar did not confirm this refund. Check the Moyasar dashboard before trying again.')
   }catch(e){console.error('Refund check failed:',e.gateway||e.code||e.name)}
  }
 }
 async function tick(){
  if(!api.enabled)return
  await settleUnknown()
  for(const r of await query("SELECT id FROM refunds WHERE status='queued' AND environment=$1 ORDER BY created_at LIMIT 20",[api.mode]))
   try{await run(r.id)}catch(e){console.error('Refund is waiting for a retry:',e.gateway||e.code||e.name)}
 }
 return {run,tick,finish}
}

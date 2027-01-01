import {NAME} from './name.mjs'
import {randomUUID} from 'node:crypto'
const check=(v,status=409)=>{if(!v)throw Object.assign(Error(),{status})}
const uuid=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
export const MINIMUM_PAYOUT=20000
export function validIban(v){
 if(typeof v!=='string'||!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(v)||(v.startsWith('SA')&&v.length!==24))return false
 let rest=0
 for(const c of v.slice(4)+v.slice(0,4))for(const d of String(parseInt(c,36)))rest=(rest*10+Number(d))%97
 return rest===1
}
// Collects every released lesson of one tutor into a payout request. Runs inside the caller's transaction.
export async function requestPayout(sql,tutor,environment,currency){
 const {rows}=await sql(`SELECT s.booking_id,s.tutor_minor FROM lesson_splits s JOIN tutor_earnings e USING(booking_id)
  WHERE s.tutor_id=$1 AND s.environment=$2 AND s.currency=$3 AND e.state='review' AND e.payout_id IS NULL
  ORDER BY s.booking_id FOR UPDATE OF e`,[tutor,environment,currency])
 const total=rows.reduce((n,x)=>n+x.tutor_minor,0)
 check(total>=MINIMUM_PAYOUT)
 const {rows:[bank]}=await sql('SELECT * FROM payout_accounts WHERE tutor_id=$1',[tutor])
 check(bank,428)
 const {rows:[p]}=await sql(`INSERT INTO payouts(tutor_id,environment,currency,amount_minor,lessons,name,iban,city,mobile)
  VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,[tutor,environment,currency,total,rows.length,bank.name,bank.iban,bank.city,bank.mobile])
 await sql(`WITH changed AS (UPDATE tutor_earnings SET state='requested',payout_id=$3 WHERE booking_id=ANY($1::uuid[]) RETURNING booking_id)
  INSERT INTO earning_events(booking_id,actor_id,decision) SELECT booking_id,$2,'requested' FROM changed`,[rows.map(r=>r.booking_id),tutor,p.id])
 await sql("INSERT INTO alerts(owner_id,kind,ref) SELECT id,'payoutRequest',$1 FROM accounts WHERE role='admin'",[p.id])
 return p.id
}
export function payouts(db,api){
 const source=process.env.MOYASAR_PAYOUT_ACCOUNT_ID||''
 const automatic=api.enabled&&uuid.test(source)
 const query=async(sql,args)=>(await db.query(sql,args)).rows
 // Moyasar pays in SAR to Saudi accounts. Anything else is transferred by hand and recorded here.
 const sendable=p=>automatic&&p.environment===api.mode&&p.currency==='SAR'&&!!p.iban?.startsWith('SA')
 async function paid(id,from,actor,reference){
  return query(`WITH p AS (UPDATE payouts SET state='paid',paid_at=now(),failure=NULL,decided_by=coalesce($3,decided_by),
    method=CASE WHEN $4::text IS NULL THEN method ELSE 'bank' END,reference=coalesce($4,reference) WHERE id=$1 AND state=ANY($2) RETURNING *),
   e AS (UPDATE tutor_earnings SET state='paid' WHERE payout_id IN (SELECT id FROM p) RETURNING booking_id),
   log AS (INSERT INTO earning_events(booking_id,actor_id,decision) SELECT e.booking_id,coalesce(p.decided_by,p.tutor_id),'paid' FROM e,p)
   INSERT INTO alerts(owner_id,kind,ref) SELECT tutor_id,'payoutPaid',id::text||paid_at::text FROM p RETURNING id`,[id,from,actor||null,reference||null])
 }
 async function failed(id,reason){
  await query(`WITH p AS (UPDATE payouts SET state='failed',failure=$2,paid_at=NULL WHERE id=$1 AND state IN ('processing','paid') RETURNING id),
   e AS (UPDATE tutor_earnings SET state='requested' WHERE payout_id IN (SELECT id FROM p) RETURNING booking_id)
   INSERT INTO alerts(owner_id,kind,ref) SELECT a.id,'payoutFailed',p.id::text||clock_timestamp()::text FROM p,accounts a WHERE a.role='admin'`,[id,reason])
 }
 async function record(p,v){
  if(v.status==='paid')return paid(p.id,['processing'])
  if(['failed','canceled','returned'].includes(v.status))return failed(p.id,String(v.failure_reason||v.message||'Moyasar: '+v.status).slice(0,200))
 }
 const body=p=>({source_id:source,given_id:p.attempt,amount:p.amount_minor,purpose:'expenses_services',comment:NAME.en+' tutor payout',
  destination:{type:'bank',iban:p.iban,name:p.name,mobile:p.mobile,country:'SA',city:p.city},metadata:{payout:p.id}})
 async function send(id,actor){
  const [row]=await query('SELECT * FROM payouts WHERE id=$1',[id])
  check(row&&sendable(row))
  const [p]=await query("UPDATE payouts SET state='processing',method='moyasar',attempt=$2,decided_by=$3,started_at=now(),checked_at=now(),failure=NULL WHERE id=$1 AND state IN ('requested','failed') RETURNING *",[id,randomUUID(),actor])
  check(p)
  try{await record(p,await api.sendPayout(body(p)))}
  catch(e){if(e.definite)await failed(id,e.reason);else console.error('Payout result unknown, it will be checked again:',e.gateway||e.name)}
 }
 async function tick(){
  if(!automatic)return
  // Banks can also return a transfer days after it was paid, so recent ones are looked at again.
  for(const p of await query(`UPDATE payouts SET checked_at=now() WHERE id IN (SELECT id FROM payouts WHERE method='moyasar' AND environment=$1 AND attempt IS NOT NULL AND
   (state='processing' AND checked_at<now()-interval '2 minutes' OR state='paid' AND paid_at>now()-interval '7 days' AND checked_at<now()-interval '3 hours')
   ORDER BY checked_at LIMIT 20) RETURNING *`,[api.mode]))try{
    let v
    try{v=await api.payout(p.attempt)}
    // Moyasar never received it. The same given_id cannot create a second payout.
    catch(e){if(e.gateway===404&&p.state==='processing')v=await api.sendPayout(body(p));else throw e}
    await record(p,v)
   }catch(e){if(e.definite&&p.state==='processing'&&[400,422].includes(e.gateway))await failed(p.id,e.reason);else console.error('Payout check failed:',e.gateway||e.code||e.name)}
 }
 async function byBank(id,actor,reference){
  check(typeof reference==='string'&&/^[\p{L}\p{N} ._/-]{3,60}$/u.test(reference.trim()),400)
  check((await paid(id,['requested','failed'],actor,reference.trim())).length)
 }
 async function reject(id,actor,reason){
  check(typeof reason==='string'&&reason.trim().length>=5&&reason.length<=200,400)
  check((await query(`WITH p AS (UPDATE payouts SET state='rejected',failure=$2,decided_by=$3 WHERE id=$1 AND state IN ('requested','failed') RETURNING *),
   e AS (UPDATE tutor_earnings SET state='review',payout_id=NULL WHERE payout_id IN (SELECT id FROM p) RETURNING booking_id),
   log AS (INSERT INTO earning_events(booking_id,actor_id,decision) SELECT booking_id,$3,'rejected' FROM e)
   INSERT INTO alerts(owner_id,kind,ref) SELECT tutor_id,'payoutRejected',id::text FROM p RETURNING id`,[id,reason.trim(),actor])).length)
 }
 return {automatic,sendable,send,tick,byBank,reject}
}

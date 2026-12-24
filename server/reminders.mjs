export async function reminders(db,send){
 await db.query(`INSERT INTO wa_queue(booking_id,owner_id,starts_at)
 SELECT b.id,b.account_id,b.intro_time FROM assessment_bookings b
 JOIN wa_preferences p ON p.owner_id=b.account_id JOIN accounts a ON a.id=b.account_id
 WHERE a.verified_at IS NOT NULL AND b.status='scheduled' AND b.intro_time>now()
 AND b.intro_time<=now()+interval '30 minutes' ON CONFLICT DO NOTHING`)
 if(!send)return
 const {rows}=await db.query(`WITH eligible AS (
 SELECT q.booking_id,q.owner_id,q.starts_at,p.phone FROM wa_queue q
 JOIN wa_preferences p ON p.owner_id=q.owner_id
 JOIN assessment_bookings b ON b.id=q.booking_id AND b.intro_time=q.starts_at
 WHERE b.status='scheduled' AND q.state='queued' AND q.starts_at>now() ORDER BY q.starts_at LIMIT 20 FOR UPDATE OF q SKIP LOCKED)
 UPDATE wa_queue q SET state='sending' FROM eligible e WHERE q.booking_id=e.booking_id AND q.starts_at=e.starts_at
 RETURNING q.booking_id,q.starts_at,e.phone`)
 for(const item of rows){
  let state='failed'
  try{await send(item.phone);state='sent'}catch{console.warn('Reminder delivery requires review')}
  await db.query('UPDATE wa_queue SET state=$3 WHERE booking_id=$1 AND starts_at=$2',[item.booking_id,item.starts_at,state])
 }
}
export function startReminders(db){
 const e=process.env
 if(e.VIZPROLMS_DEMO_EARLY==='1'||e.WA_ENABLED!=='true'||!e.WA_TOKEN||!e.WA_PHONE_ID||!e.WA_TEMPLATE||!e.WA_GRAPH_VERSION)return
 const send=async (phone,template=e.WA_TEMPLATE)=>{
  const r=await fetch('https://graph.facebook.com/'+e.WA_GRAPH_VERSION+'/'+e.WA_PHONE_ID+'/messages',{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),headers:{Authorization:'Bearer '+e.WA_TOKEN,'Content-Type':'application/json'},
   body:JSON.stringify({messaging_product:'whatsapp',to:phone.slice(1),type:'template',template:{name:template,language:{code:e.WA_LANGUAGE||'en'}}})})
  if(!r.ok||!(await r.json()).messages?.length)throw Error()
 }
 if(e.WA_REPORT_TEMPLATE)setInterval(()=>sendReports(db,phone=>send(phone,e.WA_REPORT_TEMPLATE)).catch(()=>console.warn('Report queue unavailable')),60000).unref()
 setInterval(()=>reminders(db,send).catch(()=>console.warn('Reminder queue unavailable')),60000).unref()
}
export async function sendReports(db,send){
 const {rows}=await db.query(`WITH pick AS (
 SELECT z.booking_id,p.phone FROM report_outbox z JOIN wa_preferences p ON p.owner_id=z.owner_id AND p.reports AND p.opted_at<=z.created_at
 WHERE z.state='queued' ORDER BY z.created_at LIMIT 20 FOR UPDATE OF z SKIP LOCKED)
 UPDATE report_outbox z SET state='sending' FROM pick WHERE z.booking_id=pick.booking_id RETURNING z.booking_id,pick.phone`)
 for(const item of rows){
  let state='failed'
  try{await send(item.phone);state='sent'}catch{console.warn('Review report delivery')}
  await db.query('UPDATE report_outbox SET state=$2 WHERE booking_id=$1',[item.booking_id,state])
 }
}

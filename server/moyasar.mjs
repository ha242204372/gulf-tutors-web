import {NAME} from './name.mjs'
// Moyasar API client and payment settings. The secret key is read here and never leaves the server.
const hosted=/^https:\/\/([\w-]+\.)*moyasar\.com\//i
// The connection never opened, so the request cannot have reached Moyasar.
const unsent=['ENOTFOUND','EAI_AGAIN','ECONNREFUSED','ENETUNREACH','EHOSTUNREACH','UND_ERR_CONNECT_TIMEOUT']
const text=v=>String(v??'').replace(/[\p{Cc}<>]/gu,' ').slice(0,200)
function baseUrl(){
 // A local stand-in for tests only. Production always talks to Moyasar.
 const local=process.env.MOYASAR_API_URL
 if(local&&process.env.NODE_ENV!=='production'&&/^http:\/\/127\.0\.0\.1:\d+\/v1$/.test(local))return local
 return 'https://api.moyasar.com/v1'
}
export function moyasar(transport=fetch){
 const secret=process.env.MOYASAR_SECRET_KEY?.trim()
 const origin=process.env.PUBLIC_ORIGIN
 const mode=secret?.startsWith('sk_live_')?'live':'test'
 const enabled=Boolean(/^https:\/\/[a-z0-9.-]+$/i.test(origin||'')&&(secret?.startsWith('sk_test_')||(mode==='live'&&process.env.ENABLE_LIVE_PAYMENTS==='true')))
 const currencies=(process.env.MOYASAR_CURRENCIES||'SAR').split(',').map(x=>x.trim()).filter(x=>['SAR','AED'].includes(x))
 const base=baseUrl()
 // What an admin sees under Finance: the last key check and the last checkout that could not start.
 const health={connection:null,checkout:null}
 // `definite` means Moyasar refused the request, so nothing happened there. Any other failure
 // (timeout, 5xx) leaves the result unknown and must be read back before trying again.
 function failure(reason,extra){
  return Object.assign(Error(reason),{status:424,payment:true,reason,...extra})
 }
 async function call(method,path,body){
  try{return await send(method,path,body)}
  catch(e){console.error(`Moyasar ${method} ${path.split(/[/?]/)[1]} failed:`,e.reason);throw e}
 }
 async function send(method,path,body){
  if(!enabled)throw failure('Payments are not enabled',{status:503,definite:true})
  const r=await transport(base+path,{method,headers:{Authorization:'Basic '+Buffer.from(secret+':').toString('base64'),'Content-Type':'application/json'},
   body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(12000),redirect:'error'}).catch(e=>{
   const code=e.cause?.code||e.code||e.name
   throw failure('No answer from api.moyasar.com ('+text(code)+')',{definite:unsent.includes(code)})
  })
  if(!r.ok){
   const detail=await Promise.resolve().then(()=>r.json()).catch(()=>null)
   const fields=detail?.errors&&typeof detail.errors==='object'?Object.entries(detail.errors).map(([k,v])=>k+': '+[v].flat().join(', ')).join('; '):''
   throw failure(text([detail?.message||'Moyasar answered '+r.status,fields].filter(Boolean).join(' ')),{gateway:r.status,definite:[400,401,403,404,405,422,429].includes(r.status)})
  }
  return r.json().catch(()=>{throw failure('Moyasar sent an answer that could not be read')})
 }
 const now=()=>new Date().toISOString()
 async function createInvoice(body){
  try{
   const v=await call('POST','/invoices',body)
   if(!v.id||!hosted.test(v.url))throw failure('Moyasar returned an unexpected checkout address: '+text(v.url).slice(0,80))
   health.checkout=null
   return v
  }catch(e){health.checkout={at:now(),reason:e.reason,gateway:e.gateway};throw e}
 }
 // Reads one page of invoices, which charges nothing, to prove that the key and the network work.
 async function check(){
  if(!enabled)return
  try{await send('GET','/invoices?page=1');health.connection={ok:true,at:now()}}
  catch(e){
   if(health.connection?.reason!==e.reason)console.error('Moyasar connection check failed:',e.reason)
   health.connection={ok:false,at:now(),reason:e.reason,gateway:e.gateway}
  }
 }
 const id=encodeURIComponent
 return {enabled,mode,currencies,origin,health,check,
  invoice:(ref,body)=>body?createInvoice(body):call('GET','/invoices/'+id(ref)),
  cancelInvoice:ref=>call('PUT','/invoices/'+id(ref)+'/cancel'),
  payment:ref=>call('GET','/payments/'+id(ref)),
  refund:(ref,amount)=>call('POST','/payments/'+id(ref)+'/refund',{amount}),
  sendPayout:body=>call('POST','/payouts',body),
  payout:ref=>call('GET','/payouts/'+id(ref))}
}
// The payment of an invoice that took the money, if there is one.
export const settledPayment=v=>(v.payments||[]).find(p=>['paid','captured','refunded','voided'].includes(p.status))
// How much of that payment has gone back to the customer.
export const returnedMinor=p=>p.status==='voided'?Number(p.amount):Number(p.refunded)||0
// Printed on receipts. Without a valid Saudi VAT number a receipt shows no tax.
export function seller(){
 const vat=(process.env.VAT_NUMBER||'').trim(),rate=Number(process.env.VAT_RATE||15)
 return [text(process.env.SELLER_NAME).trim()||NAME.en,/^3\d{13}3$/.test(vat)?vat:null,rate>0&&rate<100?rate:15]
}

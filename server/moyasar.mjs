// Moyasar API client and payment settings. The secret key is read here and never leaves the server.
const text=v=>String(v??'').replace(/[\p{Cc}<>]/gu,' ').slice(0,200)
function baseUrl(){
 // A local stand-in for tests only. Production always talks to Moyasar.
 const local=process.env.MOYASAR_API_URL
 if(local&&process.env.NODE_ENV!=='production'&&/^http:\/\/127\.0\.0\.1:\d+\/v1$/.test(local))return local
 return 'https://api.moyasar.com/v1'
}
export function moyasar(transport=fetch){
 const secret=process.env.MOYASAR_SECRET_KEY
 const origin=process.env.PUBLIC_ORIGIN
 const mode=secret?.startsWith('sk_live_')?'live':'test'
 const enabled=Boolean(/^https:\/\/[a-z0-9.-]+$/i.test(origin||'')&&(secret?.startsWith('sk_test_')||(mode==='live'&&process.env.ENABLE_LIVE_PAYMENTS==='true')))
 const currencies=(process.env.MOYASAR_CURRENCIES||'SAR').split(',').map(x=>x.trim()).filter(x=>['SAR','AED'].includes(x))
 const base=baseUrl()
 // `definite` means Moyasar refused the request, so nothing happened there. Any other failure
 // (timeout, 5xx) leaves the result unknown and must be read back before trying again.
 async function call(method,path,body){
  if(!enabled)throw Object.assign(Error('Payments are not enabled'),{status:503,definite:true,reason:'Payments are not enabled'})
  const r=await transport(base+path,{method,headers:{Authorization:'Basic '+Buffer.from(secret+':').toString('base64'),'Content-Type':'application/json'},
   body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(12000),redirect:'error'})
  if(!r.ok){
   const detail=await Promise.resolve().then(()=>r.json()).catch(()=>null)
   throw Object.assign(Error('Moyasar answered '+r.status),{status:502,gateway:r.status,definite:[400,401,403,404,405,422,429].includes(r.status),
    reason:text(detail?.message||'Moyasar answered '+r.status)})
  }
  return r.json()
 }
 const id=encodeURIComponent
 return {enabled,mode,currencies,origin,
  invoice:(ref,body)=>body?call('POST','/invoices',body):call('GET','/invoices/'+id(ref)),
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
 return [text(process.env.SELLER_NAME).trim()||'Vizprolms',/^3\d{13}3$/.test(vat)?vat:null,rate>0&&rate<100?rate:15]
}

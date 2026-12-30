// Asks Moyasar the same question the checkout asks, and prints the answer. Never prints the key.
// Run on the server: docker compose exec api node scripts/moyasar-check.mjs
import 'dotenv/config'
import {moyasar} from '../server/moyasar.mjs'
const key=process.env.MOYASAR_SECRET_KEY||'',api=moyasar()
console.error=()=>{}
const failed=e=>`FAILED${e.gateway?' (HTTP '+e.gateway+')':''}: ${e.reason||e.name}`
console.log('Key type:',/^(sk|pk)_(test|live)_/.exec(key)?.[0]||'not a Moyasar key','| length:',key.trim().length)
console.log('Site address:',api.origin||'PUBLIC_ORIGIN is empty','| checkout:',api.enabled?api.mode:'off')
if(api.enabled){
 await api.check()
 console.log('Key check:',api.health.connection.ok?'OK':failed(api.health.connection))
 // A test invoice of SAR 1, cancelled at once. Skipped with a live key.
 if(api.mode==='test'){
  const url=api.origin+'/#dashboard/orders'
  try{
   const v=await api.invoice(null,{amount:100,currency:api.currencies[0],description:'TutorsHubs connection check',metadata:{order:'check'},success_url:url,back_url:url,
    callback_url:api.origin+'/api/moyasar/callback/check',expired_at:new Date(Date.now()+3600000).toISOString()})
   console.log('Checkout page: OK',new URL(v.url).hostname)
   await api.cancelInvoice(v.id).catch(e=>console.log('Cancel test invoice:',failed(e)))
  }catch(e){console.log('Checkout page:',failed(e))}
 }
}

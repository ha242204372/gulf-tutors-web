// A local stand-in for the Moyasar API, for tests. `next` makes the coming request fail in a chosen way:
// "lost" does the work but breaks the connection, "down" does nothing and answers 503, "refuse" answers 400, "invalid" names a wrong field.
// `badKey` answers 401 to everything.
import {createServer} from 'node:http'
import {randomUUID} from 'node:crypto'
export async function fakeMoyasar(port=0){
 const invoices=new Map(),payments=new Map(),payouts=new Map(),state={next:null,calls:[],payoutStatus:'paid'}
 const server=createServer(async(req,res)=>{
  let raw='';for await(const part of req)raw+=part
  const body=raw?JSON.parse(raw):{},[,,kind,id,action]=req.url.replace('?','/?').split('/')
  state.calls.push(req.method+' '+kind+(action?'/'+action:''))
  const send=(code,value)=>{res.writeHead(code,{'content-type':'application/json'}).end(JSON.stringify(value))}
  const mutates=req.method!=='GET',fail=mutates?state.next:null
  if(mutates)state.next=null
  if(state.badKey)return send(401,{type:'authentication_error',message:'Invalid authorization credentials',errors:null})
  if(fail==='invalid')return send(400,{type:'validation_error',message:'Data validation failed',errors:{amount:['must be an integer']}})
  if(fail==='down')return send(503,{message:'Unavailable'})
  if(fail==='refuse')return send(400,{type:'invalid_request_error',message:'Insufficient balance'})
  const done=(code,value)=>fail==='lost'?res.destroy():send(code,value)
  const show=v=>({...v,payments:v.payments.map(p=>payments.get(p))})
  if(kind==='invoices'){
   if(req.method==='POST'){
    const v={id:randomUUID(),status:'initiated',payments:[],...body}
    v.url='https://checkout.moyasar.com/invoices/'+v.id;invoices.set(v.id,v);return done(201,show(v))
   }
   if(!id||id.startsWith('?'))return send(200,{invoices:[...invoices.values()].map(show),meta:{current_page:1}})
   const v=invoices.get(id)
   if(!v)return send(404,{message:'Not found'})
   if(action==='cancel'){if(v.status!=='initiated')return send(400,{message:'Invoice cannot be canceled'});v.status='canceled'}
   return done(200,show(v))
  }
  if(kind==='payments'){
   const p=payments.get(id)
   if(!p)return send(404,{message:'Not found'})
   if(action==='refund'){
    if(p.refunded+body.amount>p.amount)return send(400,{message:'Amount is too large'})
    p.refunded+=body.amount;p.status='refunded'
   }
   return done(200,p)
  }
  if(kind==='payouts'){
   if(req.method==='GET')return payouts.has(id)?send(200,payouts.get(id)):send(404,{message:'Not found'})
   if(!payouts.has(body.given_id))payouts.set(body.given_id,{...body,id:body.given_id,status:state.payoutStatus})
   return done(201,payouts.get(body.given_id))
  }
  send(404,{message:'Not found'})
 })
 await new Promise(ok=>server.listen(port,'127.0.0.1',ok))
 return {invoices,payments,payouts,state,url:`http://127.0.0.1:${server.address().port}/v1`,close:()=>server.close(),
  pay(id){const v=invoices.get(id),p={id:randomUUID(),status:'paid',amount:v.amount,currency:v.currency,refunded:0,invoice_id:id};payments.set(p.id,p);v.payments.push(p.id);v.status='paid';return p}}
}

// End-to-end payment test over HTTP: the real API and PostgreSQL, with a local stand-in for Moyasar.
import {spawn} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import pg from 'pg'
import {requireDatabaseUrl} from './load-env.mjs'
import {fakeMoyasar} from './fake-moyasar.mjs'
const u=new URL(requireDatabaseUrl())
assert(['localhost','127.0.0.1'].includes(u.hostname))
const schema='qa_pay_'+randomUUID().replaceAll('-','')
const c=new pg.Client({connectionString:u.href})
await c.connect()
const q=async(sql,args)=>(await c.query(sql,args)).rows
const one=async(sql,args)=>(await q(sql,args))[0]
const bank=await fakeMoyasar()
const secret='webhook-secret-for-tests',password='correct-horse-battery'
let child
try{
 await c.query('CREATE SCHEMA '+schema);await c.query('SET search_path TO '+schema)
 const files=readdirSync('db/migrations').filter(x=>x.endsWith('.sql')).sort()
 const apply=f=>c.query(readFileSync('db/migrations/'+f,'utf8'))
 for(const f of files.filter(f=>f<'040'))await apply(f)
 // ---- Records from before this module
 const person=(email,role)=>one("INSERT INTO accounts(email,password_hash,role) VALUES($1,'x:00',$2) RETURNING id",[email,role])
 const oldParent=await person('old-parent@example.invalid','parent'),oldTutor=await person('old-tutor@example.invalid','tutor')
 await c.query("INSERT INTO packages(slug,name_en,name_ar,sessions_per_month,price_aed,price_sar) VALUES('four','Four lessons','أربع حصص',4,1000,1000.01) ON CONFLICT DO NOTHING")
 const pack=await one("SELECT * FROM packages WHERE slug='four'")
 const oldOrder=async()=>one("INSERT INTO package_orders(account_id,package_id,amount_minor,currency,status,lesson_count,environment,paid_at,invoice_id) VALUES($1,$2,100000,'SAR','paid',4,'test',now(),$3) RETURNING id",[oldParent.id,pack.id,randomUUID()])
 const a=await oldOrder(),b=await oldOrder()
 for(const o of [a,b])await c.query("INSERT INTO package_receipts(order_id,amount_minor,currency,package_name) VALUES($1,100000,'SAR','Four lessons')",[o.id])
 await c.query("INSERT INTO support_cases(owner_id,order_id,body,state) VALUES($1,$2,'Please refund','approved')",[oldParent.id,a.id])
 const lesson=(account,teacher,order,time="now()-interval '3 hours'")=>one(`INSERT INTO assessment_bookings(account_id,parent_name,parent_email,teacher_account,student_grade,curriculum_slug,status,intro_time,order_id,seconds_present)
  VALUES($1,'Guardian','p@example.invalid',$2,'g9-10','igcse','scheduled',${time},$3,2400) RETURNING id`,[account,teacher,order])
 const oldLesson=await lesson(oldParent.id,oldTutor.id,b.id)
 const age=id=>c.query("UPDATE lesson_funds SET completed_at=now()-interval '25 hours' WHERE booking_id=$1",[id]).then(()=>c.query("UPDATE tutor_earnings SET available_at=now()-interval '1 hour' WHERE booking_id=$1",[id]))
 await c.query('SELECT settle_lessons()');await age(oldLesson.id);await c.query('SELECT settle_lessons()')
 await c.query("UPDATE tutor_earnings SET state='approved' WHERE booking_id=$1",[oldLesson.id])
 for(const f of files.filter(f=>f>='040'))await apply(f)
 const moved=await one('SELECT * FROM refunds')
 assert.equal(moved.status,'failed');assert.equal(moved.amount_minor,100000)
 const movedPayout=await one('SELECT * FROM payouts')
 assert.equal(movedPayout.state,'requested');assert.equal(movedPayout.amount_minor,15000)
 assert.deepEqual((await q('SELECT number FROM payment_documents ORDER BY number')).map(x=>x.number),[1,2])
 console.log('PASS upgrade of existing refunds, withdrawals and receipts, without sending money')

 u.searchParams.set('options','-c search_path='+schema)
 const {MOYASAR_CURRENCIES,...env}=process.env
 child=spawn(process.execPath,['server/index.mjs'],{stdio:['ignore','pipe','inherit'],env:{...env,VIZPROLMS_PORT:'4089',NODE_ENV:'development',DATABASE_URL:u.href,LIVEKIT_URL:'',
  MOYASAR_API_URL:bank.url,MOYASAR_SECRET_KEY:'sk_test_local',PUBLIC_ORIGIN:'https://test.invalid',ENABLE_LIVE_PAYMENTS:'false',MOYASAR_WEBHOOK_SECRET:secret,MOYASAR_PAYOUT_ACCOUNT_ID:randomUUID(),
  PAYMENT_CHECK_SECONDS:'1',SELLER_NAME:'Vizprolms QA',VAT_NUMBER:'300000000000003',VAT_RATE:'15'}})
 await new Promise((ok,no)=>{child.stdout.once('data',ok);child.once('exit',()=>no(Error('server not started')))})
 async function call(cookie,route,body,status=200){
  const r=await fetch('http://127.0.0.1:4089/api/'+route,{method:body?'POST':'GET',headers:{cookie:cookie||'','content-type':'application/json'},body:body&&JSON.stringify(body)})
  assert.equal(r.status,status,`${route} ${JSON.stringify(body)} -> ${r.status}`)
  call.cookie=r.headers.get('set-cookie')?.split(';')[0]
  return r.headers.get('content-type')?.includes('json')?r.json():r.text()
 }
 const join=async(name,role)=>{
  await call('','account',{email:name+'@example.invalid',password,role:role==='admin'?'parent':role,action:'register'})
  const cookie=call.cookie
  if(role==='admin')await c.query("UPDATE accounts SET role='admin' WHERE email=$1",[name+'@example.invalid'])
  return {cookie,id:(await one('SELECT id FROM accounts WHERE email=$1',[name+'@example.invalid'])).id}
 }
 const parent=await join('parent','parent'),other=await join('other','parent'),tutor=await join('tutor','tutor'),admin=await join('admin','admin')
 const until=async(what,test)=>{for(let i=0;i<60;i++){const v=await test();if(v)return v;await new Promise(ok=>setTimeout(ok,150))}assert.fail('Timed out: '+what)}
 const buy=async(who=parent)=>{
  const {url}=await call(who.cookie,'checkout',{id:pack.id,currency:'SAR'})
  return one('SELECT * FROM package_orders WHERE checkout_url=$1',[url])
 }
 const status=async id=>(await one('SELECT status FROM package_orders WHERE id=$1',[id])).status
 const hook=(type,data,extra={},code=200)=>call('','moyasar/webhook',{id:randomUUID(),type,live:false,secret_token:secret,data,...extra},code)
 const paidOrder=async()=>{const o=await buy(),p=bank.pay(o.invoice_id);await call(parent.cookie,'verify',{id:o.id});return {...o,payment:p}}

 // ---- Payment confirmation
 let o=await buy()
 assert.equal(bank.invoices.get(o.invoice_id).amount,100001)
 assert(Date.parse(bank.invoices.get(o.invoice_id).expired_at)>Date.now())
 await call(parent.cookie,'checkout',{id:pack.id,currency:'SAR'},409)
 assert.equal((await call(parent.cookie,'verify',{id:o.id})).status,'open')
 await call(other.cookie,'verify',{id:o.id},403);await call(other.cookie,'checkout/cancel',{id:o.id},409)
 let p=bank.pay(o.invoice_id)
 await hook('payment_paid',{id:p.id,invoice_id:o.invoice_id},{secret_token:'wrong'},403)
 await hook('payment_paid',{id:p.id,invoice_id:o.invoice_id},{live:true})
 assert.equal(await status(o.id),'open')
 const event={id:randomUUID()}
 await hook('payment_paid',{id:p.id,invoice_id:o.invoice_id},event);await hook('payment_paid',{id:p.id,invoice_id:o.invoice_id},event)
 await until('webhook payment',async()=>await status(o.id)==='paid')
 assert.equal((await q('SELECT FROM payment_documents WHERE order_id=$1',[o.id])).length,1)
 await until('event handled',async()=>(await one('SELECT handled_at FROM payment_events WHERE id=$1',[event.id])).handled_at)
 await hook('payment_paid',{invoice_id:'unknown'})
 console.log('PASS webhook: secret, mode, replay and one receipt')
 o=await buy();bank.pay(o.invoice_id)
 await c.query("UPDATE package_orders SET created_at=now()-interval '5 minutes' WHERE id=$1",[o.id])
 await until('payment found by the regular check',async()=>await status(o.id)==='paid')
 console.log('PASS payment confirmed with no callback and no webhook')
 o=await buy();assert.equal((await call(parent.cookie,'checkout/cancel',{id:o.id})).status,'canceled')
 o=await buy();bank.pay(o.invoice_id);assert.equal((await call(parent.cookie,'checkout/cancel',{id:o.id})).status,'paid')
 bank.state.next='lost';await call(parent.cookie,'checkout',{id:pack.id,currency:'SAR'},424)
 await c.query("UPDATE package_orders SET created_at=now()-interval '40 minutes' WHERE status='creating'")
 await until('abandoned order released',async()=>!(await one("SELECT FROM package_orders WHERE status='creating'")))
 console.log('PASS cancel, cancel after payment, and an interrupted checkout')

 // ---- A checkout that Moyasar refuses: the parent can retry at once, and only an admin sees the reason
 const setup=async()=>(await call(admin.cookie,'finance')).setup
 await until('key accepted',async()=>(await setup()).connection?.ok)
 bank.state.next='invalid'
 let refusal=await call(parent.cookie,'checkout',{id:pack.id,currency:'SAR'},424)
 assert.equal(refusal.code,'payment');assert.equal(refusal.detail,undefined)
 assert.match((await setup()).checkout.reason,/Data validation failed amount: must be an integer/)
 await c.query('UPDATE sessions SET impersonator_id=$1 WHERE account_id=$2',[admin.id,parent.id])
 bank.state.badKey=true
 refusal=await call(parent.cookie,'checkout',{id:pack.id,currency:'SAR'},424)
 assert.match(refusal.detail,/Invalid authorization credentials/)
 await until('key refused',async()=>(await setup()).connection?.gateway===401)
 bank.state.badKey=false
 await c.query('UPDATE sessions SET impersonator_id=NULL WHERE account_id=$1',[parent.id])
 o=await buy();assert.equal((await setup()).checkout,null)
 await call(parent.cookie,'checkout/cancel',{id:o.id})
 await until('key accepted again',async()=>(await setup()).connection?.ok)
 console.log('PASS a refused checkout shows its reason to an admin only')

 // ---- Receipts
 const docs=await call(parent.cookie,'documents'),doc=await call(parent.cookie,'documents/'+docs[0].id)
 assert.equal(doc.vat_minor,13044);assert.equal(Buffer.from(doc.qr,'base64').subarray(2,14).toString(),'Vizprolms QA')
 await call(other.cookie,'documents/'+doc.id,undefined,404);await call(admin.cookie,'documents/'+doc.id)
 console.log('PASS receipt numbers, VAT, QR code and privacy')

 // ---- Refund of unused lessons
 const ask=async order=>{
  await call(parent.cookie,'support',{order,body:'Refund unused lessons'})
  return (await call(admin.cookie,'support')).tickets.find(t=>t.order_id===order&&t.state==='open')
 }
 const approve=t=>call(admin.cookie,'support',{id:t.id,state:'approved',body:'Approved.'})
 const refundOf=async order=>one('SELECT * FROM refunds WHERE package_order=$1 ORDER BY created_at DESC LIMIT 1',[order])
 o=await paidOrder()
 const upcoming=await lesson(parent.id,tutor.id,o.id,"now()+interval '3 days'")
 let ticket=await ask(o.id)
 assert.equal(ticket.amount_minor,75000)
 // For a parent this is only a new support message, not a decision.
 await call(parent.cookie,'support',{id:ticket.id,state:'approved',body:'Self approval'})
 assert.equal(await refundOf(o.id),undefined)
 await approve(ticket)
 let r=await until('refund',async()=>{const v=await refundOf(o.id);return v.status==='succeeded'&&v})
 assert.equal(r.amount_minor,75000);assert.equal(o.payment.refunded,75000);assert.equal(await status(o.id),'paid')
 let shown=(await call(parent.cookie,'workspace')).orders.find(x=>x.id===o.id)
 assert(shown.closed&&shown.refunded===75000)
 await call(parent.cookie,'support',{order:o.id,body:'Refund it twice'},409)
 // The booked lesson is cancelled afterwards, so its price can be refunded as well.
 await c.query("UPDATE assessment_bookings SET status='closed',cancelled_at=now() WHERE id=$1",[upcoming.id])
 await approve(await ask(o.id))
 await until('second refund',async()=>await status(o.id)==='refunded')
 assert.equal(o.payment.refunded,100001)
 console.log('PASS partial refund, no double refund, refund of a lesson cancelled later')

 o=await paidOrder();ticket=await ask(o.id);bank.state.next='lost';await approve(ticket)
 await until('refund sent',async()=>o.payment.refunded===100001)
 assert.equal((await refundOf(o.id)).status,'processing')
 await c.query("UPDATE refunds SET started_at=now()-interval '2 minutes' WHERE package_order=$1",[o.id])
 await until('lost answer recovered',async()=>await status(o.id)==='refunded')
 assert.equal(o.payment.refunded,100001)
 o=await paidOrder();ticket=await ask(o.id);bank.state.next='refuse';await approve(ticket)
 r=await until('refused refund',async()=>{const v=await refundOf(o.id);return v.status==='failed'&&v})
 assert.equal(r.failure,'Insufficient balance')
 await call(parent.cookie,'finance',{action:'retryRefund',id:r.id},403)
 await call(admin.cookie,'finance',{action:'retryRefund',id:r.id});assert.equal(await status(o.id),'refunded')
 await call(admin.cookie,'finance',{action:'retryRefund',id:r.id},409);assert.equal(o.payment.refunded,100001)
 o=await paidOrder();ticket=await ask(o.id);bank.state.next='down';await approve(ticket)
 await until('unanswered refund',async()=>(await refundOf(o.id)).status==='processing')
 await c.query("UPDATE refunds SET started_at=now()-interval '20 minutes' WHERE package_order=$1",[o.id])
 r=await until('unconfirmed refund',async()=>{const v=await refundOf(o.id);return v.status==='failed'&&v})
 assert.equal(o.payment.refunded,0)
 await call(admin.cookie,'finance',{action:'bankRefund',id:r.id,reference:'x'},400)
 await call(admin.cookie,'finance',{action:'bankRefund',id:r.id,reference:'RJHI 4471'})
 assert.equal(await status(o.id),'refunded');assert.equal(o.payment.refunded,0)
 console.log('PASS refund with a lost answer, a refusal, an outage and a bank transfer')
 o=await paidOrder();o.payment.refunded=o.payment.amount;o.payment.status='refunded'
 await hook('payment_refunded',{id:o.payment.id,invoice_id:o.invoice_id})
 await until('dashboard refund',async()=>await status(o.id)==='refunded')
 assert.equal((await refundOf(o.id)).method,'dashboard')
 assert.equal(bank.state.calls.filter(x=>x==='POST payments/refund').length,6)
 console.log('PASS refund made in the Moyasar dashboard is recorded')

 // ---- Lesson dispute and tutor earnings
 o=await paidOrder()
 const taught=[];for(let i=0;i<4;i++)taught.push(await lesson(parent.id,tutor.id,o.id,`now()-interval '${3+i} hours'`))
 await c.query('SELECT settle_lessons()')
 await call(parent.cookie,'earnings',{id:taught[0].id,action:'disputed',reason:'The tutor left early'})
 await call(tutor.cookie,'earnings',{id:taught[0].id,action:'void'},403)
 await call(admin.cookie,'earnings',{id:taught[0].id,action:'void'})
 await until('lesson refund',async()=>(await one('SELECT state FROM lesson_funds WHERE booking_id=$1',[taught[0].id])).state==='refunded')
 assert.equal(o.payment.refunded,25001);assert.equal(await status(o.id),'paid')
 // The student missed the last one: the tutor is paid for it like the others. A short class without a no-show is not paid.
 await c.query("UPDATE assessment_bookings SET seconds_present=0 WHERE id=$1",[taught[3].id])
 for(const l of taught.slice(1))await age(l.id)
 await c.query('SELECT settle_lessons()')
 assert.equal((await one('SELECT state FROM lesson_funds WHERE booking_id=$1',[taught[3].id])).state,'audit')
 await c.query("UPDATE assessment_bookings SET no_show='student',started_at=intro_time WHERE id=$1",[taught[3].id])
 await c.query('SELECT settle_lessons()')
 assert.equal((await one('SELECT state FROM lesson_funds WHERE booking_id=$1',[taught[3].id])).state,'released')
 await call(admin.cookie,'calendar',{action:'giveBack',id:taught[3].id},409)
 const details={action:'bank',name:'Sara Ahmed',iban:'SA03 8000 0000 6080 1016 7519',city:'Riyadh',mobile:'+966500000000',password}
 const request={action:'request',environment:'test',currency:'SAR'}
 assert.equal((await call(tutor.cookie,'payouts')).available[0].amount_minor,52500)
 await call(tutor.cookie,'payouts',request,428)
 await call(tutor.cookie,'payouts',{...details,iban:'SA0380000000608010167518'},400)
 await call(tutor.cookie,'payouts',{...details,password:'wrong-password'},401)
 await call(tutor.cookie,'payouts',details)
 assert.equal((await call(tutor.cookie,'payouts')).bank.iban,'SA03 •••• 7519')
 const twice=await Promise.all([1,2].map(()=>fetch('http://127.0.0.1:4089/api/payouts',{method:'POST',headers:{cookie:tutor.cookie,'content-type':'application/json'},body:JSON.stringify(request)}).then(r=>r.status)))
 assert.deepEqual(twice.sort(),[200,409])
 console.log('PASS lesson dispute refund, bank details, and one withdrawal from two clicks')
 const payout=()=>one('SELECT * FROM payouts WHERE tutor_id=$1 ORDER BY requested_at DESC LIMIT 1',[tutor.id])
 const act=(action,extra={},code=200)=>payout().then(x=>call(admin.cookie,'finance',{action,id:x.id,...extra},code))
 await call(parent.cookie,'finance',undefined,403);await call(tutor.cookie,'finance',undefined,403)
 await act('rejectPayout',{reason:'Please correct the account name'})
 assert.equal((await call(tutor.cookie,'payouts')).available[0].amount_minor,52500)
 await call(tutor.cookie,'payouts',request)
 bank.state.next='refuse';await act('sendPayout')
 assert.equal((await payout()).state,'failed')
 bank.state.next='down';await act('sendPayout')
 assert.equal((await payout()).state,'processing');assert.equal(bank.payouts.size,0)
 await act('sendPayout',{},409);await act('bankPayout',{reference:'TRX 1'},409)
 await c.query("UPDATE payouts SET checked_at=now()-interval '3 minutes'")
 await until('payout sent again with the same id',async()=>(await payout()).state==='paid')
 assert.equal(bank.payouts.size,1);assert.equal([...bank.payouts.values()][0].amount,52500)
 assert.equal((await one('SELECT count(*)::int n FROM tutor_earnings WHERE state=\'paid\' AND payout_id=$1',[(await payout()).id])).n,3)
 ;[...bank.payouts.values()][0].status='returned'
 await c.query("UPDATE payouts SET checked_at=now()-interval '4 hours'")
 await until('returned transfer',async()=>(await payout()).state==='failed')
 await act('bankPayout',{reference:'TRX 9981'})
 assert.equal((await payout()).method,'bank');await act('bankPayout',{reference:'TRX 9981'},409)
 console.log('PASS withdrawal: reject, refusal, outage without double transfer, returned transfer, bank transfer')

 // ---- Course payment
 const course=await one("INSERT INTO courses(title,overview,creator) VALUES('Algebra','Weekly',$1) RETURNING id",[admin.id])
 const batch=await one("INSERT INTO course_batches(course_id,capacity,price_sar,starts_at) VALUES($1,2,300,now()+interval '5 days') RETURNING id",[course.id])
 const learner=await call(parent.cookie,'family',{action:'create',nickname:'Amal'})
 assert.equal(learner.id,(await one('SELECT id FROM learners WHERE owner_id=$1',[parent.id])).id)
 const seat=()=>call(parent.cookie,'academy',{action:'join',id:batch.id,learner:learner.id}),checkout=()=>call(parent.cookie,'course-payment',{id:batch.id,learner:learner.id,action:'checkout'})
 assert.equal((await seat()).state,'held')
 const page=(await checkout()).url
 assert.equal((await checkout()).url,page)
 // An expired payment page is replaced, not opened again.
 bank.invoices.get(page.split('/').pop()).status='expired'
 assert.notEqual((await checkout()).url,page)
 let co=await one("SELECT * FROM course_orders WHERE status='pending'");p=bank.pay(co.provider_ref)
 await hook('payment_paid',{id:p.id,invoice_id:co.provider_ref})
 await until('course seat',async()=>(await q('SELECT FROM batch_enrollments')).length===1)
 assert.equal((await checkout()).paid,true)
 const own=await call(parent.cookie,'groups')
 assert.equal(own.receipts.length,1);assert.equal((await call(parent.cookie,'documents/'+own.receipts[0].id)).amount_minor,30000)
 assert.equal((await call(other.cookie,'groups')).receipts.length,0)
 await call(admin.cookie,'finance',{action:'refundCourse',id:co.id})
 assert.equal((await one('SELECT status FROM course_orders WHERE id=$1',[co.id])).status,'refunded');assert.equal(p.refunded,30000)
 assert.equal((await q('SELECT FROM batch_enrollments')).length,0)
 await call(admin.cookie,'finance',{action:'refundCourse',id:co.id},409)
 console.log('PASS course payment by webhook and full refund')

 // ---- Totals agree with what the gateway holds
 const view=await call(admin.cookie,'finance?mode=test'),sar=view.totals.find(t=>t.currency==='SAR')
 const real=[...bank.payments.values()].reduce((n,x)=>[n[0]+x.amount,n[1]+x.refunded],[0,0])
 assert.equal(sar.collected,real[0]+200000);assert.equal(sar.refunded,real[1]+100001)
 assert.equal(sar.paid_out,52500);assert.equal(sar.owed,15000)
 assert(view.setup.webhook&&view.setup.payouts&&view.setup.payments==='test')
 const numbers=(await q("SELECT number FROM payment_documents WHERE environment='test' ORDER BY number")).map(x=>x.number)
 assert.deepEqual(numbers,numbers.map((_,i)=>i+1))
 const months=(await call(admin.cookie,'business?currency=SAR&mode=test')).months
 assert.equal(months.reduce((n,m)=>n+Number(m.refunded),0),sar.refunded-30000)
 console.log('PASS totals match the gateway, and document numbers have no gaps')
}finally{
 child?.kill();bank.close()
 await c.query('DROP SCHEMA '+schema+' CASCADE');await c.end()
}

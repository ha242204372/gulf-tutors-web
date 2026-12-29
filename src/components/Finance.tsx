import {useEffect,useState} from 'react'
import {Check,CircleAlert,Undo2,Landmark,GraduationCap,Wallet} from 'lucide-react'
import {Receipt} from './Receipt'
import './business.css'
import './payments.css'
type Refund={id:string,amount_minor:number,currency:string,reason:string,status:string,method:string,reference?:string,failure?:string,created_at:string,order_id:string,email:string,document_id?:string}
type Payout={id:string,amount_minor:number,currency:string,lessons:number,state:string,method?:string,name?:string,iban?:string,city?:string,mobile?:string,reference?:string,failure?:string,requested_at:string,email:string,sendable:boolean}
type Course={id:string,title:string,amount_minor:number,status:string,needs_review:boolean,created_at:string,email:string,document_id?:string,refunding:boolean}
type Info={totals:{currency:string,collected:number,refunded:number,paid_out:number,owed:number}[],refunds:Refund[],payouts:Payout[],courses:Course[],setup:{payments:string,connection?:{ok:boolean,reason?:string,gateway?:number}|null,checkout?:{at:string,reason:string}|null,currencies:string[],webhook:boolean,lastEvent?:string,lastCheck?:string,payouts:boolean,seller:string,vat:boolean}}
export function Finance({ar,initial}:{ar:boolean,initial:string}){
 const t=(en:string,a:string)=>ar?a:en
 const [mode,choose]=useState(initial),[data,set]=useState<Info>(),[busy,wait]=useState(false),[message,note]=useState(''),[doc,open]=useState('')
 const money=(c:string,n:number)=>c+' '+(n/100).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2})
 const date=(v:string)=>new Date(v).toLocaleString(ar?'ar-EG':'en-GB',{timeZone:'Asia/Riyadh',dateStyle:'medium',timeStyle:'short'})
 async function load(){
  try{const r=await fetch('/api/finance?mode='+mode);if(!r.ok)throw Error();set(await r.json())}catch{note(t('Could not load payments. Refresh and try again.','تعذر تحميل المدفوعات. حدّث الصفحة.'))}
 }
 useEffect(()=>{void load();const timer=setInterval(()=>{if(!document.hidden)void load()},15000);return()=>clearInterval(timer)},[mode])
 async function act(body:object,question?:string){
  if(question&&!confirm(question))return
  wait(true);note('')
  try{
   const r=await fetch('/api/finance',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
   note(r.ok?t('Saved. See the latest status below.','تم الحفظ. الحالة أدناه.'):r.status===409?t('This was already changed, or it is not possible in this state.','تم تغييرها مسبقاً أو غير ممكنة في هذه الحالة.'):r.status===400?t('Check the reference or reason.','تحقق من المرجع أو السبب.'):t('Something went wrong. Check the status below before trying again.','حدث خطأ. تحقق من الحالة قبل المحاولة.'))
  }catch{note(t('Connection interrupted. Check the status below before trying again.','انقطع الاتصال. تحقق من الحالة قبل المحاولة.'))}
  await load();wait(false)
 }
 const states:Record<string,string>={queued:t('Waiting to send','بانتظار الإرسال'),processing:t('Sent, waiting for confirmation','أرسل وبانتظار التأكيد'),succeeded:t('Returned','تم الاسترداد'),failed:t('Needs you','يحتاج إجراء'),requested:t('Needs you','يحتاج إجراء'),paid:t('Paid','مدفوع'),rejected:t('Returned to tutor balance','أعيد لرصيد المعلم'),refunded:t('Refunded','مسترد'),expired:t('Expired','منتهي')}
 const tone=(s:string)=>'pay-state '+(['failed','requested'].includes(s)?'bad':['succeeded','paid'].includes(s)?'good':'')
 const reference=(action:string,id:string,label:string)=><form onSubmit={e=>{e.preventDefault();void act({action,id,reference:new FormData(e.currentTarget).get('reference')},t('Did the bank transfer already go through? This only records it.','هل تم التحويل البنكي فعلاً؟ هذا الإجراء للتسجيل فقط.'))}}><input name="reference" required minLength={3} maxLength={60} aria-label={t('Bank transfer reference','مرجع التحويل البنكي')} placeholder={t('Bank transfer reference','مرجع التحويل البنكي')}/><button disabled={busy}>{label}</button></form>
 const s=data?.setup
 return <div className="biz">
 <section><div className="biz-line"><h2><Wallet/>{t('Money overview','ملخص الأموال')}</h2><select aria-label={t('Payment environment','بيئة الدفع')} value={mode} onChange={e=>choose(e.target.value)}><option value="test">{t('Test payments','مدفوعات تجريبية')}</option><option value="live">{t('Live payments','مدفوعات فعلية')}</option></select></div>
 {!data&&<p>{message||'…'}</p>}
 {data&&!data.totals.length&&<p>{t('No payments yet.','لا توجد مدفوعات بعد.')}</p>}
 {data?.totals.map(v=><div className="biz-grid" key={v.currency}>{([[t('Collected','المحصّل'),v.collected],[t('Refunded','المسترد'),v.refunded],[t('Paid to tutors','المدفوع للمعلمين'),v.paid_out],[t('Owed to tutors','المستحق للمعلمين'),v.owed]] as [string,number][]).map(([k,n])=><div key={k}><small>{k}</small><strong>{money(v.currency,n)}</strong></div>)}</div>)}
 {data&&<p role="status">{message}</p>}</section>
 {data&&<section><h2><Landmark/>{t('Tutor withdrawals','سحوبات المعلمين')}</h2>
 {!data.payouts.length&&<p>{t('No withdrawal requests.','لا توجد طلبات سحب.')}</p>}
 {data.payouts.map(p=><div className="pay-row" key={p.id}><div className="pay-head"><b>{money(p.currency,p.amount_minor)}</b><span className={tone(p.state)}>{states[p.state]}</span></div>
 <small>{p.email} · {p.lessons} {t('lessons','حصص')} · {date(p.requested_at)}</small>
 {p.iban?<div className="pay-bank" dir="ltr">{p.name} · {p.iban} · {p.city} · {p.mobile}</div>:<p>{t('This older request has no bank details. Ask the tutor to add them, then return it to the balance.','لا توجد بيانات بنكية لهذا الطلب القديم. اطلب من المعلم إضافتها ثم أعد الطلب للرصيد.')}</p>}
 {p.failure&&<p dir="auto">{p.failure}</p>}{p.reference&&<small>{t('Bank reference','مرجع البنك')} {p.reference}</small>}
 {['requested','failed'].includes(p.state)&&<div className="pay-actions">{p.sendable&&<button className="pay-main" disabled={busy} onClick={()=>act({action:'sendPayout',id:p.id},t('Send ','إرسال ')+money(p.currency,p.amount_minor)+t(' to ',' إلى ')+p.name+'?')}>{t('Send through Moyasar','إرسال عبر ميسر')}</button>}
 {p.iban&&reference('bankPayout',p.id,t('Mark as paid by bank','تسجيل كمدفوع بنكياً'))}
 <form onSubmit={e=>{e.preventDefault();void act({action:'rejectPayout',id:p.id,reason:new FormData(e.currentTarget).get('reason')})}}><input name="reason" required minLength={5} maxLength={200} aria-label={t('Reason for the tutor','السبب للمعلم')} placeholder={t('Reason for the tutor','السبب للمعلم')}/><button disabled={busy}>{t('Return to balance','إعادة للرصيد')}</button></form></div>}
 </div>)}</section>}
 {data&&<section><h2><Undo2/>{t('Refunds','الاستردادات')}</h2>
 {!data.refunds.length&&<p>{t('No refunds. Approve a refund request under Support, or a lesson dispute under Payments, to start one.','لا توجد استردادات. اعتمد طلب استرداد من الدعم أو اعتراضاً من المدفوعات للبدء.')}</p>}
 {data.refunds.map(r=><div className="pay-row" key={r.id}><div className="pay-head"><b>{money(r.currency,r.amount_minor)}</b><span className={tone(r.status)}>{states[r.status]}</span></div>
 <small>{r.email} · {t('order','طلب')} {r.order_id.slice(0,8)} · {date(r.created_at)}{r.method==='bank'&&t(' · by bank',' · بنكي')}{r.method==='dashboard'&&t(' · from the Moyasar dashboard',' · من لوحة ميسر')}</small>
 <p dir="auto">{r.reason}</p>{r.failure&&<p role="alert" dir="auto">{r.failure}</p>}
 <div className="pay-actions">{r.document_id&&<button onClick={()=>open(r.document_id!)}>{t('Refund note','إشعار الاسترداد')}</button>}
 {r.status==='failed'&&r.method!=='dashboard'&&<button className="pay-main" disabled={busy} onClick={()=>act({action:'retryRefund',id:r.id},t('Return ','إرجاع ')+money(r.currency,r.amount_minor)+t(' through Moyasar?',' عبر ميسر؟'))}>{t('Try again through Moyasar','المحاولة عبر ميسر')}</button>}
 {(r.status==='failed'&&r.method!=='dashboard'||r.status==='queued'&&s?.payments!==mode)&&reference('bankRefund',r.id,t('Mark as returned by bank','تسجيل كمسترد بنكياً'))}</div></div>)}</section>}
 {!!data?.courses.length&&<section><h2><GraduationCap/>{t('Course payments','مدفوعات الدورات')}</h2>
 {data.courses.map(c=><div className="pay-row" key={c.id}><div className="pay-head"><b>{c.title} · {money('SAR',c.amount_minor)}</b><span className={c.needs_review?'pay-state bad':tone(c.status)}>{c.needs_review?t('Paid, but no seat','مدفوع دون مقعد'):states[c.status]||c.status}</span></div>
 <small>{c.email} · {date(c.created_at)} · {c.id.slice(0,8)}</small>
 <div className="pay-actions">{c.document_id&&<button onClick={()=>open(c.document_id!)}>{t('Receipt','إيصال')}</button>}
 {c.status==='paid'&&!c.refunding&&<button disabled={busy} onClick={()=>act({action:'refundCourse',id:c.id},t('Refund the full amount and free the seat?','استرداد المبلغ كاملاً وإخلاء المقعد؟'))}>{t('Refund in full','استرداد كامل')}</button>}</div></div>)}</section>}
 {s&&<section id="payment-setup"><h2>{t('Payment setup','إعداد المدفوعات')}</h2><ul className="pay-setup">{([
  [s.payments!=='off',s.payments==='live'?t('Moyasar checkout is on with a live key','الدفع عبر ميسر مفعّل بمفتاح فعلي'):s.payments==='test'?t('Moyasar checkout is on with a test key','الدفع عبر ميسر مفعّل بمفتاح تجريبي'):t('Checkout is off. Add MOYASAR_SECRET_KEY and PUBLIC_ORIGIN to .env','الدفع متوقف. أضف MOYASAR_SECRET_KEY و PUBLIC_ORIGIN')],
  ...(s.connection?[[s.connection.ok,s.connection.ok?t('Moyasar accepts the key','ميسر يقبل المفتاح'):(s.connection.gateway===401?t('Moyasar does not accept this secret key. Copy the full secret key again from the Moyasar dashboard','ميسر لا يقبل المفتاح السري. انسخه كاملاً من لوحة ميسر'):s.connection.gateway?t('Moyasar refused the connection check','رفض ميسر فحص الاتصال'):t('The server cannot reach Moyasar','لا يستطيع الخادم الوصول إلى ميسر'))+' · '+s.connection.reason]]:[]),
  ...(s.checkout?[[false,t('Last checkout could not start','تعذر بدء آخر عملية دفع')+' · '+date(s.checkout.at)+' · '+s.checkout.reason]]:[]),
  [s.webhook,s.webhook?t('Webhook secret is set','سر الإشعارات مضبوط')+(s.lastEvent?' · '+t('last event','آخر إشعار')+' '+date(s.lastEvent):' · '+t('nothing received yet','لم يصل شيء بعد')):t('No webhook secret. Payments are still checked every minute','لا يوجد سر للإشعارات. يتم فحص المدفوعات كل دقيقة')],
  [s.payouts,s.payouts?t('Tutor transfers can be sent through Moyasar','يمكن إرسال تحويلات المعلمين عبر ميسر'):t('Tutor transfers are made by bank and recorded here','تتم تحويلات المعلمين بنكياً وتسجل هنا')],
  [s.vat,s.vat?t('Receipts show VAT','الإيصالات تعرض الضريبة'):t('Receipts show no VAT, because VAT_NUMBER is not set','الإيصالات دون ضريبة لأن VAT_NUMBER غير مضبوط')]] as [boolean,string][]).map(([ok,label])=><li key={label} className={ok?'':'off'}>{ok?<Check size={18}/>:<CircleAlert size={18}/>}<span>{label}</span></li>)}</ul></section>}
 {doc&&<Receipt id={doc} ar={ar} close={()=>open('')}/>}
 </div>
}

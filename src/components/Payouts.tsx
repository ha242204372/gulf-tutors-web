import {useEffect,useState} from 'react'
import {Landmark} from 'lucide-react'
import './business.css'
import './payments.css'
type Row={id:string,environment:string,currency:string,amount_minor:number,lessons:number,state:string,iban?:string,reference?:string,failure?:string,requested_at:string,paid_at?:string}
type Info={bank:{name:string,iban:string,city:string,mobile:string}|null,available:{environment:string,currency:string,amount_minor:number,lessons:number}[],minimum:number,rows:Row[]}
export function Payouts({ar,changed}:{ar:boolean,changed:()=>void}){
 const t=(en:string,a:string)=>ar?a:en
 const [data,set]=useState<Info>(),[busy,wait]=useState(false),[message,note]=useState(''),[editing,edit]=useState(false)
 const money=(c:string,n:number)=>c+' '+(n/100).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2})
 const date=(v:string)=>new Date(v).toLocaleDateString(ar?'ar-EG':'en-GB',{timeZone:'Asia/Riyadh',dateStyle:'medium'})
 async function load(){
  try{const r=await fetch('/api/payouts');if(!r.ok)throw Error();set(await r.json())}catch{note(t('Could not load your balance. Refresh and try again.','تعذر تحميل الرصيد. حدّث الصفحة.'))}
 }
 useEffect(()=>{void load()},[])
 async function send(body:object,done:string){
  wait(true);note('')
  try{
   const r=await fetch('/api/payouts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
   if(!r.ok){
    note(r.status===401?t('That password is not correct.','كلمة المرور غير صحيحة.'):r.status===400?t('Check the IBAN, name, city and mobile number.','تحقق من الآيبان والاسم والمدينة ورقم الجوال.'):r.status===428?t('Add your bank details first.','أضف بيانات البنك أولاً.'):r.status===429?t('Too many tries. Wait 15 minutes.','محاولات كثيرة. انتظر ١٥ دقيقة.'):t('Not possible right now. Refresh and try again.','غير ممكن الآن. حدّث الصفحة.'))
    return
   }
   edit(false);await load();note(done);changed()
  }catch{note(t('Connection interrupted. Refresh before trying again.','انقطع الاتصال. حدّث الصفحة قبل المحاولة.'))}finally{wait(false)}
 }
 const states:Record<string,string>={requested:t('Requested','تم الطلب'),processing:t('Being sent','قيد الإرسال'),failed:t('Being checked by our team','قيد المراجعة'),paid:t('Paid','تم الدفع'),rejected:t('Returned to balance','أعيد للرصيد')}
 return <div className="biz"><section><h2><Landmark/>{t('Your balance','رصيدك')}</h2>
 {data&&!data.available.length&&<p>{t('Nothing to withdraw yet. A lesson is added 24 hours after it ends if the parent reports no problem.','لا يوجد رصيد للسحب بعد. تضاف الحصة بعد ٢٤ ساعة من انتهائها إذا لم يبلغ ولي الأمر عن مشكلة.')}</p>}
 {data?.available.map(a=><div className="pay-row" key={a.environment+a.currency}><div className="pay-head"><b>{money(a.currency,a.amount_minor)}</b><span>{a.lessons} {t('lessons','حصص')}{a.environment==='test'&&t(' · test',' · تجريبي')}</span></div>
 {a.amount_minor<data.minimum&&<p>{t('You can withdraw from ','يمكنك السحب ابتداءً من ')}{money(a.currency,data.minimum)}</p>}
 {!data.bank&&<p>{t('Add your bank details below first.','أضف بياناتك البنكية أدناه أولاً.')}</p>}
 <div className="pay-actions"><button className="pay-main" disabled={busy||!data.bank||a.amount_minor<data.minimum} onClick={()=>send({action:'request',environment:a.environment,currency:a.currency},t('Withdrawal requested','تم إرسال طلب السحب'))}>{t('Withdraw full balance','سحب الرصيد كاملاً')}</button></div></div>)}
 <p role="status">{message}</p></section>
 {data&&<section><div className="biz-line"><h2>{t('Bank details','بيانات البنك')}</h2>{data.bank&&!editing&&<button onClick={()=>edit(true)}>{t('Change','تغيير')}</button>}</div>
 {data.bank&&!editing?<p><b>{data.bank.name}</b><br/><span dir="ltr">{data.bank.iban}</span> · {data.bank.city}</p>:
 <form className="pay-fields" onSubmit={e=>{e.preventDefault();void send({action:'bank',...Object.fromEntries(new FormData(e.currentTarget))},t('Bank details saved','تم حفظ بيانات البنك'))}}>
 <label>{t('Account holder name, as at the bank','اسم صاحب الحساب كما في البنك')}<input name="name" required minLength={3} maxLength={70} autoComplete="name" defaultValue={data.bank?.name}/></label>
 <label>{t('IBAN','رقم الآيبان')}<input name="iban" dir="ltr" required maxLength={42} placeholder="SA00 0000 0000 0000 0000 0000"/></label>
 <label>{t('City','المدينة')}<input name="city" required minLength={2} maxLength={50} defaultValue={data.bank?.city}/></label>
 <label>{t('Mobile with country code','الجوال مع رمز الدولة')}<input name="mobile" type="tel" dir="ltr" required placeholder="+9665XXXXXXXX" defaultValue={data.bank?.mobile}/></label>
 <label>{t('Your account password, to confirm','كلمة مرور حسابك للتأكيد')}<input name="password" type="password" required autoComplete="current-password"/></label>
 <button disabled={busy}>{t('Save bank details','حفظ بيانات البنك')}</button>{editing&&<button type="button" onClick={()=>edit(false)}>{t('Keep current details','الإبقاء على البيانات')}</button>}</form>}</section>}
 {!!data?.rows.length&&<section><h2>{t('Withdrawals','عمليات السحب')}</h2>{data.rows.map(r=><div className="pay-row" key={r.id}><div className="pay-head"><b>{money(r.currency,r.amount_minor)}</b><span className={'pay-state '+(r.state==='paid'?'good':'')}>{states[r.state]}</span></div>
 <small>{date(r.paid_at||r.requested_at)} · {r.lessons} {t('lessons','حصص')} · <span dir="ltr">{r.iban}</span>{r.environment==='test'&&t(' · test',' · تجريبي')}</small>
 {r.reference&&r.state==='paid'&&<small>{t('Bank reference','مرجع البنك')} {r.reference}</small>}{r.failure&&<p dir="auto">{r.failure}</p>}</div>)}</section>}
 </div>
}

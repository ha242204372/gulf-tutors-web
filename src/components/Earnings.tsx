import {useEffect,useState} from 'react'
import {Payouts} from './Payouts'
type Entry={no_show?:string,report_state?:string,tutor_name:string,fee_pct:string,booking_id:string,available:boolean,available_at:string,environment:string,state:string,intro_time:string,currency:string,amount_minor:number,teacher_account:string,fund_state:string,gross:number,commission:number,issue?:string,seconds_present:number,can_dispute:boolean,payout_state?:string}
export function Earnings({role,ar}:{role:string,ar:boolean}){
 const [entries,set]=useState<Entry[]>([]),[error,fail]=useState(false),[busy,lock]=useState(false),[rate,setRate]=useState('')
 const t=(en:string,a:string)=>ar?a:en
 const money=(e:Entry,n:number)=>e.currency+' '+(n/100).toFixed(2)
 const date=(s:string)=>new Date(s).toLocaleString(ar?'ar-EG':'en-GB',{timeZone:'Asia/Riyadh',dateStyle:'medium',timeStyle:'short'})
 async function reload(id?:string,action?:string,reason?:string){
  fail(false);lock(true)
  try{
   if(id){
    const res=await fetch('/api/earnings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,action,reason})})
    if(!res.ok)throw Error()
   }
   const r=await fetch('/api/earnings')
   if(!r.ok)throw Error()
   set(await r.json())
  }catch{fail(true)}finally{lock(false)}
 }
 useEffect(()=>{void reload();if(role==='tutor')void fetch('/api/commission').then(r=>r.ok?r.json():null).then(v=>v&&setRate(String(Number(v.rate)))).catch(()=>{})},[role])
 const tutor=role==='tutor',parent=role==='parent'
 const states:Record<string,string>={held:t('Reserved · awaiting 40 minutes together and lesson end','محجوز حتى انتهاء الحصة وحضور ٤٠ دقيقة'),audit:t('Parent review','مراجعة ولي الأمر'),disputed:t('Disputed · frozen','اعتراض · مجمد'),refund_pending:parent?t('Refund on its way','الاسترداد في الطريق'):t('Refund in progress','الاسترداد قيد التنفيذ'),refunded:t('Refunded','تم الاسترداد'),released:parent?t('Completed','مكتملة'):t('Added to balance','أضيف للرصيد'),requested:t('Withdrawal requested','تم طلب السحب'),approved:t('Withdrawal requested','تم طلب السحب'),paid:t('Paid to tutor','دفع للمعلم'),legacy:t('Previous record','سجل سابق')}
 return <>{tutor&&<Payouts ar={ar} changed={()=>void reload()}/>}<section className="space-y-4">
 <div className="flex flex-wrap justify-between items-center"><h2>{parent?t('Paid lesson review','مراجعة الحصص المدفوعة'):t('Lesson settlements','تسويات الحصص')}</h2><button disabled={busy} onClick={()=>reload()}>{t('Refresh','تحديث')}</button></div>
 <p>{parent?t('Report a missed lesson or raise an issue during review. All times are in Riyadh.','أبلغ عن غياب المعلم أو أي مشكلة أثناء المراجعة. التوقيت حسب الرياض.'):tutor?t('Each paid lesson and what you earn from it.','كل حصة مدفوعة وما تكسبه منها.'):t('Review lesson disputes here. Withdrawals and refunds are under Finance.','راجع الاعتراضات هنا. السحوبات والاستردادات في صفحة المالية.')}</p>
 {tutor&&rate&&<p><b>{t('Your platform fee now','عمولة المنصة لك الآن')}: {rate}%.</b> {t('You keep','تحصل على')} {100-Number(rate)}%.</p>}
 {error&&<p role="alert">{t('Could not update. Refresh and retry.','تعذّر التحديث.')}</p>}
 {!entries.length&&<p>{t('No paid lessons yet.','لا توجد حصص مدفوعة.')}</p>}
 {entries.map(e=>{
 const state=e.fund_state==='released'&&!parent&&e.state!=='review'?e.state:e.fund_state
 return <article key={e.booking_id} className="paymentrow"><div><b>{date(e.intro_time)} · {e.tutor_name}</b>
 <small>{e.environment} · {e.booking_id.slice(0,8)} · {Math.floor(e.seconds_present/60)} min</small>
 <p>{e.no_show==='student'&&t('Student did not come','لم يحضر الطالب')+' · '}{!state||state==='legacy'?states.legacy+' · '+e.state:e.no_show==='student'&&state==='held'?t('Goes to parent review one hour after the start time','تنتقل إلى مراجعة ولي الأمر بعد ساعة من موعد البدء'):states[state]}</p>
 {state==='audit'&&<small>{t('Review until','المراجعة حتى')} {date(e.available_at)}</small>}
 {e.issue&&<p dir="auto">{e.issue}</p>}</div>
 {!!e.gross&&<div><b>{money(e,e.gross)}</b>{!parent&&<><small>{t('Platform','المنصة')} {e.fee_pct}% · {money(e,e.commission)}</small><small>{t('Tutor','المعلم')} · {money(e,e.amount_minor)}</small></>}</div>}
 {parent&&e.can_dispute&&<details><summary>{t('Report issue','إبلاغ عن مشكلة')}</summary><form onSubmit={ev=>{ev.preventDefault();void reload(e.booking_id,'disputed',String(new FormData(ev.currentTarget).get('reason')))}}><label>{t('What happened?','ما المشكلة؟')}<textarea required minLength={5} maxLength={350} name="reason"/></label><button disabled={busy}>{t('Freeze payment','تجميد الدفعة')}</button></form></details>}
 {role==='admin'&&state==='disputed'&&<><button disabled={busy} onClick={()=>reload(e.booking_id,'review')}>{t('Clear dispute','رفع الاعتراض')}</button><button disabled={busy} onClick={()=>{if(confirm(t('Send this lesson price back to the parent?','إرجاع قيمة هذه الحصة لولي الأمر؟')))void reload(e.booking_id,'void')}}>{t('Refund this lesson','استرداد قيمة الحصة')}</button></>}
 {e.report_state&&<small>WhatsApp · {e.report_state}</small>}
 {role==='admin'&&e.report_state==='failed'&&<button onClick={()=>reload(e.booking_id,'retry-report')}>{t('Retry notification','إعادة الإرسال')}</button>}
 </article>})}</section></>
}

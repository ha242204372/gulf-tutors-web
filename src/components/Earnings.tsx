import {useEffect,useState} from 'react'
type Entry={report_state?:string,tutor_name:string,fee_pct:string,booking_id:string,available:boolean,available_at:string,environment:string,state:string,intro_time:string,currency:string,amount_minor:number,teacher_account:string,fund_state:string,gross:number,commission:number,issue?:string,seconds_present:number,can_dispute:boolean,batch_date?:string}
export function Earnings({role,ar}:{role:string,ar:boolean}){
 const [entries,set]=useState<Entry[]>([]),[error,fail]=useState(false),[busy,lock]=useState(false)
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
 useEffect(()=>{void reload()},[role])
 const tutor=role==='tutor',parent=role==='parent'
 const states:Record<string,string>={held:t('Reserved · awaiting 40 minutes together and lesson end','محجوز حتى انتهاء الحصة وحضور ٤٠ دقيقة'),audit:t('Parent review','مراجعة ولي الأمر'),disputed:t('Disputed · frozen','اعتراض · مجمد'),refund_pending:t('Refund pending · manual settlement','استرداد معلق · تسوية يدوية'),released:t('Credited internally','أضيف للرصيد الداخلي'),requested:t('Withdrawal requested','تم طلب السحب'),approved:t('Approved · awaiting batch','معتمد · بانتظار التجميع'),legacy:t('Previous record','سجل سابق')}
 return <section className="space-y-4">
 <div className="flex flex-wrap justify-between items-center"><h2>{parent?t('Paid lesson review','مراجعة الحصص المدفوعة'):t('Lesson settlements','تسويات الحصص')}</h2><button disabled={busy} onClick={()=>reload()}>{t('Refresh','تحديث')}</button></div>
 <p>{parent?t('Report a missed lesson or raise an issue during review. All times are in Riyadh.','أبلغ عن غياب المعلم أو أي مشكلة أثناء المراجعة. التوقيت حسب الرياض.'):t('SAR 200 minimum per tutor. Approved requests are grouped on Thursdays. No bank transfers are sent here.','الحد الأدنى ٢٠٠ ريال. تجمع الطلبات المعتمدة الخميس دون تحويل بنكي.')}</p>
 {error&&<p role="alert">{t('Could not update. Refresh and retry.','تعذّر التحديث.')}</p>}
 {tutor&&['live','test'].map(env=>{
 const ready=entries.filter(e=>e.environment===env&&e.currency==='SAR'&&e.available&&e.state==='review')
 const total=ready.reduce((n,e)=>n+e.amount_minor,0)
 return ready.length>0&&<article className="paymentrow" key={env}><b>{env} · {t('Available','متاح')} SAR {(total/100).toFixed(2)}</b><button disabled={busy||total<20000} onClick={()=>reload(ready[0].booking_id,'requested')}>{t('Request full balance','طلب الرصيد الكامل')}</button></article>
 })}
 {!entries.length&&<p>{t('No paid lessons yet.','لا توجد حصص مدفوعة.')}</p>}
 {entries.map(e=>{
 const state=e.fund_state==='released'&&!parent&&e.state!=='review'?e.state:e.fund_state
 return <article key={e.booking_id} className="paymentrow"><div><b>{date(e.intro_time)} · {e.tutor_name}</b>
 <small>{e.environment} · {e.booking_id.slice(0,8)} · {Math.floor(e.seconds_present/60)} min</small>
 <p>{!state||state==='legacy'?states.legacy+' · '+e.state:e.batch_date?t('Queued · no transfer','قيد الانتظار')+' '+String(e.batch_date).slice(0,10):states[state]}</p>
 {state==='audit'&&<small>{t('Review until','المراجعة حتى')} {date(e.available_at)}</small>}
 {e.issue&&<p dir="auto">{e.issue}</p>}</div>
 {!!e.gross&&<div><b>{money(e,e.gross)}</b>{!parent&&<><small>{t('Platform','المنصة')} {e.fee_pct}% · {money(e,e.commission)}</small><small>{t('Tutor','المعلم')} · {money(e,e.amount_minor)}</small></>}</div>}
 {parent&&e.can_dispute&&<details><summary>{t('Report issue','إبلاغ عن مشكلة')}</summary><form onSubmit={ev=>{ev.preventDefault();void reload(e.booking_id,'disputed',String(new FormData(ev.currentTarget).get('reason')))}}><label>{t('What happened?','ما المشكلة؟')}<textarea required minLength={5} maxLength={350} name="reason"/></label><button disabled={busy}>{t('Freeze payment','تجميد الدفعة')}</button></form></details>}
 {role==='admin'&&state==='requested'&&<button disabled={busy} onClick={()=>reload(e.booking_id,'approved')}>{t('Approve request','اعتماد الطلب')}</button>}
 {role==='admin'&&state==='disputed'&&<><button disabled={busy} onClick={()=>reload(e.booking_id,'review')}>{t('Clear dispute','رفع الاعتراض')}</button><button disabled={busy} onClick={()=>reload(e.booking_id,'void')}>{t('Queue full refund','طلب الاسترداد الكامل')}</button></>}
 {e.report_state&&<small>WhatsApp · {e.report_state}</small>}
 {role==='admin'&&e.report_state==='failed'&&<button onClick={()=>reload(e.booking_id,'retry-report')}>{t('Retry notification','إعادة الإرسال')}</button>}
 </article>})}</section>
}

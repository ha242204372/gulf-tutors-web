import {Intro} from './Materials'
import {Planner} from './Planner'
import {useState,useEffect} from 'react'
import {useApp} from '../context/AppContext'
import type {Tutor} from '../data/tutors'
import {Modal} from './Modal'
type Slot={starts_at:string,slug?:string}
// `order` books with that paid package, `booked` runs after a successful booking.
export function Calendar({tutor,order,booked}:{tutor?:Tutor,order?:string,booked?:()=>void}){
 const {language,t,currency}=useApp()
 const tr=(en:string,ar:string)=>language==='ar'?ar:en
 const [zone,z]=useState(currency==='SAR'?'Riyadh':'Dubai'),[slots,set]=useState<Slot[]>([]),[message,say]=useState(''),[busy,wait]=useState(false),[role,roleSet]=useState('')
 const [orderId,setOrder]=useState(order||'')
 const [students,setStudents]=useState<{id:string,nickname:string}[]>([])
 const [orders,credits]=useState<{grade?:string,curriculum?:string,id:string,name_en:string,name_ar:string,used:number,lesson_count:number,environment:string}[]>([])
 const [selected,choose]=useState('')
 const format=(date:string,opts:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat(language==='ar'?'ar-EG':'en-GB',{...opts,timeZone:'Asia/'+zone}).format(new Date(date))
 async function refresh(){
  const r=await fetch('/api/calendar')
  if(!r.ok)throw Error()
  const data=await r.json()
  if(tutor&&data.role==='parent'){
   const response=await fetch('/api/workspace')
   const info=await response.json();setStudents(info.learners||[])
   credits(info.orders.filter((o:{held:boolean,offer_id?:string,slug?:string,environment:string,status:string,lesson_count:number,used:number})=>!o.held&&o.environment===info.mode&&(!o.offer_id||o.slug===tutor.id)&&o.status==='paid'&&o.lesson_count>o.used))
  }
  roleSet(data.role)
  set(tutor?data.slots.filter((v:Slot)=>v.slug===tutor.id):data.mine)
 }
 useEffect(()=>{refresh().catch(()=>say(tr('Calendar unavailable','التقويم غير متاح')))},[])
 async function action(payload:object){
  wait(true)
  try{
   const r=await fetch('/api/calendar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
   if(!r.ok){say(tr('Time unavailable. Refresh and try a different slot.','الموعد غير متاح. اختر موعداً آخر.'));return}
   say(tutor?tr('Booked. See your dashboard.','تم الحجز. راجع مساحتي.'):tr('Availability updated','تم تحديث المواعيد'))
   await refresh();booked?.()
  }catch{say(tr('Check the calendar before retrying.','تحقق من التقويم قبل إعادة المحاولة.'))}finally{wait(false)}
 }
 if(!tutor)return <Planner {...{slots,zone,z,action,message,busy}} ar={language==="ar"}/>
 return <Planner slots={slots} zone={zone} z={z} message={message} ar={language==='ar'} title={tr('Book a lesson','حجز حصة')} detail={(_,times)=>{
 const slot=times.includes(selected)?selected:times[0]
 return <><div className="pl-options">{times.map(v=><button type="button" key={v} aria-pressed={slot===v} onClick={()=>choose(v)}>{format(v,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}</button>)}</div>
 {!slot?<p>{tr('No times available. Choose a marked date.','اختر يوماً عليه نقطة.')}</p>:role!=='parent'?<p>{tr('Sign in as a parent to reserve a time.','سجل الدخول كولي أمر للحجز.')}</p>:
 <form className="pl-reserve" onSubmit={e=>{e.preventDefault();void action({...Object.fromEntries(new FormData(e.currentTarget)),action:'book',slug:tutor.id,slot})}}>
  {students.length>0&&<label>{tr('Student','الطالب')}<select name="learner" required defaultValue=""><option value="" disabled>{tr('Choose student','اختر الطالب')}</option>{students.map(s=><option key={s.id} value={s.id}>{s.nickname}</option>)}</select></label>}
 {tutor&&role==='parent'&&<>{order?<input type="hidden" name="order" value={order}/>:orders.length>0&&<label>{tr('Booking type','نوع الحجز')}<select name="order" value={orderId} onChange={e=>{setOrder(e.target.value);const form=e.currentTarget.form!,option=e.currentTarget.selectedOptions[0];for(const key of ['grade','curriculum']){const field=form.elements.namedItem(key) as HTMLSelectElement;const value=option.dataset[key];if(value)field.value=value;field.style.pointerEvents=value?'none':''}}}><option value="">{tr('Free assessment','تقييم مجاني')}</option>{orders.map(o=><option data-grade={o.grade} data-curriculum={o.curriculum} key={o.id} value={o.id}>{o.environment} · {language==='ar'?o.name_ar:o.name_en} · {o.lesson_count-o.used}</option>)}</select></label>}<label>{t.finder.grade}<select required name="grade" key={'g'+order} defaultValue={orders.find(o=>o.id===order)?.grade}>{tutor.grades.map(g=><option key={g} value={g}>{t.grades[g]}</option>)}</select></label><label>{t.finder.curriculum}<select name="curriculum" key={'c'+order} defaultValue={orders.find(o=>o.id===order)?.curriculum}>{tutor.curricula.map(g=><option key={g} value={g}>{t.curricula[g]}</option>)}</select></label></>}
 {orders.filter(o=>o.id===orderId).map(o=><label key={slot+o.id}>{tr('Weekly lessons','حصص أسبوعية')}<select name="weeks">{Array.from({length:Math.min(8,o.lesson_count-o.used)},(_,i)=>i+1).filter(n=>Array.from({length:n},(_,i)=>slots.some(s=>Date.parse(s.starts_at)===Date.parse(slot)+i*604800000)).every(Boolean)).map(n=><option key={n} value={n}>{n} · {n} {tr('credits','حصص')}</option>)}</select></label>)}
 <button type="submit" disabled={busy}>{tr('Confirm booking','تأكيد الحجز')}</button></form>}</>
 }}/>

}
export function Profile({tutor,sample,booking=false}:{tutor:Tutor,sample:boolean,booking?:boolean}){
 const [show,toggle]=useState(false)
 const {language,t,currency}=useApp()
 const ar=language==='ar'
 const price=currency==='SAR'?tutor.monthlyFromSar:tutor.monthlyFromAed
 const chip='rounded-full bg-[var(--vz-surface-2)] px-3 py-1 text-xs font-medium text-[var(--vz-text)]'
 const group=(title:string,items:string[])=>items.length?<div className="grid gap-2"><h4 className="text-xs font-bold uppercase tracking-wider text-[var(--vz-text-2)]">{title}</h4><div className="flex flex-wrap gap-2">{items.map((x,i)=><span key={i} className={chip}>{x}</span>)}</div></div>:null
 return <>{booking?<button type="button" className="rounded-2xl bg-[var(--vz-accent)] px-3 py-2.5 text-sm font-semibold text-[var(--vz-accent-text)] hover:bg-[var(--vz-accent-hover)]" onClick={()=>toggle(true)}>{t.tutors.book}</button>:<button className="mt-4 text-start text-sm font-bold text-[var(--vz-accent)] underline underline-offset-4" onClick={()=>toggle(true)}>{ar?'الملف الشخصي والمواعيد':'Profile & availability'} ↗</button>}
 <Modal wide open={show} onClose={()=>toggle(false)} title={tutor.name[language]}>
 <div className="mq-profile grid gap-6 text-start md:grid-cols-[minmax(0,1fr)_300px]">
  <div className="grid gap-6">
   <header className="grid gap-4 rounded-2xl border border-[var(--vz-border)] bg-[var(--vz-surface-2)] p-5 sm:flex sm:items-center">
    <b className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full text-2xl font-bold text-white ring-4 ring-[var(--vz-surface)]" style={{background:tutor.accent}} aria-hidden="true">{tutor.initials}</b>
    <div className="grid gap-1">
     <h3 className="text-xl font-bold text-[var(--vz-text)]">{tutor.name[language]}</h3>
     <p className="text-sm text-[var(--vz-text-2)]">{tutor.origin[language]} · {t.tutors.languages}: {tutor.languages[language]}</p>
     <div className="mt-1 flex flex-wrap gap-2 text-sm">
      {!sample&&<span className="font-semibold text-[var(--vz-accent)]">{tutor.rating?.count?'★ '+tutor.rating.average+' / 5 · '+tutor.rating.count+(ar?' تقييمات حصص موثقة':' verified lesson ratings'):ar?'لا تقييمات بعد':'No ratings yet'}</span>}
      <span className="rounded-full bg-[var(--vz-accent)]/10 px-2.5 py-0.5 text-xs font-semibold text-[var(--vz-accent)]">{sample?(ar?'ملف تجريبي':'Sample profile'):t.tutors.verified}</span>
      {tutor.gender==='female'&&<span className={chip}>{t.tutors.female}</span>}
     </div>
    </div>
   </header>

   {!sample&&tutor.video_id&&<Intro id={tutor.video_id} ar={ar}/>}{!sample&&!tutor.video_id&&tutor.intro_file&&<video controls playsInline preload="none" aria-label={ar?'مقدمة المعلم':'Tutor introduction'} className="w-full rounded-xl" src={'/intros/'+tutor.intro_file}/>}

   <section className="grid gap-3">
    <h3 className="text-lg font-bold text-[var(--vz-text)]">{ar?'نبذة':'About'}</h3>
    {sample?<p className="text-[var(--vz-text-2)]">{ar?'ملف تجريبي · غير متاح للحجز المباشر':'Illustrative profile · No live calendar'}</p>:<>
     <p className="leading-7 text-[var(--vz-text-2)]">{tutor.bio}</p>
     <p className="text-sm font-semibold text-[var(--vz-text)]">{tutor.experience} {ar?'سنوات خبرة':'years of teaching experience'}</p>
    </>}
    <p className="text-sm font-medium leading-6 text-[var(--vz-text)]">{tutor.result[language]}</p>
   </section>

   <section className="grid gap-4">
    <h3 className="text-lg font-bold text-[var(--vz-text)]">{ar?'المناهج والمواد':'Curricula and subjects'}</h3>
    {group(ar?'المناهج':'Curricula',tutor.curricula.map(v=>t.curricula[v]))}
    {group(ar?'المواد':'Subjects',tutor.subjects.map(v=>t.subjects[v]))}
    {group(ar?'الصفوف':'Grades',tutor.grades.map(v=>t.grades[v]))}
   </section>

   {!sample&&!!tutor.comments?.length&&<section className="grid gap-3">
    <h3 className="text-lg font-bold text-[var(--vz-text)]">{ar?'آراء أولياء الأمور':'Parent reviews'}</h3>
    {tutor.comments.map((text,i)=><blockquote className="rounded-xl border border-[var(--vz-border)] bg-[var(--vz-surface-2)] p-4 text-[var(--vz-text)] break-words" key={i} dir="auto">{text}</blockquote>)}
   </section>}
  </div>

  <aside className="grid h-fit gap-4 rounded-2xl border border-[var(--vz-border)] bg-[var(--vz-surface)] p-5 md:sticky md:top-4 shadow-[var(--vz-shadow)]">
   <div>
    <small className="block text-xs font-semibold text-[var(--vz-text-2)]">{t.tutors.from}</small>
    <b className="text-2xl font-extrabold text-[var(--vz-text)]">{currency} {price}</b>
    <small className="block text-xs text-[var(--vz-text-2)]">{ar?'شهرياً':'per month'}</small>
   </div>
   {sample?<p className="text-sm text-[var(--vz-text-2)]">{ar?'هذا ملف تجريبي. اطلب تقييماً من الصفحة الرئيسية للحصول على معلم مطابق.':'This is a sample. Request an assessment to get a matched tutor.'}</p>:
    <a href="#profile-calendar" className="rounded-2xl bg-[var(--vz-accent)] px-4 py-3 text-center text-sm font-semibold text-[var(--vz-accent-text)] hover:bg-[var(--vz-accent-hover)]">{ar?'اختر موعداً':'Choose a time'}</a>}
  </aside>

  {!sample&&<div id="profile-calendar" className="md:col-span-2"><Calendar tutor={tutor}/></div>}
 </div>
 </Modal></>
}

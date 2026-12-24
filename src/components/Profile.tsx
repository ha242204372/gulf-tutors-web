import {Intro} from './Materials'
import {Planner} from './Planner'
import {useState,useEffect} from 'react'
import {useApp} from '../context/AppContext'
import type {Tutor} from '../data/tutors'
import {Modal} from './Modal'
type Slot={starts_at:string,slug?:string}
export function Calendar({tutor}:{tutor?:Tutor}){
 const {language,t,currency}=useApp()
 const tr=(en:string,ar:string)=>language==='ar'?ar:en
 const [zone,z]=useState(currency==='SAR'?'Riyadh':'Dubai'),[slots,set]=useState<Slot[]>([]),[message,say]=useState(''),[busy,wait]=useState(false),[role,roleSet]=useState('')
 const [orderId,setOrder]=useState('')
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
   await refresh()
  }catch{say(tr('Check the calendar before retrying.','تحقق من التقويم قبل إعادة المحاولة.'))}finally{wait(false)}
 }
 if(!tutor)return <Planner {...{slots,zone,z,action,message,busy}} ar={language==="ar"}/>
 return <Planner slots={slots} zone={zone} z={z} message={message} ar={language==='ar'} title={tr('Book a lesson','حجز حصة')} detail={(_,times)=>{
 const slot=times.includes(selected)?selected:times[0]
 return <><div className="pl-options">{times.map(v=><button type="button" key={v} aria-pressed={slot===v} onClick={()=>choose(v)}>{format(v,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}</button>)}</div>
 {!slot?<p>{tr('No times available. Choose a marked date.','اختر يوماً عليه نقطة.')}</p>:role!=='parent'?<p>{tr('Sign in as a parent to reserve a time.','سجل الدخول كولي أمر للحجز.')}</p>:
 <form className="pl-reserve" onSubmit={e=>{e.preventDefault();void action({...Object.fromEntries(new FormData(e.currentTarget)),action:'book',slug:tutor.id,slot})}}>
  {students.length>0&&<label>{tr('Student','الطالب')}<select name="learner" required defaultValue=""><option value="" disabled>{tr('Choose student','اختر الطالب')}</option>{students.map(s=><option key={s.id} value={s.id}>{s.nickname}</option>)}</select></label>}
 {tutor&&role==='parent'&&<>{orders.length>0&&<label>{tr('Booking type','نوع الحجز')}<select name="order" value={orderId} onChange={e=>{setOrder(e.target.value);const form=e.currentTarget.form!,option=e.currentTarget.selectedOptions[0];for(const key of ['grade','curriculum']){const field=form.elements.namedItem(key) as HTMLSelectElement;const value=option.dataset[key];if(value)field.value=value;field.style.pointerEvents=value?'none':''}}}><option value="">{tr('Free assessment','تقييم مجاني')}</option>{orders.map(o=><option data-grade={o.grade} data-curriculum={o.curriculum} key={o.id} value={o.id}>{o.environment} · {language==='ar'?o.name_ar:o.name_en} · {o.lesson_count-o.used}</option>)}</select></label>}<label>{t.finder.grade}<select required name="grade">{tutor.grades.map(g=><option key={g} value={g}>{t.grades[g]}</option>)}</select></label><label>{t.finder.curriculum}<select name="curriculum">{tutor.curricula.map(g=><option key={g} value={g}>{t.curricula[g]}</option>)}</select></label></>}
 {orders.filter(o=>o.id===orderId).map(o=><label key={slot+o.id}>{tr('Weekly lessons','حصص أسبوعية')}<select name="weeks">{Array.from({length:Math.min(8,o.lesson_count-o.used)},(_,i)=>i+1).filter(n=>Array.from({length:n},(_,i)=>slots.some(s=>Date.parse(s.starts_at)===Date.parse(slot)+i*604800000)).every(Boolean)).map(n=><option key={n} value={n}>{n} · {n} {tr('credits','حصص')}</option>)}</select></label>)}
 <button type="submit" disabled={busy}>{tr('Confirm booking','تأكيد الحجز')}</button></form>}</>
 }}/>

}
export function Profile({tutor,sample,booking=false}:{tutor:Tutor,sample:boolean,booking?:boolean}){
 const [show,toggle]=useState(false)
 const {language,t,currency}=useApp()
 const ar=language==='ar'
 return <>{booking?<button type="button" className="rounded-2xl bg-emerald px-3 py-2.5 text-sm font-semibold text-white" onClick={()=>toggle(true)}>{t.tutors.book}</button>:<button className="mt-4 text-start text-sm font-bold text-emerald underline underline-offset-4" onClick={()=>toggle(true)}>{ar?'عرض الملف والمواعيد':'Profile & availability'} ↗</button>}
 <Modal wide={!sample} open={show} onClose={()=>toggle(false)} title={tutor.name[language]}>
 <div className="mq-profile">
 <div className="rounded-2xl bg-gradient-to-br from-slate-950 via-slate-800 to-teal-900 p-5 text-white shadow-lg">
 <div className="flex items-center gap-4"><b className="rounded-2xl border border-white/30 bg-white/10 p-4 text-xl">{tutor.initials}</b>
 <div><h3 className="font-bold text-lg">{tutor.name[language]}</h3>
 {!sample&&<span className="text-amber-200">{tutor.rating?.count?'★ '+tutor.rating.average+' / 5 · '+tutor.rating.count+(ar?' تقييمات حصص موثقة':' verified lesson ratings'):ar?'لا تقييمات بعد':'No ratings yet'}</span>}</div></div>
 {!sample&&tutor.video_id&&<Intro id={tutor.video_id} ar={ar}/>}{!sample&&!tutor.video_id&&tutor.intro_file&&<video controls playsInline preload="none" aria-label={ar?'مقدمة المعلم':'Tutor introduction'} className="mt-4 w-full rounded-xl" src={'/intros/'+tutor.intro_file}/>}</div><p>{tutor.origin[language]} · {tutor.languages[language]}</p>
 {sample?<strong>{ar?'ملف تجريبي · غير متاح للحجز المباشر':'Illustrative profile · No live calendar'}</strong>:<><p>{tutor.bio}</p><p>{tutor.experience} {ar?'سنوات خبرة':'years of teaching experience'}</p></>}
 <p>{tutor.curricula.map(v=>t.curricula[v]).join(' · ')}</p><p>{tutor.subjects.map(v=>t.subjects[v]).join(' · ')}</p>
 <p>{tutor.grades.map(v=>t.grades[v]).join(' · ')}</p>
 <strong>{t.tutors.from} {currency} {currency==='SAR'?tutor.monthlyFromSar:tutor.monthlyFromAed}</strong></div>
 {!sample&&!!tutor.comments?.length&&<section className="my-4"><h3 className="font-bold">{ar?'آراء أولياء الأمور':'Parent reviews'}</h3>{tutor.comments.map((text,i)=><blockquote className="my-2 rounded-xl bg-slate-50 p-4 text-slate-800 break-words" key={i} dir="auto">{text}</blockquote>)}</section>}
 {!sample&&<Calendar tutor={tutor}/>}</Modal></>
}

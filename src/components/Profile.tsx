import {Intro} from './Materials'
import {CalendarX2,CircleCheck} from 'lucide-react'
import {Planner,slotRange} from './Planner'
import {holdBooking,takeBooking} from '../lib/pendingBooking'
import {useState,useEffect} from 'react'
import {useApp} from '../context/AppContext'
import {vettingSteps,type Tutor} from '../data/tutors'
import {Modal} from './Modal'
import {SampleCalendar} from './SampleCalendar'
type Slot={starts_at:string,slug?:string}
type Order={grade?:string,curriculum?:string,id:string,name_en:string,name_ar:string,used:number,lesson_count:number,environment:string}
// tutor: a parent books with this tutor. Without it, a tutor manages their own times.
// order books with that paid package only. booked runs after a successful booking.
// free: opened from a "free assessment" button, so paid lessons are offered but not preselected.
export function Calendar({tutor,order,booked,free=false,start,onRequest}:{tutor?:Tutor,order?:string,booked?:()=>void,free?:boolean,start?:string,onRequest?:()=>void}){
 const {language,t,currency,finder}=useApp()
 const ar=language==='ar',tr=(en:string,arab:string)=>ar?arab:en
 const [zone,z]=useState(currency==='SAR'?'Riyadh':'Dubai'),[slots,set]=useState<Slot[]>([]),[taken,setTaken]=useState<Slot[]>([]),[message,say]=useState(''),[busy,wait]=useState(false),[role,roleSet]=useState(''),[state,setState]=useState<'loading'|'ready'|'error'>('loading')
 const [students,setStudents]=useState<{id:string,nickname:string}[]>([]),[orders,credits]=useState<Order[]>([])
 const [picked,choose]=useState(start||''),[student,setStudent]=useState(''),[type,setType]=useState<string>(),[gradePick,setGrade]=useState(''),[curriculumPick,setCurriculum]=useState(''),[weeksPick,setWeeks]=useState(1)
 const [done,finish]=useState<{time:string,weeks:number,paid:boolean}>()
 async function refresh(){
  const r=await fetch('/api/calendar'+(tutor?'?slug='+encodeURIComponent(tutor.id):''))
  if(!r.ok)throw Error()
  const data=await r.json()
  if(tutor&&data.role==='parent'){
   const response=await fetch('/api/workspace')
   if(!response.ok)throw Error()
   const info=await response.json();setStudents(info.learners||[])
   credits(info.orders.filter((o:{held:boolean,offer_id?:string,slug?:string,environment:string,status:string,lesson_count:number,used:number})=>!o.held&&o.environment===info.mode&&(!o.offer_id||o.slug===tutor.id)&&o.status==='paid'&&o.lesson_count>o.used))
  }
  roleSet(data.role||'');set(tutor?data.slots:data.mine);setTaken(tutor?data.booked:data.mineBooked);setState('ready')
 }
 useEffect(()=>{
  const load=()=>{refresh().catch(()=>setState('error'))}
  load();window.addEventListener('session-change',load)
  return()=>window.removeEventListener('session-change',load)
 },[])
 async function send(payload:object){
  wait(true);say('')
  try{
   const r=await fetch('/api/calendar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
   await refresh().catch(()=>{})
   if(r.ok)return true
   const code=r.ok?'':(await r.json().catch(()=>null))?.code
   if(code==='assessed'){say(tr('This student already has a free assessment with this tutor. Choose another tutor, or buy a package to go on with this one.','لدى هذا الطالب تقييم مجاني مع هذا المعلم. اختر معلماً آخر، أو اشترِ باقة للمتابعة معه.'));return false}
   say(r.status===409?tutor?tr('That time was just taken. Please choose another one.','تم حجز هذا الموعد للتو. اختر موعداً آخر.'):tr('That time was just booked, so it cannot be closed.','تم حجز هذا الموعد للتو ولا يمكن إغلاقه.'):
    r.status===401?tr('Please sign in again.','يرجى تسجيل الدخول مجدداً.'):tr('This could not be saved. Refresh the page and try again.','تعذر الحفظ. حدّث الصفحة وحاول مجدداً.'))
  }catch{say(tr('No connection. Check your lessons before trying again.','لا يوجد اتصال. راجع حصصك قبل المحاولة مجدداً.'))}finally{wait(false)}
  return false
 }
 if(state==='loading')return <p role="status">{tr('Loading times…','جارٍ تحميل المواعيد…')}</p>
 if(state==='error')return <p role="alert">{tr('The calendar could not be loaded. Refresh the page.','تعذر تحميل التقويم. حدّث الصفحة.')}</p>
 if(!tutor)return <Planner {...{slots,taken,zone,z,message,busy,ar}} action={async p=>{await send(p)}}/>
 const name=tutor.name[language]
 const spoken=(time:string)=>new Intl.DateTimeFormat(ar?'ar-EG':'en-GB',{weekday:'long',day:'numeric',month:'long',timeZone:'Asia/'+zone}).format(new Date(time))
 const place=zone==='Dubai'?tr('Dubai time','بتوقيت دبي'):tr('Riyadh time','بتوقيت الرياض')
 const when=(time:string)=>spoken(time)+' · '+slotRange(time,zone)+' · '+place
 if(done)return <div className="planner pl-panel" role="status"><CircleCheck size={40}/><strong>{done.paid?tr('Lesson booked','تم حجز الحصة'):tr('Free assessment booked','تم حجز التقييم المجاني')}</strong>
  <p>{name}<br/>{when(done.time)}{done.weeks>1&&<><br/>{tr('Every week for '+done.weeks+' weeks','كل أسبوع لمدة '+done.weeks+' أسابيع')}</>}</p>
  <p>{tr('The tutor starts the class. Join it from your Lessons page at that time.','المعلم يبدأ الحصة. ادخل إليها من صفحة الحصص في الموعد.')}</p>
  <div><a className="pl-main" href="#dashboard/bookings">{tr('See my bookings','عرض حجوزاتي')}</a><button type="button" onClick={()=>{finish(undefined);choose('')}}>{tr('Book another time','حجز موعد آخر')}</button></div></div>
 if(!slots.length)return <div className="planner pl-panel"><CalendarX2 size={40}/><strong>{taken.length?tr('All times are booked','كل المواعيد محجوزة'):tr('No open times yet','لا مواعيد متاحة بعد')}</strong>
  <p>{taken.length?tr(name+' has no free times left right now.','لا توجد مواعيد متبقية لدى '+name+' حالياً.'):tr(name+' has not opened any times for booking.','لم يفتح '+name+' أي مواعيد للحجز.')}{onRequest&&' '+tr('Send a request and we will arrange a time with you.','أرسل طلباً وسننسق معك موعداً.')}</p>
  {onRequest&&<div><button type="button" className="pl-main" onClick={onRequest}>{tr('Request a time','اطلب موعداً')}</button></div>}</div>
 const same=(a:string,b:string)=>Date.parse(a)===Date.parse(b)
 const slot=slots.find(s=>same(s.starts_at,picked||'1970-01-01'))?.starts_at
 const chosen=orders.find(o=>o.id===(order??type??(free?'':orders[0]?.id)))
 const only=(list:string[],value?:string)=>value&&list.includes(value)?value:list.length===1?list[0]:''
 const grade=chosen?.grade||gradePick||only(tutor.grades,finder.grade),curriculum=chosen?.curriculum||curriculumPick||only(tutor.curricula,finder.curriculum)
 // A weekly repeat is offered only as far as the same time is open each week.
 const repeats=chosen&&slot?Array.from({length:Math.min(8,chosen.lesson_count-chosen.used)},(_,i)=>i+1).filter(n=>Array.from({length:n},(_,i)=>slots.some(s=>Date.parse(s.starts_at)===Date.parse(slot)+i*604800000)).every(Boolean)):[1]
 const weeks=repeats.includes(weeksPick)?weeksPick:1
 async function book(){
  if(!slot||(order&&!chosen))return
  if(await send({action:'book',slug:tutor!.id,slot,grade,curriculum,weeks,...(student&&{learner:student}),...(chosen&&{order:chosen.id})}))finish({time:slot,weeks,paid:!!chosen});else return
  booked?.()
 }
 const foot=!slot?<p>{tr('Choose a day, then a time.','اختر اليوم ثم الوقت.')}</p>:<form className="pl-reserve" onSubmit={e=>{e.preventDefault();void book()}}>
  <div className="pl-sum"><small>{tr('Your time','موعدك')}</small><b>{when(slot)}</b></div>
  {role==='parent'?<>{students.length>0&&<label>{tr('Student','الطالب')}<select required value={student} onChange={e=>setStudent(e.target.value)}><option value="" disabled>{tr('Choose student','اختر الطالب')}</option>{students.map(s=><option key={s.id} value={s.id}>{s.nickname}</option>)}</select></label>}
  <label>{t.finder.grade}<select required disabled={!!chosen?.grade} value={grade} onChange={e=>setGrade(e.target.value)}><option value="" disabled>{tr('Choose grade','اختر الصف')}</option>{tutor.grades.map(g=><option key={g} value={g}>{t.grades[g]}</option>)}</select></label>
  <label>{t.finder.curriculum}<select required disabled={!!chosen?.curriculum} value={curriculum} onChange={e=>setCurriculum(e.target.value)}><option value="" disabled>{tr('Choose curriculum','اختر المنهج')}</option>{tutor.curricula.map(g=><option key={g} value={g}>{t.curricula[g]}</option>)}</select></label>
  {!order&&orders.length>0&&<label>{tr('Booking type','نوع الحجز')}<select value={chosen?.id||''} onChange={e=>setType(e.target.value)}>{orders.map(o=><option key={o.id} value={o.id}>{ar?o.name_ar:o.name_en} · {o.lesson_count-o.used} {tr('lessons left','حصص متبقية')}{o.environment==='test'?' · test':''}</option>)}<option value="">{tr('Free assessment','تقييم مجاني')}</option></select></label>}
  {repeats.length>1&&<label>{tr('Repeat','التكرار')}<select value={weeks} onChange={e=>setWeeks(+e.target.value)}>{repeats.map(n=><option key={n} value={n}>{n===1?tr('One lesson','حصة واحدة'):tr('Weekly, '+n+' lessons','أسبوعياً، '+n+' حصص')}</option>)}</select></label>}
  <button type="submit" className="pl-main" disabled={busy||!!order&&!chosen}>{busy?tr('Booking…','جارٍ الحجز…'):chosen?tr('Book lesson','احجز الحصة'):tr('Book free assessment','احجز التقييم المجاني')}</button></>:
  role?<p>{tr('Only a parent account can book a time.','الحجز متاح لحساب ولي الأمر فقط.')}</p>:
  <button type="button" className="pl-main" onClick={()=>{holdBooking(tutor.id,slot);window.dispatchEvent(new Event('booking-sign-in'));window.dispatchEvent(new Event('account-open'))}}>{tr('Sign in to book this time','سجل الدخول لحجز هذا الموعد')}</button>}
 </form>
 return <Planner {...{slots,taken,zone,z,message,busy,ar,foot}} value={slot} onPick={choose}/>
}
export function Profile({tutor,sample,booking=false,onRequest}:{tutor:Tutor,sample:boolean,booking?:boolean,onRequest?:(time?:string)=>void}){
 const [show,toggle]=useState(false),[start,resume]=useState<string>()
 // After sign-in, open again on the time that was picked before it. The dialog closes while signing in.
 useEffect(()=>{
  const back=()=>{const time=booking&&takeBooking(tutor.id);if(time){resume(time);toggle(true)}},hide=()=>toggle(false)
  back();window.addEventListener('session-change',back);window.addEventListener('booking-sign-in',hide)
  return()=>{window.removeEventListener('session-change',back);window.removeEventListener('booking-sign-in',hide)}
 },[booking,tutor.id])
 const request=onRequest&&((time?:string)=>{toggle(false);onRequest(time)})
 const {language,t,currency}=useApp()
 const ar=language==='ar'
 const price=currency==='SAR'?tutor.monthlyFromSar:tutor.monthlyFromAed
 const chip='rounded-full border border-[var(--vz-border)] bg-[var(--vz-surface)] px-3 py-1 text-xs font-medium text-[var(--vz-text)]'
 const group=(title:string,items:string[])=>items.length?<div className="grid gap-2"><h4 className="text-xs font-bold uppercase tracking-wider text-[var(--vz-text-2)]">{title}</h4><div className="flex flex-wrap gap-2">{items.map((x,i)=><span key={i} className={chip}>{x}</span>)}</div></div>:null
 return <>{booking?<button type="button" className="rounded-2xl bg-[var(--vz-accent)] px-3 py-2.5 text-sm font-semibold text-[var(--vz-accent-text)] hover:bg-[var(--vz-accent-hover)]" onClick={()=>toggle(true)}>{t.tutors.book}</button>:<button className="mt-4 inline-flex min-h-11 items-center px-2 text-start text-sm font-bold text-[var(--vz-accent-2)] underline underline-offset-4" onClick={()=>toggle(true)}>{ar?'الملف الشخصي والمواعيد':'Profile & availability'} ↗</button>}
 <Modal wide open={show} onClose={()=>toggle(false)} title={booking?t.tutors.book:tutor.name[language]}>
 {booking?<>
  <header className="flex items-center gap-3 text-start">
   <b className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white" style={{background:tutor.accent}} aria-hidden="true">{tutor.initials}</b>
   <div><h3 className="text-lg font-bold text-[var(--vz-text)]">{tutor.name[language]}</h3>
   <p className="text-sm text-[var(--vz-text-2)]">{[...tutor.curricula.map(v=>t.curricula[v]),...tutor.subjects.map(v=>t.subjects[v])].join(' · ')}</p></div>
  </header>
  {tutor.preview?<div className="mt-4"><SampleCalendar onRequest={time=>request?.(time)}/></div>:<Calendar key={start} tutor={tutor} free start={start} onRequest={()=>request?.()}/>}</>:
 <div className="mq-profile grid gap-6 text-start md:grid-cols-[minmax(0,1fr)_300px]">
  <div className="grid gap-6">
   <header className="grid gap-4 rounded-2xl border border-[var(--vz-border)] bg-[var(--vz-surface)] p-5 sm:flex sm:items-center">
    <b className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full text-2xl font-bold text-white ring-4 ring-[var(--vz-surface)]" style={{background:tutor.accent}} aria-hidden="true">{tutor.initials}</b>
    <div className="grid gap-1">
     <h3 className="text-xl font-bold text-[var(--vz-text)]">{tutor.name[language]}</h3>
     <p className="text-sm text-[var(--vz-text-2)]">{tutor.origin[language]} · {t.tutors.languages}: {tutor.languages[language]}</p>
     <div className="mt-1 flex flex-wrap gap-2 text-sm">
      <span className="font-semibold text-[var(--vz-accent-2)]">{tutor.rating?.count?'★ '+tutor.rating.average+' / 5 · '+tutor.rating.count+(ar?' تقييمات حصص موثقة':' verified lesson ratings'):ar?'لا تقييمات بعد':'No ratings yet'}</span>
      <span className="rounded-full bg-[var(--vz-surface-2)] px-2.5 py-0.5 text-xs font-semibold text-[var(--vz-accent-2)]">{sample?(ar?'ملف تجريبي':'Sample profile'):tutor.checks?.length?t.vetting.passed.replace('{n}',String(tutor.checks.length)):t.vetting.reviewed}</span>
      {tutor.gender==='female'&&<span className={chip}>{t.tutors.female}</span>}
     </div>
    </div>
   </header>

   {tutor.video_id&&<Intro id={tutor.video_id} ar={ar}/>}{!tutor.video_id&&tutor.intro_file&&<video controls playsInline preload="none" aria-label={ar?'مقدمة المعلم':'Tutor introduction'} className="w-full rounded-xl" src={'/intros/'+tutor.intro_file}/>}

   <section className="grid gap-3">
    <h3 className="text-lg font-bold text-[var(--vz-text)]">{ar?'نبذة':'About'}</h3>
    {tutor.preview&&<p className="text-sm font-semibold text-[var(--vz-text)]">{ar?'هذا مثال وليس لمعلم حقيقي. التفاصيل للتوضيح فقط.':'This is a sample, not a real tutor. The details are examples.'}</p>}
    <>
     <p className="leading-7 text-[var(--vz-text-2)]">{ar&&tutor.bioAr||tutor.bio}</p>
     <p className="text-sm font-semibold text-[var(--vz-text)]">{tutor.experience} {ar?'سنوات خبرة':'years of teaching experience'}</p>
    </>
    <p className="text-sm font-medium leading-6 text-[var(--vz-text)]">{tutor.result[language]}</p>
   </section>

   {!sample&&<section className="grid gap-3">
    <h3 className="text-lg font-bold text-[var(--vz-text)]">{t.vetting.heading}</h3>
    <ul className="grid gap-2 sm:grid-cols-2">{vettingSteps.map(k=>{const ok=!!tutor.checks?.includes(k);return <li key={k} className="flex items-center gap-2 text-sm text-[var(--vz-text)]"><span aria-hidden="true" className={'grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold '+(ok?'bg-[var(--vz-highlight)] text-[var(--vz-highlight-text)]':'border border-[var(--vz-border-strong)] text-[var(--vz-text-2)]')}>{ok?'✓':'–'}</span><span>{t.vetting.steps[k].title}{!ok&&<small className="block text-xs text-[var(--vz-text-2)]">{t.vetting.pending}</small>}</span></li>})}</ul>
   </section>}

   <section className="grid gap-4">
    <h3 className="text-lg font-bold text-[var(--vz-text)]">{ar?'المناهج والمواد':'Curricula and subjects'}</h3>
    {group(ar?'المناهج':'Curricula',tutor.curricula.map(v=>t.curricula[v]))}
    {group(ar?'المواد':'Subjects',tutor.subjects.map(v=>t.subjects[v]))}
    {group(ar?'الصفوف':'Grades',tutor.grades.map(v=>t.grades[v]))}
   </section>

   {!!tutor.comments?.length&&<section className="grid gap-3">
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
   <button type="button" onClick={()=>document.getElementById('profile-calendar')?.scrollIntoView({behavior:'smooth'})} className="rounded-2xl bg-[var(--vz-accent)] px-4 py-3 text-center text-sm font-semibold text-[var(--vz-accent-text)] hover:bg-[var(--vz-accent-hover)]">{ar?'اختر موعداً':'Choose a time'}</button>
  </aside>

  <div id="profile-calendar" className="md:col-span-2">{tutor.preview?<SampleCalendar onRequest={time=>request?.(time)}/>:<Calendar tutor={tutor} onRequest={()=>request?.()}/>}</div>
 </div>}
 </Modal></>
}

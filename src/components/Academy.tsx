import {Study,Verify} from './Study'
import {brand} from '../config/brand'
import {Logo} from './Logo'
import {lazy,Suspense,useEffect,useState} from 'react'
import {CalendarDays,Users} from 'lucide-react'
import './academy.css'
import {courseText,Enrol,groupNames,paying,wanted,type Batch,type Learner} from './Enrol'
import {Receipt} from './Receipt'
import {formatMoney} from '../lib/format'
import {useRoute} from '../lib/useRoute'
import type {Session} from './Group'
const Group=lazy(()=>import('./Group'))
type Info={reviews?:{id:string,title:string,amount_halalas:number,environment:string}[],sessions:Session[],orders:{batch_id:string,learner_id:string,needs_review:boolean}[],receipts?:{batch_id:string,learner_id:string,id:string}[],mode:string,early?:number}
type List={rows:Batch[],tutors:{id:string,full_name:string}[]}
export function Academy({ar,role,learners:saved}:{ar:boolean,role?:string,learners:Learner[]}){
 const t=(en:string,a:string)=>ar?a:en
 const [info,group]=useState<Info>(),[room,join]=useState<Session>()
 // Students added while enrolling, until the account data is loaded again.
 const [added,add]=useState<Learner[]>([]),learners=[...saved,...added.filter(a=>!saved.some(l=>l.id===a.id))]
 const [picked,enrol]=useState<{id:string,learner:string}>(),[outcome,result]=useState(()=>paying.read()),[receipt,openReceipt]=useState('')
 // /academy#<invite> opens a private group, /academy#verify/<id> checks a certificate.
 const [invite='',certificate]=useRoute().hash.slice(1).split('/')
 const [data,set]=useState<List>(),[student,pick]=useState(''),[busy,lock]=useState(false),[error,fail]=useState(false)
 const learner=learners.find(l=>l.id===student)?.id||learners[0]?.id
 async function load(){
  const r=await fetch('/api/academy?invite='+encodeURIComponent(invite),{cache:'no-store'})
  if(!r.ok)throw Error()
  const g=await fetch("/api/groups");if(!g.ok)throw Error();group(await g.json());set(await r.json());fail(false)
 }
 useEffect(()=>{const run=()=>load().catch(()=>fail(true));void run();const timer=setInterval(run,20000);return()=>clearInterval(timer)},[role,invite])
 // Back from Moyasar: confirm waiting payments a few times without asking the parent to press anything.
 const waiting=(info?.orders||[]).filter(o=>!o.needs_review).map(o=>o.batch_id+' '+o.learner_id).join()
 useEffect(()=>{
  if(!waiting||role!=='parent'||info?.mode==='demo'||info?.mode==='off')return
  let tries=0,active=true
  const look=async()=>{
   await Promise.allSettled(waiting.split(',').map(v=>{const [id,learner]=v.split(' ');return fetch('/api/course-payment',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,learner,action:'verify'})})}))
   if(!active)return
   await load().catch(()=>{})
   if(active&&++tries<5)timer=setTimeout(look,6000)
  }
  let timer=setTimeout(look,0)
  return()=>{active=false;clearTimeout(timer)}
 },[waiting,role])
 function start(id:string){
  if(role){enrol({id,learner:''});return}
  wanted.save(id);window.dispatchEvent(new Event('account-open'))
 }
 // A visitor pressed Enrol, then signed in: carry on with the same course.
 useEffect(()=>{
  if(!role||!data||!info)return
  const v=wanted.read();wanted.clear()
  if(v&&data.rows.some(b=>b.id===v.id))enrol({id:v.id,learner:''})
 },[role,!!data,!!info])
 const chosen=data?.rows.find(b=>b.id===picked?.id)
 const paid=data?.rows.find(b=>b.id===outcome?.id),who=learners.find(l=>l.id===outcome?.learner)?.nickname
 const joined=!!paid&&paid.mine.includes(outcome!.learner),pending=info?.orders.find(o=>o.batch_id===outcome?.id&&o.learner_id===outcome?.learner)
 useEffect(()=>{if(joined)paying.clear()},[joined])
 async function send(body:object,form?:HTMLFormElement){
  lock(true)
  try{
   const r=await fetch('/api/academy',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,invite})})
   if(!r.ok)throw Error()
   form?.reset();await load()
  }catch{fail(true)}finally{lock(false)}
 }
 const date=(iso:string)=>new Date(iso).toLocaleString(ar?'ar-SA-u-ca-gregory':'en-GB',{timeZone:'Asia/Riyadh',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})
 const day=(iso:string)=>new Date(iso).toLocaleDateString(ar?'ar-SA-u-ca-gregory':'en-GB',{timeZone:'Asia/Riyadh',day:'numeric',month:'short'})
 const time=(iso:string)=>new Date(iso).toLocaleTimeString(ar?'ar-SA':'en-GB',{timeZone:'Asia/Riyadh',hour:'2-digit',minute:'2-digit'})
 const early=t('The Join button appears here when the tutor starts the class.','يظهر زر الانضمام هنا عندما يبدأ المعلم الحصة.')
 if(invite==='verify')return <main className="academy"><Verify key={certificate} id={certificate} ar={ar}/></main>
 return <main className="academy"  dir={ar?'rtl':'ltr'}>
 <div className="ac-wrap">
 <div className="ac-links"><a href="/tutors">{t('Private tutors','معلم خاص')}</a><a href="#jobs">{t('Post a request','اطلب معلماً')}</a></div>
 <div className="ac-brand"><Logo mark className="h-7"/> {t(brand.name.en.toUpperCase()+' ACADEMY','أكاديمية '+brand.name.ar)}</div>
 <h1>{t('Live group courses','دورات جماعية مباشرة')}</h1>
 <p>{t('Learn with a tutor in a small online class. The price covers the full course for one student. All times are Riyadh time.','تعلّم مع معلم في مجموعة صغيرة عبر الإنترنت. السعر يشمل الدورة كاملة لطالب واحد. جميع الأوقات بتوقيت الرياض.')}</p>
 {role!=='admin'&&role!=='tutor'&&<ol className="ac-steps"><li>{t('Press Enrol now and choose the student','اضغط «سجّل الآن» واختر الطالب')}</li><li>{t('Pay the course fee to confirm the seat','ادفع رسوم الدورة لتأكيد المقعد')}</li><li>{t('Join each class from this page','انضم لكل حصة من هذه الصفحة')}</li></ol>}
 {role==='parent'&&outcome&&paid&&info&&<section className="ac-result" role="status">
 {joined?<><h2>✓ {who} {t('is enrolled in','مسجل في')} {courseText(paid,ar).title}</h2><p>{paid.private_group?t('Proposed time: ','الموعد المقترح: ')+date(paid.starts_at):t('First class: ','أول حصة: ')+date(paid.starts_at)+'. '+early}</p></>
 :paid.waiting.includes(outcome.learner)?<h2>{who} {t('is on the waitlist for','في قائمة الانتظار لدورة')} {courseText(paid,ar).title}</h2>
 :pending?.needs_review?<h2>{t('Payment received. We are checking the seat.','تم استلام الدفع. نتحقق من المقعد.')}</h2>
 :pending?<><h2>{t('Checking your payment…','نتحقق من الدفع…')}</h2><p>{t('This can take a minute. If you left without paying, press Continue to payment below.','قد يستغرق ذلك دقيقة. إذا خرجت دون دفع فاضغط «متابعة الدفع» أدناه.')}</p></>
 :<><h2>{t('The payment was not completed','لم يكتمل الدفع')}</h2><p>{t('The student is not enrolled yet. Press Enrol now to try again.','لم يتم تسجيل الطالب بعد. اضغط «سجّل الآن» للمحاولة مجدداً.')}</p></>}
 {!pending&&<button className="ac-quiet" onClick={()=>{paying.clear();result(undefined)}}>{t('Close','إغلاق')}</button>}</section>}
 {role==='admin'&&<details><summary>{t('+ Create a course & batch','إنشاء دورة ومجموعة +')}</summary>
 <form onSubmit={e=>{e.preventDefault();const f=e.currentTarget,d=Object.fromEntries(new FormData(f));void send({...d,action:'publish',price:Number(d.price),weeks:Number(d.weeks),seats:Number(d.seats),start:String(d.start)+':00+03:00'},f)}}>
 <button type="button" onClick={e=>{const form=e.currentTarget.form!;for(const [k,v] of Object.entries({title:'Qudurat Maths Sprint',overview:'Four weekly sessions with timed quantitative practice and a final mock exam.',title_ar:'دورة القدرات الكمي المكثفة',overview_ar:'أربع حصص أسبوعية مع تدريب كمي موقوت واختبار تجريبي نهائي.',price:'349',weeks:'4',seats:'25'}))(form.elements.namedItem(k) as HTMLInputElement).value=v}}>{t('Use Qudurat sprint preset · 25 × SAR 349','استخدم قالب القدرات · ٢٥ × ٣٤٩ ريال')}</button>
 <label>{t('Course title','اسم الدورة')}<input name="title" required minLength={3} maxLength={100}/></label>
 <label>{t('Learning goals','الأهداف')}<input name="overview" required minLength={5} maxLength={600}/></label>
 <label>{t('Course title in Arabic','اسم الدورة بالعربية')}<input name="title_ar" dir="rtl" maxLength={100}/></label>
 <label>{t('Learning goals in Arabic','الأهداف بالعربية')}<input name="overview_ar" dir="rtl" maxLength={600}/></label>
 <label>{t('Verified tutor','معلم موثّق')}<select required name="tutor"><option value="">—</option>{data?.tutors.map(x=><option key={x.id} value={x.id}>{x.full_name}</option>)}</select></label>
 <label>{t('First class · Riyadh','أول حصة · الرياض')}<input type="datetime-local" required name="start"/></label>
 <label>{t('Weeks','أسابيع')}<input type="number" name="weeks" required min={1} max={24} defaultValue={4}/></label>
 <label>{t('Seats','المقاعد')}<input type="number" name="seats" required min={2} max={50} defaultValue={15}/></label>
 <label>{t('Course fee · SAR','السعر بالريال')}<input type="number" name="price" required min={0} max={50000}/></label>
 <button disabled={busy}>{t('Publish course','نشر الدورة')}</button></form></details>}
 {role==='parent'&&learners.length>1&&<label>{t('Student','الطالب')} <select value={learner} onChange={e=>pick(e.target.value)}>{learners.map(x=><option key={x.id} value={x.id}>{x.nickname}</option>)}</select></label>}
 {role&&<Study key={info?.sessions.length} learner={learner} ar={ar}/>}
 {role==='parent'&&learner&&<details className="mt-4"><summary>{t('+ Create a private study group','إنشاء مجموعة دراسة خاصة +')}</summary>
 <p>{t('3–8 students including your child. No tutor or lesson is booked. Share the link privately.','من ٣ إلى ٨ طلاب بمن فيهم طفلك. لم يتم حجز معلم أو حصة. شارك الرابط بشكل خاص.')}</p>
 <form onSubmit={e=>{e.preventDefault();const f=e.currentTarget,d=Object.fromEntries(new FormData(f));const title=d.title==='other'?String(d.title_other||'').trim():String(d.title);if(!title)return;void send({action:'group',title,learner,seats:Number(d.seats),start:String(d.start)+':00+03:00'},f)}}>
 <label>{t('Subject','المادة')}<select name="title">{['IGCSE Maths','Qudurat','STEP English','IB Physics','Arabic'].map(x=><option key={x} value={x}>{ar?groupNames[x]:x}</option>)}<option value="other">{t('Other (please specify)','أخرى (حدد)')}</option></select><input name="title_other" maxLength={120} placeholder={t('Type the course','اكتب المادة')} aria-label={t('Other course','مادة أخرى')}/></label>
 <label>{t('Group size','حجم المجموعة')}<input type="number" name="seats" min={3} max={8} required defaultValue={5}/></label>
 <label>{t('Proposed time · Riyadh','التوقيت المقترح · الرياض')}<input type="datetime-local" required name="start"/></label>
 <button disabled={busy}>{t('Create invite link','إنشاء رابط الدعوة')}</button></form></details>}
 {role==='admin'&&!!info?.reviews?.length&&<p><a href="#dashboard/finance">{info.reviews.length} {t('course payments need review','مدفوعات دورات بحاجة للمراجعة')} ↗</a></p>}
 {room&&<Suspense fallback="…"><Group ar={ar} session={room} done={()=>{join(undefined);void load().catch(()=>fail(true))}}/></Suspense>}
 {info?.sessions.some(s=>s.teacher||s.learner_id===learner)&&<details open><summary>{t('My group sessions','حصصي الجماعية')}</summary>
 {info.sessions.filter(s=>s.teacher||s.learner_id===learner).map(s=><div key={s.id} className="ac-session"><b>{s.title}</b><span>{date(s.starts_at)}</span>
 {s.joined_at&&<span>{t('Present','حاضر')} · {Math.floor(s.seconds_present/60)}m {s.seconds_present%60}s</span>}
 {s.available&&(s.teacher||s.started_at)?<button onClick={()=>join(s)}>{s.teacher?s.started_at?t('Back to class','العودة إلى الحصة'):t('Start class','ابدأ الحصة'):t('Join class','انضم للحصة')}</button>:s.available?<span>{t('Waiting for the tutor to start','بانتظار أن يبدأ المعلم')}</span>:<span>{s.ended?t('Ended','انتهت'):t('Outside join window','خارج وقت الدخول')}</span>}</div>)}</details>}
 {error&&<p role="alert">{t('Could not update. Check your details and refresh.','تعذر التحديث، تحقق من البيانات وأعد المحاولة.')}</p>}
 {!data&&!error&&<p>…</p>}
 {data&&!data.rows.length&&<p>{t('No upcoming groups yet.','لا توجد مجموعات قادمة حالياً.')}</p>}
 <div className="ac-grid">{data?.rows.map(b=>{
 const full=Number(b.remaining)<=0,open=!b.closed&&Date.parse(b.starts_at)>Date.now(),price=b.price_sar?formatMoney(b.price_sar,'SAR',ar?'ar':'en'):t('Free','مجاني'),text=courseText(b,ar)
 const order=(id:string)=>info?.orders.find(o=>o.batch_id===b.id&&o.learner_id===id)
 const mine=learners.filter(l=>b.mine.includes(l.id)||b.holds?.[l.id]||b.waiting.includes(l.id)||order(l.id))
 return <article key={b.id}>
 <div className="ac-meta"><span>{b.private_group?t('Private group','مجموعة خاصة'):b.lessons+' '+t('weekly live classes','حصص مباشرة أسبوعية')}</span><Users size={18}/> {full?t('Full','مكتمل'):t(Number(b.remaining)===1?'1 seat left':b.remaining+' seats left','المقاعد المتبقية: '+b.remaining)}</div>
 <h2 dir="auto">{text.title}</h2><strong>{text.tutor}</strong><p>{b.private_group?t('Proposed time · No tutor booked','موعد مقترح · لم يتم حجز معلم'):text.overview}</p>
 {b.share&&<label>{t('Private invite link','رابط الدعوة الخاص')}<input className="w-full" readOnly onFocus={e=>e.target.select()} value={location.origin+'/academy#'+b.share}/></label>}
 {b.share&&<a href="#jobs">{t('Request a tutor separately →','اطلب معلماً بشكل منفصل')}</a>}
 <div className="ac-meta"><CalendarDays size={18}/>{b.private_group?date(b.starts_at):t('Starts ','تبدأ ')+date(b.starts_at)+(b.ends_at&&b.lessons>1?t(' · Last class ',' · آخر حصة ')+day(b.ends_at):'')}</div>
 <footer><b>{b.private_group?t('Planning only','للتخطيط فقط'):price}</b>
 {!b.private_group&&<ul className="ac-includes">
  <li>{b.lessons} {t('live classes with the tutor','حصص مباشرة مع المعلم')}</li>
  <li>{t('60 minutes each, once a week','٦٠ دقيقة لكل حصة، مرة أسبوعياً')}</li>
  <li>{b.capacity} {t('students at most','طالباً كحد أقصى')}</li>
 </ul>}
 {mine.map(l=>{
  const o=order(l.id),held=b.holds?.[l.id],joined=b.mine.includes(l.id),receipt=info?.receipts?.find(r=>r.batch_id===b.id&&r.learner_id===l.id)
  const next=info?.sessions.find(s=>s.batch_id===b.id&&s.learner_id===l.id&&!s.ended&&Date.parse(s.starts_at)+3600000>Date.now())
  return <div className="ac-mine" key={l.id}>
  {o?.needs_review?<p><b>{l.nickname}</b> {t('Payment received, but no seat was free. We will contact you, or message support.','تم استلام الدفع، لكن لم يتوفر مقعد. سنتواصل معك أو راسل الدعم.')} <a href="#dashboard/support">{t('Support','الدعم')}</a></p>
  :joined?<><p><b>✓ {l.nickname}</b> {t('is enrolled','مسجل')}</p>
   {next&&(next.available&&next.started_at?<button onClick={()=>join(next)}>{t('Join class','انضم للحصة')}</button>:next.available?<p>{t('Waiting for the tutor to start. The Join button appears here.','بانتظار أن يبدأ المعلم. يظهر زر الانضمام هنا.')}</p>:<p>{t('Next class: ','الحصة القادمة: ')+date(next.starts_at)}. {early}</p>)}
   {receipt&&<button className="ac-quiet" onClick={()=>openReceipt(receipt.id)}>{t('Receipt','الإيصال')}</button>}
   {!b.price_sar&&open&&<button className="ac-quiet" disabled={busy} onClick={()=>{if(confirm(t('Cancel this enrolment?','إلغاء هذا التسجيل؟')))void send({action:'release',learner:l.id,id:b.id})}}>{t('Cancel enrolment','إلغاء التسجيل')}</button>}</>
  :held||o?<><p><b>{l.nickname}</b> {held?t('Seat held until ','المقعد محجوز حتى ')+time(held)+t('. Not paid yet.','. لم يتم الدفع بعد.'):t('Payment not finished yet.','لم يكتمل الدفع بعد.')}</p>
   {open&&<button disabled={busy} onClick={()=>enrol({id:b.id,learner:l.id})}>{t('Continue to payment','متابعة الدفع')}</button>}
   {!o&&<button className="ac-quiet" disabled={busy} onClick={()=>send({action:'release',learner:l.id,id:b.id})}>{t('Release the seat','إلغاء الحجز')}</button>}</>
  :<><p><b>{l.nickname}</b> {full?t('is on the waitlist','في قائمة الانتظار'):t('is on the waitlist. A seat is free now.','في قائمة الانتظار. يتوفر مقعد الآن.')}</p>
   {!full&&open&&<button disabled={busy} onClick={()=>enrol({id:b.id,learner:l.id})}>{t('Enrol now','سجّل الآن')}</button>}
   <button className="ac-quiet" disabled={busy} onClick={()=>send({action:'release',learner:l.id,id:b.id})}>{t('Leave the waitlist','مغادرة قائمة الانتظار')}</button></>}
  </div>})}
 {open&&!(b.private_group&&full)&&<button className={mine.length?'ac-quiet':''} disabled={!info} onClick={()=>start(b.id)}>{mine.length?t('Enrol another student','تسجيل طالب آخر'):b.private_group?t('Join group','انضم للمجموعة'):full?t('Join the waitlist','الانضمام لقائمة الانتظار'):t('Enrol now','سجّل الآن')}</button>}
 {b.private_group&&full&&!mine.length&&<p>{t('This group is full.','المجموعة مكتملة.')}</p>}
 {!open&&!mine.length&&<p>{t('Enrolment is closed.','التسجيل مغلق.')}</p>}
 {role==='admin'&&!b.private_group&&<details><summary>{b.title_ar?t('Edit the Arabic text','تعديل النص العربي'):t('Add the Arabic text','إضافة النص العربي')}</summary><form onSubmit={e=>{e.preventDefault();void send({...Object.fromEntries(new FormData(e.currentTarget)),action:'arabic',id:b.id})}}>
  <label>{t('Course title in Arabic','اسم الدورة بالعربية')}<input name="title_ar" dir="rtl" maxLength={100} defaultValue={b.title_ar||''}/></label>
  <label>{t('Learning goals in Arabic','الأهداف بالعربية')}<input name="overview_ar" dir="rtl" maxLength={600} defaultValue={b.overview_ar||''}/></label>
  <button disabled={busy}>{t('Save','حفظ')}</button></form></details>}
 {role==='admin'&&<div className="ac-mine"><p>{b.enrolled} {t('enrolled','مسجل')}</p><button className="ac-quiet" disabled={busy} onClick={()=>send({action:b.closed?'open':'close',id:b.id})}>{b.closed?t('Reopen enrolment','فتح التسجيل'):t('Close enrolment','إغلاق التسجيل')}</button></div>}
 </footer></article>})}</div>
 {receipt&&<Receipt id={receipt} ar={ar} close={()=>openReceipt('')}/>}
 {picked&&chosen&&<Enrol key={picked.id+picked.learner} batch={chosen} chosen={picked.learner} mode={info?.mode} {...{role,learners,invite,ar,date,reload:load}} added={l=>add(v=>[...v,l])} close={()=>enrol(undefined)} done={learner=>{enrol(undefined);result({id:chosen.id,learner})}}/>}
 </div></main>
}

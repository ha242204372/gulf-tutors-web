import {Study,Verify} from './Study'
import {lazy,Suspense,useEffect,useState} from 'react'
import {CalendarDays,Users,GraduationCap} from 'lucide-react'
import './academy.css'
import type {Session} from './Group'
const Group=lazy(()=>import('./Group'))
type Info={reviews?:{id:string,title:string,amount_halalas:number,environment:string}[],sessions:Session[],orders:{batch_id:string,learner_id:string,needs_review:boolean}[],mode:string}
type Batch={private_group:boolean,share:string|null,id:string,title:string,overview:string,starts_at:string,lessons:number,price_sar:number,capacity:number,remaining:string,full_name:string,closed:boolean,enrolled:number,mine:string[],waiting:string[],holds:Record<string,string>|null}
type List={rows:Batch[],tutors:{id:string,full_name:string}[]}
export function Academy({ar,role,learners}:{ar:boolean,role?:string,learners:{id:string,nickname:string}[]}){
 const t=(en:string,a:string)=>ar?a:en
 const [info,group]=useState<Info>(),[room,join]=useState<Session>(),[message,notify]=useState('')
 async function pay(id:string,action:string){
  lock(true);notify('')
  try{
   const r=await fetch('/api/course-payment',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,learner,action})})
   if(!r.ok)throw Error()
   const v=await r.json()
   if(v.url){location.assign(v.url);return}
   notify(v.review?t('Payment received. Contact support for seat review.','راجع الدعم لتأكيد المقعد.'):v.paid?t('Enrollment confirmed','تم تأكيد التسجيل'):t('Payment not confirmed','لم يتم تأكيد الدفع'))
   await load()
  }catch{notify(t('Checkout unavailable. Check your order before retrying.','تعذر الدفع. تحقق من حالة الطلب.'))}finally{lock(false)}
 }
 const invite=location.hash.split('/')[1]||''
 const [data,set]=useState<List>(),[student,pick]=useState(''),[busy,lock]=useState(false),[error,fail]=useState(false)
 const learner=learners.find(l=>l.id===student)?.id||learners[0]?.id
 async function load(){
  const r=await fetch('/api/academy?invite='+encodeURIComponent(invite),{cache:'no-store'})
  if(!r.ok)throw Error()
  const g=await fetch("/api/groups");if(!g.ok)throw Error();group(await g.json());set(await r.json());fail(false)
 }
 useEffect(()=>{const run=()=>load().catch(()=>fail(true));void run();const timer=setInterval(run,20000);return()=>clearInterval(timer)},[role,invite])
 // Back from Moyasar: confirm waiting payments without asking the parent to press anything.
 const waiting=(info?.orders||[]).filter(o=>!o.needs_review).map(o=>o.batch_id+' '+o.learner_id).join()
 useEffect(()=>{
  if(!waiting||role!=='parent'||info?.mode==='demo'||info?.mode==='off')return
  void Promise.allSettled(waiting.split(',').map(v=>{const [id,learner]=v.split(' ');return fetch('/api/course-payment',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,learner,action:'verify'})})})).then(()=>load()).catch(()=>{})
 },[waiting,role])
 async function send(body:object,form?:HTMLFormElement){
  lock(true)
  try{
   const r=await fetch('/api/academy',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,invite})})
   if(!r.ok)throw Error()
   form?.reset();await load()
  }catch{fail(true)}finally{lock(false)}
 }
 const date=(iso:string)=>new Date(iso).toLocaleString(ar?'ar-SA-u-ca-gregory':'en-GB',{timeZone:'Asia/Riyadh',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})
 if(invite==='verify')return <main className="academy"><Verify key={location.hash} id={location.hash.split('/')[2]} ar={ar}/></main>
 return <main className="academy"  dir={ar?'rtl':'ltr'}>
 <div className="ac-wrap">
 <div className="ac-links"><a href="#top">← Vizprolms</a><a href="#tutors">{t('Private tutors','معلم خاص')}</a><a href="#jobs">{t('Post a request','اطلب معلماً')}</a></div>
 <div className="ac-brand"><GraduationCap/> VIZPROLMS ACADEMY</div>
 <h1>{t('Live group courses','دورات جماعية مباشرة')}</h1>
 <p>{t('Weekly 60-minute classes · All times in Riyadh · Prices per student for the full course','حصص أسبوعية لمدة ساعة · بتوقيت الرياض · السعر للطالب للدورة كاملة')}</p>
 {role==='admin'&&<details><summary>{t('+ Create a course & batch','إنشاء دورة ومجموعة +')}</summary>
 <form onSubmit={e=>{e.preventDefault();const f=e.currentTarget,d=Object.fromEntries(new FormData(f));void send({...d,action:'publish',price:Number(d.price),weeks:Number(d.weeks),seats:Number(d.seats),start:String(d.start)+':00+03:00'},f)}}>
 <button type="button" onClick={e=>{const form=e.currentTarget.form!;for(const [k,v] of Object.entries({title:'Qudurat Maths Sprint',overview:'Four weekly sessions with timed quantitative practice and a final mock exam.',price:'349',weeks:'4',seats:'25'}))(form.elements.namedItem(k) as HTMLInputElement).value=v}}>{t('Use Qudurat sprint preset · 25 × SAR 349','استخدم قالب القدرات · ٢٥ × ٣٤٩ ريال')}</button>
 <label>{t('Course title','اسم الدورة')}<input name="title" required minLength={3} maxLength={100}/></label>
 <label>{t('Learning goals','الأهداف')}<input name="overview" required minLength={5} maxLength={600}/></label>
 <label>{t('Verified tutor','معلم موثّق')}<select required name="tutor"><option value="">—</option>{data?.tutors.map(x=><option key={x.id} value={x.id}>{x.full_name}</option>)}</select></label>
 <label>{t('First class · Riyadh','أول حصة · الرياض')}<input type="datetime-local" required name="start"/></label>
 <label>{t('Weeks','أسابيع')}<input type="number" name="weeks" required min={1} max={24} defaultValue={4}/></label>
 <label>{t('Seats','المقاعد')}<input type="number" name="seats" required min={2} max={50} defaultValue={15}/></label>
 <label>{t('Course fee · SAR','السعر بالريال')}<input type="number" name="price" required min={0} max={50000}/></label>
 <button disabled={busy}>{t('Publish course','نشر الدورة')}</button></form></details>}
 {role==='parent'&&(learner?<label>{t('Student','الطالب')} <select value={learner} onChange={e=>pick(e.target.value)}>{learners.map(x=><option key={x.id} value={x.id}>{x.nickname}</option>)}</select></label>:<a href="#dashboard/family">{t('Add a student profile →','أضف طالباً')}</a>)}
 {role&&<Study key={info?.sessions.length} learner={learner} ar={ar}/>}
 {role==='parent'&&learner&&<details className="mt-4"><summary>{t('+ Create a private study group','إنشاء مجموعة دراسة خاصة +')}</summary>
 <p>{t('3–8 students including your child. No tutor or lesson is booked. Share the link privately.','من ٣ إلى ٨ طلاب بمن فيهم طفلك. لم يتم حجز معلم أو حصة. شارك الرابط بشكل خاص.')}</p>
 <form onSubmit={e=>{e.preventDefault();const f=e.currentTarget,d=Object.fromEntries(new FormData(f));const title=d.title==='other'?String(d.title_other||'').trim():String(d.title);if(!title)return;void send({action:'group',title,learner,seats:Number(d.seats),start:String(d.start)+':00+03:00'},f)}}>
 <label>{t('Subject','المادة')}<select name="title">{['IGCSE Maths','Qudurat','STEP English','IB Physics','Arabic'].map(x=><option key={x}>{x}</option>)}<option value="other">{t('Other (please specify)','أخرى (حدد)')}</option></select><input name="title_other" maxLength={120} placeholder={t('Type the course','اكتب المادة')} aria-label={t('Other course','مادة أخرى')}/></label>
 <label>{t('Group size','حجم المجموعة')}<input type="number" name="seats" min={3} max={8} required defaultValue={5}/></label>
 <label>{t('Proposed time · Riyadh','التوقيت المقترح · الرياض')}<input type="datetime-local" required name="start"/></label>
 <button disabled={busy}>{t('Create invite link','إنشاء رابط الدعوة')}</button></form></details>}
 {role==='admin'&&!!info?.reviews?.length&&<p><a href="#dashboard/finance">{info.reviews.length} {t('course payments need review','مدفوعات دورات بحاجة للمراجعة')} ↗</a></p>}
 {message&&<p role="status">{message}</p>}
 {room&&<Suspense fallback="…"><Group ar={ar} session={room} done={()=>{join(undefined);void load().catch(()=>fail(true))}}/></Suspense>}
 {info?.sessions.some(s=>s.teacher||s.learner_id===learner)&&<details open><summary>{t('My group sessions','حصصي الجماعية')}</summary>
 {info.sessions.filter(s=>s.teacher||s.learner_id===learner).map(s=><div key={s.id} className="ac-session"><b>{s.title}</b><span>{date(s.starts_at)}</span>
 {s.joined_at&&<span>{t('Present','حاضر')} · {Math.floor(s.seconds_present/60)}m {s.seconds_present%60}s</span>}
 {s.available?<button onClick={()=>join(s)}>{s.teacher?t('Teach class','ابدأ التدريس'):t('Join class','انضم للحصة')}</button>:<span>{s.ended?t('Ended','انتهت'):t('Outside join window','خارج وقت الدخول')}</span>}</div>)}</details>}
 {error&&<p role="alert">{t('Could not update. Check your details and refresh.','تعذر التحديث، تحقق من البيانات وأعد المحاولة.')}</p>}
 {!data&&!error&&<p>…</p>}
 {data&&!data.rows.length&&<p>{t('No upcoming groups yet.','لا توجد مجموعات قادمة حالياً.')}</p>}
 <div className="ac-grid">{data?.rows.map((b,i)=>{
 const held=b.holds?.[learner],joined=b.mine.includes(learner),waiting=b.waiting.includes(learner),full=Number(b.remaining)<=0
 const order=info?.orders.find(o=>o.batch_id===b.id&&o.learner_id===learner)
 const release=joined||held||(waiting&&full)
 return <article key={b.id}>
 <div className="ac-meta"><span>{b.private_group?t('Private group','مجموعة خاصة'):String(i+1).padStart(2,'0')+' / '+b.lessons+' '+t('weeks','أسابيع')}</span><Users size={20}/> {b.remaining}/{b.capacity} {t('open','متاح')}</div>
 <h2>{b.title}</h2><strong>{b.full_name}</strong><p>{b.private_group?t('Proposed time · No tutor booked','موعد مقترح · لم يتم حجز معلم'):b.overview}</p>
 {b.share&&<label>{t('Private invite link','رابط الدعوة الخاص')}<input className="w-full" readOnly onFocus={e=>e.target.select()} value={location.origin+location.pathname+'#academy/'+b.share}/></label>}
 {b.share&&<a href="#jobs">{t('Request a tutor separately →','اطلب معلماً بشكل منفصل')}</a>}
 <div className="ac-meta"><CalendarDays size={18}/>{date(b.starts_at)}</div>
 <footer><b>{b.private_group?t('Planning only','للتخطيط فقط'):b.price_sar?'SAR '+b.price_sar:t('Free','مجاني')}</b>
 <ul className="ac-includes">
  <li>{b.lessons} {t('weekly live classes','حصص مباشرة أسبوعياً')}</li>
  <li>{t('60-minute classes, Riyadh time','حصص مدتها ٦٠ دقيقة بتوقيت الرياض')}</li>
  <li>{b.capacity} {t('seats maximum','مقعداً كحد أقصى')}</li>
 </ul>
 {role==='admin'?<><p>{b.enrolled} {t('enrolled','مسجل')}</p><button disabled={busy} onClick={()=>send({action:b.closed?'open':'close',id:b.id})}>{b.closed?t('Reopen enrollment','فتح التسجيل'):t('Close enrollment','إغلاق التسجيل')}</button></>:role==='parent'&&learner?<div aria-live="polite">
 {held?<p>{t('Held until','محجوز حتى')} {date(held)} · {t('Unpaid','غير مدفوع')}</p>:joined?<p>✓ {t('Enrolled','مسجل')}</p>:waiting?<p>{t('On waitlist','قائمة الانتظار')}</p>:null}
 {!!b.price_sar&&!joined&&<p>{info?.mode==='demo'?t('Demo checkout · No money charged','دفع تجريبي فقط'):info?.mode==='off'?t('15-minute hold only · Checkout unavailable','حجز مؤقت فقط'):t('15-minute hold · Moyasar','حجز مؤقت · ميسر')}</p>}
 {order?.needs_review?<p>{t('Paid · Contact support','مدفوع · تواصل مع الدعم')}</p>:<>
 {(held||order)&&info?.mode!=='off'&&<button disabled={busy} onClick={()=>pay(b.id,'checkout')}>{info?.mode==='demo'?t('Simulate payment','محاكاة الدفع'):t('Pay with Moyasar','ادفع عبر ميسر')}</button>}
 {order&&<button disabled={busy} onClick={()=>pay(b.id,'verify')}>{t('Verify payment','تحقق من الدفع')}</button>}
 </>}
 {!order&&!(joined&&b.price_sar)&&!(b.private_group&&full&&!joined)&&!b.closed&&new Date(b.starts_at).getTime()>Date.now()&&<button disabled={busy} onClick={()=>send({action:release?'release':'join',learner,id:b.id})}>{release?t('Cancel','إلغاء'):b.private_group?t('Join group','انضم للمجموعة'):full?t('Join waitlist','قائمة الانتظار'):b.price_sar?t('Hold a seat','احجز مؤقتاً'):t('Enroll free','سجّل مجاناً')}</button>}</div>:!role?<button onClick={()=>window.dispatchEvent(new Event('account-open'))}>{t('Sign in to enroll','دخول للتسجيل')}</button>:null}
 </footer></article>})}</div></div></main>
}

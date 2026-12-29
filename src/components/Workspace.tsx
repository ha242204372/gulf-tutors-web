import {Academy} from './Academy'
import {Replays} from './ReplayList'
import {NoteDigest} from './NoteDigest'
import {Progress} from './Progress'
import {subjectsByCurriculum,type CurriculumId} from '../data/tutors'
import {Homework,type Work} from './Homework'
import {Materials} from './Materials'
import {VerifyLink,Replace} from './Growth'
import {Recovery} from './Alerts'
import {AccountSettings} from './AccountSettings'
import {ForcePasswordChange} from './ForcePasswordChange'
import {ImpersonationBanner} from './ImpersonationBanner'
import {Planner} from './Planner'
import {Desk} from './Desk'
import {Package} from './Package'
import {Archive} from './Board'
import {Lesson} from './Lesson'
import {Calendar} from './Profile'
import {useEffect,useState} from 'react'
import {useApp} from '../context/AppContext'
import {Modal} from './Modal'
type Item={attendance_auto?:boolean,learner_id?:string,attendance?:string,subject?:string,homework?:Work,teacher_slug?:string,stars?:number,order_id?:string,paired:boolean,account_id?:string,teacher_name?:string,intro_time?:string,strengths?:string,next_steps?:string,id:string,status:string,parent_name?:string,parent_email?:string,parent_whatsapp?:string,student_grade?:string,curriculum_slug?:string,notes?:string,full_name?:string,email?:string,whatsapp?:string,qualifications?:string,subjects?:string[],demo_availability?:string,years_experience?:number,curricula?:string[]}
export type Data={learners:{id:string,nickname:string}[],feedback:{booking_id:string,comment_text:string,stars:number,moderation:string}[],agreements:{id:string,full_name:string,plan:string,grade:string,subject:string,curriculum:string,currency:string,sessions:number,amount:number,ready:boolean}[],mode:string,currencies:string[],user?:{id?:string,impersonator_id?:string|null,must_change_password?:boolean,email:string,role:string,display_name?:string,avatar?:string,demoMode?:boolean,verified_at?:string,wa?:boolean},bookings:Item[],applications:Item[],enabled:boolean,packages:{sessions_per_month:number|null,id:string,name_en:string,name_ar:string,price_sar:string,price_aed:string}[],orders:{slug?:string,held?:boolean,closed?:boolean,refunded?:number,document_id?:string,refund_documents?:string[],offer_id?:string,lesson_count:number,used:number,name_en:string,name_ar:string,environment:string,created_at:string,package_id:string,issued_at?:string,id:string,amount_minor:number,currency:string,status:string,checkout_url?:string}[]}
const labels:Record<string,string>={pending:'بانتظار المراجعة',contacted:'تم التواصل',scheduled:'تمت الجدولة',closed:'مغلق',accepted:'مقبول',reviewing:'قيد المراجعة',rejected:'مرفوض',admin:'مشرف',parent:'ولي الأمر',tutor:'معلم',open:'مفتوح',paid:'مدفوع'}
export function Workspace(){
 const {language,currency}=useApp()
 const [calendarZone,setCalendarZone]=useState(currency==='AED'?'Dubai':'Riyadh')
 const ar=language==='ar',t=(en:string,arab:string)=>ar?arab:en,l=(v:string)=>ar?labels[v]||v:v
 const [recovery,recover]=useState(()=>location.hash.startsWith('#reset/')?location.hash.slice(7):'')
 useEffect(()=>{if(recovery&&location.hash.startsWith('#reset/'))history.replaceState(null,'',location.pathname+location.search)},[recovery])
 const [open,show]=useState(location.hash==='#account'),[register,reg]=useState(false),[busy,wait]=useState(false),[error,fail]=useState(''),[data,set]=useState<Data>()
 const [hash,route]=useState(location.hash)
 const dashboard=hash.startsWith('#dashboard')
 const tab=hash.split('/')[1]?.split('?')[0]||'home'
 function go(key:string){location.hash='dashboard/'+key}
 useEffect(()=>{const changed=()=>{route(location.hash);if(location.hash.startsWith('#dashboard'))window.scrollTo(0,0)};window.addEventListener('hashchange',changed);return()=>window.removeEventListener('hashchange',changed)},[])
 const [notice,note]=useState('')
 const {t:copy}=useApp()
 const user=data?.user,admin=user?.role==='admin'
 const [filterStudent,chooseStudent]=useState('')
 const learners=data?.learners||[]
 const active=learners.find(s=>s.id===filterStudent)
 const visible=(data?.bookings||[]).filter(b=>!active||b.learner_id===active.id)
 async function run(path='workspace',body?:unknown){
  wait(true);fail('');note('')
  const request=async(url:string,values?:unknown)=>{
   const res=await fetch('/api/'+url,values?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(values)}:{})
   if(!res.ok||!res.headers.get('content-type')?.includes('application/json')){
    const problem=await res.json().catch(()=>null)
    throw Error(problem?.code==='payment'?'payment '+(problem.detail||''):String(res.status))
   }
   return res.json()
  }
  try{
   const result=await request(path,body)
   if(result.url){location.assign(result.url);return}
   set(body?await request('workspace'):result)
   if(path==='logout'){location.hash='top';set(undefined)}
   if(path==='account'){show(false);if(!hash.startsWith('#academy')&&!hash.startsWith('#jobs'))go(tab==='orders'?'orders':'home')}
   if(path==='verify')note(result.status)
   
   if(path==='calendar'||path==='review'||path==='family')note(t('Changes saved','تم الحفظ'))
   if(body) window.dispatchEvent(new Event('session-change'))
  }catch(e){const failed=e instanceof Error&&e.message.startsWith('payment ')?e.message.slice(8):null
   if(failed!==null&&path==='checkout')void request('workspace').then(set).catch(()=>{})
   fail(failed!==null?t('The payment page could not be opened. You were not charged.','تعذر فتح صفحة الدفع. لم يتم خصم أي مبلغ.')+(failed?' Moyasar: '+failed:''):String(e).includes('401')?t('Check your email and password.','تحقق من بيانات الدخول.'):String(e).includes('409')?t('Already submitted or changed. Refresh to check.','سبق الإرسال أو التعديل. حدّث الصفحة.'):t('Request unavailable. Check the API and try again.','الخدمة غير متاحة. حاول مجدداً.'))}
  finally{wait(false)}
 }
 useEffect(()=>{void run()},[dashboard])
 useEffect(()=>{const start=()=>show(true);window.addEventListener('account-open',start);return()=>window.removeEventListener('account-open',start)},[])
 useEffect(()=>{if(open||tab==='orders')void run()},[open,hash])
 function queue(rows:Item[],kind:string){
  const booking=kind==='booking'
  return <section><h3>{booking?t('Assessment bookings','طلبات التقييم'):t('Tutor applications','طلبات المعلمين')} · {rows.length}</h3>
   {!rows.length&&<p>{t('Nothing here yet. Use the shortcuts to get started.','لا توجد سجلات بعد. استخدم الروابط للبدء.')}</p>}
   {rows.map(x=><article key={x.id}><strong>{x.teacher_name||x.parent_name||x.full_name} {x.order_id&&t(' · Package lesson',' · حصة باقة')}</strong> · {x.status==='cancelled'?t('Cancelled','ملغى'):l(x.status)}
   <p>{booking?[x.student_grade,x.curriculum_slug,x.notes].filter(Boolean).join(' · '):[x.qualifications,x.subjects?.join(', '),x.curricula?.join(', '),x.years_experience+' '+t('years','سنوات'),x.demo_availability].join(' · ')}</p>
   {booking&&user?.role==='parent'&&x.learner_id&&<b className="text-teal-200">{learners.find(s=>s.id===x.learner_id)?.nickname}</b>}
   {booking&&user?.role==='parent'&&!x.learner_id&&learners.length>0&&<details><summary>{t('Assign to student','تعيين لطالب')}</summary>
   <form onSubmit={e=>{e.preventDefault();void run('family',{action:'link',id:x.id,learner:new FormData(e.currentTarget).get('learner')})}}>
   <select required name="learner" defaultValue=""><option disabled value="">{t('Choose student','اختر الطالب')}</option>{learners.map(s=><option key={s.id} value={s.id}>{s.nickname}</option>)}</select><button disabled={busy}>{t('Confirm permanent link','تأكيد الربط الدائم')}</button></form></details>}
   {x.intro_time&&<p>{new Date(x.intro_time).toLocaleString(ar?'ar-EG':'en-GB',{timeZone:currency==='AED'?'Asia/Dubai':'Asia/Riyadh',dateStyle:'medium',timeStyle:'short'})} · {currency==='AED'?t('Dubai','دبي'):t('Riyadh','الرياض')}</p>}
   {user?.role==='parent'&&x.paired&&x.status==='scheduled'&&x.intro_time&&Date.parse(x.intro_time)>Date.now()+600000&&<ChangeBooking key={x.intro_time} item={x} busy={busy} run={run}/>}
   {x.paired&&x.status!=='cancelled'&&x.intro_time&&Date.parse(x.intro_time)+3600000<=Date.now()&&<div>
   {t('Attendance','الحضور')} {x.attendance_auto&&t('(room connection)','(اتصال بالفصل)')} · {x.attendance==='present'?t('Present','حاضر'):x.attendance==='late'?t('Late','متأخر'):x.attendance==='absent'?t('Absent','غائب'):t('Unmarked','غير مسجل')}
   {user?.role==='tutor'&&<form key={x.attendance||'unset'} onSubmit={e=>{e.preventDefault();void run('calendar',{action:'attendance',id:x.id,value:new FormData(e.currentTarget).get('attendance')})}}>
   <select aria-label={t('Attendance','الحضور')} name="attendance" defaultValue={x.attendance||''} required><option disabled value="">—</option><option value="present">{t('Present','حاضر')}</option><option value="late">{t('Late','متأخر')}</option><option value="absent">{t('Absent','غائب')}</option></select>
   <button disabled={busy}>{t('Save attendance','حفظ الحضور')}</button></form>}</div>}
   {x.paired&&x.status==='scheduled'&&!admin&&<Lesson ar={ar} id={x.id} parent={user?.role==='parent'} name={x.teacher_name||x.curriculum_slug||'Vizprolms'}/>}
   {x.strengths&&x.paired&&user?.role==='parent'&&(x.stars?<p>★ {x.stars}/5 · {t('Your rating','تقييمك')}</p>:<form onSubmit={e=>{e.preventDefault();void run('calendar',{action:'rate',id:x.id,comment:new FormData(e.currentTarget).get('comment'),stars:Number(new FormData(e.currentTarget).get('stars'))})}}>
   <label>{t('How was this lesson?','كيف كانت الحصة؟')}<select name="stars" required defaultValue=""><option disabled value="">{t('Choose a rating','اختر التقييم')}</option>{[5,4,3,2,1].map(n=><option value={n} key={n}>{'★'.repeat(n)} {n}/5</option>)}</select></label><label>{t('Optional public review · checked before publication. Leave out names and contact details.','رأي عام اختياري يخضع للمراجعة. تجنب الأسماء وبيانات الاتصال.')}<textarea name="comment" minLength={10} maxLength={400}/></label><button disabled={busy}>{t('Submit anonymous rating','إرسال تقييم مجهول')}</button></form>)}
   {tab==='reports'&&x.strengths&&x.paired&&!admin&&<Homework id={x.id} work={x.homework} teacher={user?.role==='tutor'} ar={ar} busy={busy} run={run}/>}
   {x.strengths&&x.paired&&!admin&&<details><summary>{t('Lesson summary & files','ملخص الحصة والملفات')}</summary><p>{x.teacher_name} · {x.curriculum_slug} · {x.student_grade}</p><p>{x.strengths} · {x.next_steps}</p><p>{x.homework?.task} {x.homework?.due_date} {x.homework?.feedback}</p><Replays id={x.id} ar={ar}/><NoteDigest key={JSON.stringify([x.id,x.strengths,x.next_steps,x.homework])} ar={ar} notes={[x.strengths,x.next_steps,x.homework?.task,x.homework?.feedback].filter(Boolean).join('\n')}/><Materials booking={x.id} readonly ar={ar}/></details>}
   {x.strengths&&x.paired&&!admin&&<Archive ar={ar} id={x.id}/>}
   {x.strengths&&<div><b>{t('Strengths','نقاط القوة')}</b><p>{x.strengths}</p><b>{t('Next steps','الخطوات التالية')}</b><p>{x.next_steps}</p></div>}
   {booking&&user?.role==='tutor'&&x.status==='scheduled'&&x.intro_time&&Date.parse(x.intro_time)<=Date.now()&&<form onSubmit={e=>{e.preventDefault();void run('calendar',{action:'report',id:x.id,...Object.fromEntries(new FormData(e.currentTarget))})}}>
   <label>{t('Lesson subject','مادة الحصة')}<select name="subject" required defaultValue=""><option disabled value="">{t('Select subject','اختر المادة')}</option>{subjectsByCurriculum[x.curriculum_slug as CurriculumId]?.map(s=><option key={s} value={s}>{copy.subjects[s]}</option>)}</select></label>
   <label>{t('Strengths','نقاط القوة')}<input name="strengths" required minLength={5} maxLength={600}/></label>
   <label>{t('Next steps','الخطوات التالية')}<input name="next" required minLength={5} maxLength={600}/></label>
   <button disabled={busy}>{t('Complete and share report','إنهاء ومشاركة التقرير')}</button></form>}
   {!booking&&x.status==='accepted'&&<details><summary>{t('Introduction video','فيديو تعريفي')}</summary><Materials application={x.id} ar={ar} admin={admin}/></details>}
   {admin&&!booking&&x.status==='accepted'&&x.account_id&&<details><summary>{t('Publish verified profile','نشر ملف معتمد')}</summary>
   <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void run('calendar',{action:'publish',id:x.id,video:f.get('video'),removeVideo:f.has('removeVideo'),checked:f.has('checked'),bio:f.get('bio'),languages:f.get('languages'),grades:f.getAll('grades'),sar:Number(f.get('sar')),aed:Number(f.get('aed'))})}}>
   <label>{t('Approved video in /intros/ (optional)','ملف الفيديو المعتمد (اختياري)')}<input name="video" placeholder="intro.mp4" maxLength={85}/></label>
   <label><input type="checkbox" name="removeVideo"/>{t('Remove existing introduction','حذف المقدمة الحالية')}</label>
   <label>{t('Public teaching bio','نبذة عامة')}<input required name="bio" minLength={5} maxLength={600}/></label>
   <label>{t('Languages, comma separated','اللغات مفصولة بفاصلة')}<input name="languages" required/></label>
   {['sar','aed'].map(k=><label key={k}>{t('Monthly fee','الرسوم الشهرية')} · {k.toUpperCase()}<input type="number" min={1} max={30000} required name={k}/></label>)}
   {Object.entries(copy.grades).map(([v,label])=><label key={v}><input name="grades" type="checkbox" value={v}/>{label}</label>)}
   <label><input type="checkbox" required name="checked"/>{t('Identity, qualifications, teaching audit and publication consent checked','تم التحقق من الهوية والمؤهلات والتدريس وإذن النشر')}</label>
   <button disabled={busy}>{t('Publish to directory','نشر في الدليل')}</button></form></details>}
   {admin&&!x.order_id&&x.status!=='cancelled'&&<><p dir="ltr">{x.email||x.parent_email} {x.whatsapp||x.parent_whatsapp}</p>
   <select aria-label={t('Change status','تعديل الحالة')} value={x.status} disabled={busy} onChange={e=>{if(confirm(t('Confirm status change?','تأكيد تحديث الحالة؟')))void run('review',{kind,id:x.id,previous:x.status,status:e.target.value})}}>
   {(booking?['pending','contacted','scheduled','closed']:['pending','reviewing','accepted','rejected']).map(v=><option key={v} value={v}>{l(v)}</option>)}</select></>}</article>)}</section>
 }
 return <>
 {user?.impersonator_id&&<ImpersonationBanner email={user.email} ar={ar}/>}
 {user?.must_change_password&&<ForcePasswordChange ar={ar} refresh={()=>run()}/>}
 {hash.startsWith('#academy')&&<Academy key={user?.email} ar={ar} role={user?.role} learners={learners}/>}
 <VerifyLink ar={ar}/>
 {recovery&&<Recovery ar={ar} reset={recovery==='request'?'':recovery} close={()=>{if(recovery!=='request'){location.hash='account';location.reload()}else{recover('');show(true)}}}/>}
 {!dashboard?<div className="bg-navy-deep text-white text-xs"><div className="mx-auto max-w-6xl px-4 sm:px-6 flex items-center justify-between gap-4">
 <span>{t('Vizprolms · GCC tutoring','فيزبرولمز · تعليم الخليج')}</span><div className="flex items-center gap-5">
 <a className="font-bold text-gold" href="#dashboard/home">{t('Dashboard','لوحة التحكم')} ↗</a>
 {!user&&<button className="min-h-11 font-bold" onClick={()=>show(true)}>{t('Sign in','دخول')}</button>}</div></div></div>:
 <Desk data={user?data:undefined} busy={busy} run={run} tab={tab} go={go} login={()=>show(true)}>
 {error&&!open&&<p role="alert">{error}</p>}
 {user&&data&&<div className="mq-account">
 <a href="#academy">{t('Live courses','دورات مباشرة')} ↗</a><p role="status">{notice}</p>
 {user.role==='parent'&&tab==='package'&&<Package key={hash} data={data} id={hash.split('/')[2]?.split('?')[0]||''} busy={busy} run={run}/>}
 {user.role==='parent'&&tab==='family'&&<section><h2>{t('Student profiles','ملفات الطلاب')}</h2>
 <p>{t('Use a nickname only. It stays in your family account.','استخدم اسماً مستعاراً يظهر في حساب الأسرة فقط.')}</p>
 {[...learners,{id:'',nickname:''}].map(s=><form key={s.id||learners.length} onSubmit={e=>{e.preventDefault();void run('family',{action:s.id?'rename':'create',id:s.id,nickname:new FormData(e.currentTarget).get('nickname')})}}>
 <label>{s.id?t('Nickname','الاسم المستعار'):t('New student','طالب جديد')}<input name="nickname" required maxLength={32} defaultValue={s.nickname} placeholder={t('First name or nickname','الاسم الأول أو المستعار')}/></label>
 <button disabled={busy}>{s.id?t('Save name','حفظ الاسم'):t('Add student','إضافة طالب')}</button></form>)}</section>}
 {user.role==='parent'&&['reports','bookings'].includes(tab)&&<div className="mt-4"><label>{t('Student','الطالب')}<select value={active?.id||''} onChange={e=>chooseStudent(e.target.value)}><option value="">{t('All students','كل الطلاب')}</option>{learners.map(s=><option key={s.id} value={s.id}>{s.nickname}</option>)}</select></label></div>}
 {tab==='settings'&&<AccountSettings key={user.email} user={user} ar={ar} refresh={()=>run()}/>}
 {tab==='slots'&&user.role==='tutor'&&(data.applications.some(a=>a.status==='accepted')?<Calendar/>:<p>{t('Your calendar opens after approval.','يتاح التقويم بعد الموافقة.')}</p>)}
 {tab==='bookings'&&user.role==='parent'&&<Planner scheduled title={t('My lessons','حصصي')} zone={calendarZone} z={setCalendarZone} ar={ar} slots={visible.filter(b=>b.status==='scheduled'&&b.intro_time&&Date.parse(b.intro_time)+3600000>Date.now()).map(b=>({starts_at:b.intro_time!}))} detail={(_,times)=>times.length?times.map(time=><div key={time} className="pl-time">{new Date(time).toLocaleTimeString(language,{hour:'2-digit',minute:'2-digit',timeZone:'Asia/'+calendarZone})} · {visible.find(b=>b.intro_time&&Date.parse(b.intro_time)===Date.parse(time))?.teacher_name||t('Assessment','التقييم')}</div>):<p>{t('No lessons scheduled','لا توجد حصص مقررة')}</p>}/>}
 {tab==='bookings'&&queue(visible,'booking')}
 {admin&&tab==='reports'&&<section><h2>{t('Review moderation','مراجعة التعليقات')}</h2>{data.feedback?.map(f=><article key={f.booking_id}><b>★ {f.stars} · {f.moderation}</b><p dir="auto">{f.comment_text}</p>{f.moderation==='pending'&&<button disabled={busy} onClick={()=>run('calendar',{action:'moderate',id:f.booking_id,state:'published'})}>{t('Publish review','نشر التعليق')}</button>}<button disabled={busy} onClick={()=>run('calendar',{action:'moderate',id:f.booking_id,state:'hidden'})}>{t('Hide review','إخفاء التعليق')}</button></article>)}</section>}
 {tab==='reports'&&user.role==='parent'&&<Progress ar={ar} rows={visible} student={active?.nickname}/>}
 {tab==='reports'&&queue(visible.filter(v=>v.strengths),'booking')}
 {tab==='applications'&&user.role!=='parent'&&queue(data.applications,'application')}
 </div>}
 </Desk>}
  <Modal wide={!!user} open={open} onClose={()=>{show(false);fail('')}} title={user?(admin?t('Admin dashboard','لوحة الإدارة'):user.role==='tutor'?t('Tutor studio','مساحة المعلم'):t('Family dashboard','لوحة الأسرة')):register?t('Create account','إنشاء حساب'):t('Sign in','دخول')}>
 <div className="mq-account">
 {error&&<p role="alert" className="text-red-700">{error}</p>}
 {!user?<form onSubmit={e=>{e.preventDefault();void run('account',{...Object.fromEntries(new FormData(e.currentTarget)),action:register?'register':'login'})}}>
 {register&&<label>{t('Account type','نوع الحساب')}<select name="role"><option value="parent">{l('parent')}</option><option value="tutor">{l('tutor')}</option></select></label>}
 <label>{t('Email','البريد الإلكتروني')}<input type="email" name="email" autoComplete="email" required/></label>
 <label>{t('Password · 10 characters minimum','كلمة المرور ١٠ أحرف على الأقل')}<input type="password" name="password" autoComplete={register?'new-password':'current-password'} required minLength={10} maxLength={200}/></label>
 <button disabled={busy}>{register?t('Register','تسجيل'):t('Sign in','دخول')}</button>
 {!register&&<button type="button" onClick={()=>{show(false);recover('request')}}>{t('Forgot password?','نسيت كلمة المرور؟')}</button>}
 <button type="button" onClick={()=>reg(!register)}>{register?t('Already registered?','لديك حساب؟'):t('Create account','إنشاء حساب')}</button></form>
 :<button onClick={()=>{show(false);go('home')}}>{t('My dashboard','لوحة التحكم')}</button>}
 </div></Modal></>
}


function ChangeBooking({item,busy,run}:{item:Item,busy:boolean,run:(path:string,body:object)=>Promise<void>}){
 const {language,currency}=useApp()
 const ar=language==='ar',t=(en:string,a:string)=>ar?a:en
 const [zone,z]=useState(currency==='AED'?'Dubai':'Riyadh')
 const [mode,set]=useState(''),[slots,load]=useState<{starts_at:string}[]>([]),[time,pick]=useState('')
 async function start(){
  set('loading');pick('')
  try{
   const r=await fetch('/api/calendar')
   if(!r.ok)throw Error()
   load((await r.json()).slots.filter((s:{slug:string,starts_at:string})=>s.slug===item.teacher_slug&&Date.parse(s.starts_at)>Date.now()+600000))
   set('move')
  }catch{set('error')}
 }
 const submit=(action:string)=>run('calendar',{action,id:item.id,previous:item.intro_time,slot:time})
 return <div>
 {!mode?<><Replace {...{ar,run,busy}} id={item.id} previous={item.intro_time}/>{item.teacher_slug&&<button disabled={busy} onClick={start}>{t('Reschedule','تعديل الموعد')}</button>} <button disabled={busy} onClick={()=>set('cancel')}>{t('Cancel booking','إلغاء الحجز')}</button></>:<>
 {mode==='loading'&&<p>…</p>}
 {mode==='error'&&<p role="alert">{t('Could not load times','تعذر تحميل المواعيد')}</p>}
 {mode==='cancel'&&<><p>{item.order_id?t('Cancel this lesson? One credit will return to your package.','إلغاء الحصة وإعادة رصيدها إلى الباقة؟'):t('Cancel this assessment? Your time will be released.','هل تريد إلغاء التقييم وإتاحة الموعد؟')}</p><button disabled={busy} onClick={()=>submit('cancel')}>{t('Confirm cancellation','تأكيد الإلغاء')}</button></>}
 {mode==='move'&&<Planner ar={ar} zone={zone} z={z} slots={slots} title={t('Choose a new time','اختر موعداً جديداً')} detail={(_,times)=><>{times.length?<div className="pl-options">{times.map(s=><button key={s} aria-pressed={time===s} onClick={()=>pick(s)}>{new Date(s).toLocaleTimeString(language,{timeZone:'Asia/'+zone,hour:'2-digit',minute:'2-digit'})}</button>)}</div>:<p>{t('No open times on this day','لا مواعيد متاحة اليوم')}</p>}
 {times.includes(time)&&<button disabled={busy} onClick={()=>submit('move')}>{t('Confirm new time','تأكيد الموعد الجديد')}</button>}</>}/>}
 <button disabled={busy} onClick={()=>set('')}>{t('Keep original time','الاحتفاظ بالموعد')}</button></>}
 </div>
}

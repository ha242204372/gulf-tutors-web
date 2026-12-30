import {Academy} from './Academy'
import {Students} from './Students'
import type {Student} from '../lib/student'
import type {Role} from '../lib/classFlow'
import {Market} from './Market'
import {CallMe,Calls} from './Calls'
import {brand} from '../config/brand'
import {modules} from '../config/modules'
import {Replays} from './ReplayList'
import {NoteDigest} from './NoteDigest'
import {Progress} from './Progress'
import {WeeklyReport} from './WeeklyReport'
import {subjectsByCurriculum,vettingSteps,type CurriculumId} from '../data/tutors'
import {Homework,type Work} from './Homework'
import {Materials} from './Materials'
import {VerifyLink,Replace} from './Growth'
import {SignIn} from './SignIn'
import {AccountSettings} from './AccountSettings'
import {ForcePasswordChange} from './ForcePasswordChange'
import {backToAdmin,ImpersonationBanner} from './ImpersonationBanner'
import {Planner} from './Planner'
import {Desk} from './Desk'
import {Package} from './Package'
import {Archive} from './Board'
import {Lesson} from './Lesson'
import {Classes} from './Classes'
import {AssignTutor} from './AssignTutor'
import {ConnectAccount} from './ConnectAccount'
import {TutorPapers} from './TutorPapers'
import {AdminOnboarding,TutorOnboarding} from './Onboarding'
import {useOnboarding,type Onboarding} from '../lib/onboarding'
import {Calendar} from './Profile'
import {useEffect,useRef,useState} from 'react'
import {useApp} from '../context/AppContext'
import {authView,CALL_PAGE,openSignIn,takeNext} from '../lib/signin'
import {go as open} from '../lib/route'
import {useRoute} from '../lib/useRoute'
type Item={login?:{role:string,confirmed:boolean,disabled:boolean}|null,no_show?:'tutor'|'student'|null,returnable?:boolean,started_at?:string|null,bid?:boolean,has_account?:boolean,attendance_auto?:boolean,learner_id?:string,attendance?:string,subject?:string,homework?:Work,teacher_slug?:string,stars?:number,order_id?:string,paired:boolean,account_id?:string,teacher_name?:string,intro_time?:string,strengths?:string,next_steps?:string,id:string,status:string,parent_name?:string,parent_email?:string,parent_whatsapp?:string,student_grade?:string,curriculum_slug?:string,notes?:string,full_name?:string,email?:string,whatsapp?:string,qualifications?:string,subjects?:string[],demo_availability?:string,years_experience?:number,curricula?:string[],checks?:string[],permit_number?:string,country?:string}
export type Data={learners:Student[],feedback:{booking_id:string,comment_text:string,stars:number,moderation:string}[],agreements:{id:string,full_name:string,plan:string,grade:string,subject:string,curriculum:string,currency:string,sessions:number,amount:number,ready:boolean}[],mode:string,currencies:string[],user?:{id?:string,impersonator_id?:string|null,must_change_password?:boolean,email:string,role:string,display_name?:string,whatsapp?:string,avatar?:string,demoMode?:boolean,verified_at?:string,wa?:boolean},bookings:Item[],applications:Item[],enabled:boolean,packages:{sessions_per_month:number|null,id:string,name_en:string,name_ar:string,price_sar:string,price_aed:string}[],orders:{slug?:string,held?:boolean,closed?:boolean,refunded?:number,document_id?:string,refund_documents?:string[],offer_id?:string,lesson_count:number,used:number,name_en:string,name_ar:string,environment:string,created_at:string,package_id:string,issued_at?:string,id:string,amount_minor:number,currency:string,status:string,checkout_url?:string}[]}
const labels:Record<string,string>={pending:'بانتظار المراجعة',contacted:'تم التواصل',scheduled:'تمت الجدولة',closed:'مغلق',accepted:'مقبول',reviewing:'قيد المراجعة',rejected:'مرفوض',admin:'مشرف',parent:'ولي الأمر',tutor:'معلم',open:'مفتوح',paid:'مدفوع'}
export function Workspace({onSession}:{onSession?:(signedIn:boolean)=>void}){
 const {language,currency}=useApp()
 const [calendarZone,setCalendarZone]=useState(currency==='AED'?'Dubai':'Riyadh')
 const ar=language==='ar',t=(en:string,arab:string)=>ar?arab:en,l=(v:string)=>ar?labels[v]||v:v
 // `ready` is false until the server has said who is signed in, so no page guesses it.
 const [ready,settle]=useState(false),[expired,expire]=useState(false),[busy,wait]=useState(false),[error,fail]=useState(''),[data,set]=useState<Data>()
 const {hash,view}=useRoute()
 // Requests and bids open inside the dashboard for anyone with an account.
 const jobs=hash.startsWith('#jobs')&&!!data?.user
 const dashboard=hash.startsWith('#dashboard')||jobs,auth=authView(hash)
 const tab=jobs?'jobs':hash.split('/')[1]?.split('?')[0]||'home'
 function go(key:string){open(key==='academy'?'/academy':key==='jobs'?'#jobs':'#dashboard/'+key)}
 useEffect(()=>{const changed=()=>{if(location.hash.startsWith('#dashboard'))window.scrollTo(0,0)};window.addEventListener('hashchange',changed);return()=>window.removeEventListener('hashchange',changed)},[])
 const [notice,note]=useState('')
 const {t:copy}=useApp()
 const user=data?.user,admin=user?.role==='admin'
 const checks=useOnboarding(!!admin&&tab==='applications',data)
 const checkOf=(id:string)=>checks.rows?.find(r=>r.id===id)
 const [filterStudent,chooseStudent]=useState('')
 const learners=data?.learners||[]
 const active=learners.find(s=>s.id===filterStudent)
 const visible=(data?.bookings||[]).filter(b=>!active||b.learner_id===active.id)
 // A class card links straight to its row, for example to write the report.
 const wanted=tab==='bookings'?hash.split('/')[2]:''
 useEffect(()=>{
  if(!wanted||!data)return
  // After the page has moved to its top and the class cards have loaded.
  const timer=setTimeout(()=>document.getElementById('item-'+wanted)?.scrollIntoView({block:'start'}),500)
  return()=>clearTimeout(timer)
 },[wanted,!!data])
 const turn=useRef(0),known=useRef(false),entering=useRef(false)
 // Only the newest answer counts: a slow one from before a sign-in must not sign the user out again.
 function apply(mine:number,next:Data){
  if(mine!==turn.current)return
  if(next.user)expire(false)
  else if(known.current)expire(true)
  known.current=!!next.user
  set(next);settle(true)
 }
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
   if(body){
    const result=await request(path,body)
    if(result.url){location.assign(result.url);return}
    if(path==='verify')note(result.status)
    if(path==='logout'){known.current=false;open('/')}
   }
   const mine=++turn.current
   apply(mine,await request('workspace'))
   if(path==='calendar'||path==='tutor-checks'||path==='review'||path==='family')note(t('Changes saved','تم الحفظ'))
   if(body) window.dispatchEvent(new Event('session-change'))
  }catch(e){const failed=e instanceof Error&&e.message.startsWith('payment ')?e.message.slice(8):null
   // A refused action can mean the session ended. Asking again shows the sign-in page if it did.
   if(failed!==null&&path==='checkout'||body&&/40[13]/.test(String(e))){const mine=++turn.current;void request('workspace').then(v=>apply(mine,v)).catch(()=>{})}
   fail(failed!==null?t('The payment page could not be opened. You were not charged.','تعذر فتح صفحة الدفع. لم يتم خصم أي مبلغ.')+(failed?' Moyasar: '+failed:''):String(e).includes('409')?t('Already submitted or changed. Refresh to check.','سبق الإرسال أو التعديل. حدّث الصفحة.'):t('Request unavailable. Check the API and try again.','الخدمة غير متاحة. حاول مجدداً.'))}
  finally{wait(false)}
 }
 useEffect(()=>{if(ready)onSession?.(!!user)},[ready,!!user])
 useEffect(()=>{void run()},[dashboard,dashboard?hash:''])
 useEffect(()=>{const start=()=>openSignIn();window.addEventListener('account-open',start);return()=>window.removeEventListener('account-open',start)},[])
 // The application form was sent while the dashboard is open behind it.
 useEffect(()=>{const sent=()=>void run();window.addEventListener('applied',sent);return()=>window.removeEventListener('applied',sent)},[])
 // The dashboard needs an account, and the sign-in page is not for someone who is already in.
 useEffect(()=>{
  if(!ready)return
  // Someone who asks for a call from the home page usually has no account yet.
  if(dashboard&&!user)openSignIn(true,hash===CALL_PAGE&&!known.current&&!expired?'signup':'signin')
  // Read from the address bar: `auth` can be one step behind it here.
  const page=authView(location.hash)
  if((page==='signin'||page==='signup')&&user&&!entering.current)open(takeNext()||'#dashboard/home',true)
 },[ready,user,dashboard,auth])
 async function entered(created?:string){
  entering.current=true
  // A new tutor sees the steps, starting with the new account, and a new parent adds a student, unless they came from a page that waits for them.
  // Other pages listen for session-change and may move on from here, so the page is set first.
  await run()
  const next=takeNext()
  open(created==='tutor'?'#dashboard/home':next&&(!next.startsWith('#dashboard')||next===CALL_PAGE)?next:created==='parent'?'#dashboard/family':next||'#dashboard/home',true)
  window.dispatchEvent(new Event('session-change'))
  entering.current=false
 }
 // Coming lessons first, the nearest on top. Then everything that is over or still waits for a time.
 const upcoming=(b:Item)=>b.status==='scheduled'&&!!b.intro_time&&Date.parse(b.intro_time)+3600000>Date.now()
 const ordered=(rows:Item[])=>[...rows.filter(b=>admin&&b.status==='pending'),...rows.filter(upcoming).sort((a,b)=>Date.parse(a.intro_time!)-Date.parse(b.intro_time!)),...rows.filter(b=>!upcoming(b)&&!(admin&&b.status==='pending'))]
 // What an admin can act on comes first, and the documents that wait longest are at the top.
 const urgency=(r?:Onboarding)=>!r||r.status==='rejected'?9:['review','demo','approve','publish','documents','published'].indexOf(r.stage)
 const sent=(r?:Onboarding)=>r?.stage==='review'?Math.max(...r.documents.map(d=>Date.parse(d.created_at))):0
 const byStage=(rows:Item[])=>[...rows].sort((a,b)=>urgency(checkOf(a.id))-urgency(checkOf(b.id))||sent(checkOf(a.id))-sent(checkOf(b.id)))
 function queue(rows:Item[],kind:string){
  const booking=kind==='booking'
  return <section><h3>{booking?t('Lessons and assessments','الحصص والتقييمات'):t('Tutor applications','طلبات المعلمين')} · {rows.length}</h3>
   {!rows.length&&<p>{t('Nothing here yet. Use the shortcuts to get started.','لا توجد سجلات بعد. استخدم الروابط للبدء.')}</p>}
   {rows.map(x=><article key={x.id} id={'item-'+x.id}><strong>{x.teacher_name||x.parent_name||x.full_name} {booking&&(x.order_id?t(' · Package lesson',' · حصة باقة'):t(' · Free assessment',' · تقييم مجاني'))}</strong> · {x.no_show?x.no_show==='tutor'?t('Tutor did not come','لم يحضر المعلم'):t('Student did not come','لم يحضر الطالب'):x.status==='cancelled'?t('Cancelled','ملغى'):l(x.status)}
   <p>{booking?[x.student_grade,x.curriculum_slug,x.notes].filter(Boolean).join(' · '):[x.qualifications,x.subjects?.join(', '),x.curricula?.join(', '),x.years_experience+' '+t('years','سنوات'),x.demo_availability,x.country,x.permit_number&&t('Permit','التصريح')+': '+x.permit_number].filter(Boolean).join(' · ')}</p>
   {booking&&!x.paired&&user?.role==='parent'&&['pending','contacted'].includes(x.status)&&<p>{t('We are finding a tutor and a time for you. You will get a notification here.','نبحث لك عن معلم وموعد مناسب. سيصلك إشعار هنا.')}</p>}
   {booking&&admin&&!x.paired&&['pending','contacted'].includes(x.status)&&<details><summary>{t('Set tutor and time','تحديد المعلم والموعد')}</summary><AssignTutor id={x.id} hasAccount={!!x.has_account} busy={busy} run={run}/></details>}
   {booking&&x.no_show==='tutor'&&user?.role==='parent'&&<p>{x.order_id?t('The lesson is back in your package. Choose a new time.','عادت الحصة إلى باقتك. اختر موعداً جديداً.'):t('You can book another free assessment.','يمكنك حجز تقييم مجاني آخر.')} <a href={x.order_id?'#dashboard/package/'+x.order_id:'#dashboard/tutors'}>{t('Book again','احجز مجدداً')}</a></p>}
   {booking&&x.no_show==='student'&&user?.role==='parent'&&x.status!=='cancelled'&&<p>{x.order_id?t('The tutor waited, so this lesson counts as used and the tutor is paid. If that is wrong, report it under Payments within 24 hours.','انتظر المعلم، لذا تُحتسب هذه الحصة ويُدفع أجر المعلم. إن كان ذلك غير صحيح فأبلغ عنه في صفحة المدفوعات خلال ٢٤ ساعة.'):t('You can book another free assessment.','يمكنك حجز تقييم مجاني آخر.')} <a href={x.order_id?'#dashboard/support':'#dashboard/tutors'}>{x.order_id?t('Support','الدعم'):t('Book again','احجز مجدداً')}</a></p>}
   {booking&&x.no_show==='student'&&admin&&x.order_id&&x.status!=='cancelled'&&<p>{t('The tutor waited and the student did not come. The lesson counts as used and the tutor is paid after the 24-hour review.','انتظر المعلم ولم يحضر الطالب. تُحتسب الحصة ويُدفع أجر المعلم بعد مراجعة ٢٤ ساعة.')} {x.returnable&&<button disabled={busy} onClick={()=>{if(confirm(t('Give this lesson back to the family’s package? The tutor is then not paid for it.','إعادة هذه الحصة إلى باقة الأسرة؟ لن يُدفع أجرها للمعلم.')))void run('calendar',{action:'giveBack',id:x.id})}}>{t('Give the lesson back','إعادة الحصة')}</button>}</p>}
   {booking&&user?.role==='parent'&&x.learner_id&&<b className="text-[var(--vz-accent-2)]">{learners.find(s=>s.id===x.learner_id)?.nickname}</b>}
   {booking&&user?.role==='parent'&&!x.learner_id&&learners.length>0&&<details><summary>{t('Assign to student','تعيين لطالب')}</summary>
   <form onSubmit={e=>{e.preventDefault();void run('family',{action:'link',id:x.id,learner:new FormData(e.currentTarget).get('learner')})}}>
   <select required name="learner" defaultValue=""><option disabled value="">{t('Choose student','اختر الطالب')}</option>{learners.map(s=><option key={s.id} value={s.id}>{s.nickname}</option>)}</select><button disabled={busy}>{t('Confirm permanent link','تأكيد الربط الدائم')}</button></form></details>}
   {x.intro_time&&<p>{new Date(x.intro_time).toLocaleString(ar?'ar-EG':'en-GB',{timeZone:currency==='AED'?'Asia/Dubai':'Asia/Riyadh',dateStyle:'medium',timeStyle:'short'})} · {currency==='AED'?t('Dubai','دبي'):t('Riyadh','الرياض')}</p>}
   {user?.role==='parent'&&x.paired&&x.status==='scheduled'&&x.intro_time&&Date.parse(x.intro_time)>Date.now()+600000&&<ChangeBooking key={x.intro_time} item={x} busy={busy} run={run}/>}
   {x.paired&&x.status!=='cancelled'&&x.intro_time&&Date.parse(x.intro_time)+3600000<=Date.now()&&!x.no_show&&<div>
   {t('Attendance','الحضور')} {x.attendance_auto&&t('(room connection)','(اتصال بالفصل)')} · {x.attendance==='present'?t('Present','حاضر'):x.attendance==='late'?t('Late','متأخر'):x.attendance==='absent'?t('Absent','غائب'):t('Unmarked','غير مسجل')}
   {user?.role==='tutor'&&<form key={x.attendance||'unset'} onSubmit={e=>{e.preventDefault();void run('calendar',{action:'attendance',id:x.id,value:new FormData(e.currentTarget).get('attendance')})}}>
   <select aria-label={t('Attendance','الحضور')} name="attendance" defaultValue={x.attendance||''} required><option disabled value="">—</option><option value="present">{t('Present','حاضر')}</option><option value="late">{t('Late','متأخر')}</option><option value="absent">{t('Absent','غائب')}</option></select>
   <button disabled={busy}>{t('Save attendance','حفظ الحضور')}</button></form>}</div>}
   {x.paired&&x.status==='scheduled'&&!admin&&<Lesson ar={ar} id={x.id} parent={user?.role==='parent'} name={x.teacher_name||x.curriculum_slug||brand.name[ar?'ar':'en']}/>}
   {x.strengths&&x.paired&&user?.role==='parent'&&(x.stars?<p>★ {x.stars}/5 · {t('Your rating','تقييمك')}</p>:<form onSubmit={e=>{e.preventDefault();void run('calendar',{action:'rate',id:x.id,comment:new FormData(e.currentTarget).get('comment'),stars:Number(new FormData(e.currentTarget).get('stars'))})}}>
   <label>{t('How was this lesson?','كيف كانت الحصة؟')}<select name="stars" required defaultValue=""><option disabled value="">{t('Choose a rating','اختر التقييم')}</option>{[5,4,3,2,1].map(n=><option value={n} key={n}>{'★'.repeat(n)} {n}/5</option>)}</select></label><label>{t('Optional public review · checked before publication. Leave out names and contact details.','رأي عام اختياري يخضع للمراجعة. تجنب الأسماء وبيانات الاتصال.')}<textarea name="comment" minLength={10} maxLength={400}/></label><button disabled={busy}>{t('Submit anonymous rating','إرسال تقييم مجهول')}</button></form>)}
   {tab==='reports'&&x.strengths&&x.paired&&!admin&&<Homework id={x.id} work={x.homework} teacher={user?.role==='tutor'} ar={ar} busy={busy} run={run}/>}
   {x.strengths&&x.paired&&!admin&&<details><summary>{t('Lesson summary & files','ملخص الحصة والملفات')}</summary><p>{x.teacher_name} · {x.curriculum_slug} · {x.student_grade}</p><p>{x.strengths} · {x.next_steps}</p><p>{x.homework?.task} {x.homework?.due_date} {x.homework?.feedback}</p><Replays id={x.id} ar={ar}/>{modules.noteDigest&&<NoteDigest key={JSON.stringify([x.id,x.strengths,x.next_steps,x.homework])} ar={ar} notes={[x.strengths,x.next_steps,x.homework?.task,x.homework?.feedback].filter(Boolean).join('\n')}/>}<Materials booking={x.id} readonly ar={ar}/></details>}
   {x.strengths&&x.paired&&!admin&&<Archive ar={ar} id={x.id}/>}
   {x.strengths&&<div><b>{t('Strengths','نقاط القوة')}</b><p>{x.strengths}</p><b>{t('Next steps','الخطوات التالية')}</b><p>{x.next_steps}</p></div>}
   {booking&&user?.role==='tutor'&&x.status==='scheduled'&&x.intro_time&&Date.parse(x.intro_time)+(x.order_id?3600000:0)<=Date.now()&&<form onSubmit={e=>{e.preventDefault();void run('calendar',{action:'report',id:x.id,...Object.fromEntries(new FormData(e.currentTarget))})}}>
   <label>{t('Lesson subject','مادة الحصة')}<select name="subject" required defaultValue=""><option disabled value="">{t('Select subject','اختر المادة')}</option>{subjectsByCurriculum[x.curriculum_slug as CurriculumId]?.map(s=><option key={s} value={s}>{copy.subjects[s]}</option>)}</select></label>
   <label>{t('Strengths','نقاط القوة')}<input name="strengths" required minLength={5} maxLength={600}/></label>
   <label>{t('Next steps','الخطوات التالية')}<input name="next" required minLength={5} maxLength={600}/></label>
   <button disabled={busy}>{t('Complete and share report','إنهاء ومشاركة التقرير')}</button></form>}
   {admin&&!booking&&(checkOf(x.id)?<AdminOnboarding row={checkOf(x.id)!} name={x.full_name||''} refresh={()=>run()}/>:checks.failed&&<p role="alert">{t('The documents could not be loaded. Refresh the page.','تعذر تحميل المستندات. حدّث الصفحة.')}</p>)}
   {admin&&!booking&&x.status==='accepted'&&<details><summary>{t('Introduction video','فيديو تعريفي')}</summary><Materials application={x.id} ar={ar} admin={admin}/></details>}
   {admin&&!booking&&x.status==='accepted'&&<details><summary>{copy.vetting.heading} · {x.checks?.filter(k=>k in copy.vetting.steps).length||0}/4</summary>
   <form key={x.checks?.join()} onSubmit={e=>{e.preventDefault();void run('tutor-checks',{application:x.id,kinds:new FormData(e.currentTarget).getAll('kinds')})}}>
   <p>{t('Tick a check only after you have done it. Families see the ticks on the tutor’s profile.','ضع العلامة بعد إجراء الفحص فقط. ترى الأسر العلامات في ملف المعلم.')}</p>
   {vettingSteps.map(k=><label key={k}><input type="checkbox" name="kinds" value={k} defaultChecked={x.checks?.includes(k)}/> {copy.vetting.steps[k].title}. {copy.vetting.steps[k].body}</label>)}
   <button disabled={busy}>{t('Save checks','حفظ الفحوصات')}</button></form></details>}
   {admin&&!booking&&x.status==='accepted'&&<TutorPapers id={x.id}/>}
   {admin&&!booking&&!x.account_id&&x.status!=='rejected'&&<ConnectAccount id={x.id} email={x.email||''} login={x.login} busy={busy} run={run}/>}
   {admin&&!booking&&x.status==='accepted'&&x.account_id&&checkOf(x.id)&&!['publish','published'].includes(checkOf(x.id)!.stage)&&<p>{t('Publishing opens once the four documents are verified and the demo lesson is recorded.','يُتاح النشر بعد التحقق من المستندات الأربعة وتسجيل الحصة التجريبية.')}</p>}
   {admin&&!booking&&x.status==='accepted'&&x.account_id&&['publish','published'].includes(checkOf(x.id)?.stage||'')&&<details><summary>{t('Publish verified profile','نشر ملف معتمد')}</summary>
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
   {(booking?x.paired?['scheduled','closed']:['pending','contacted','closed']:['pending','reviewing','accepted','rejected']).map(v=><option key={v} value={v}>{l(v)}</option>)}</select></>}</article>)}</section>
 }
 return <>
 {user?.impersonator_id&&<ImpersonationBanner email={user.email} ar={ar}/>}
 {user?.must_change_password&&!auth&&<ForcePasswordChange ar={ar} tutor={user.role==='tutor'} refresh={()=>void run()} leave={()=>void(user.impersonator_id?backToAdmin():run('logout',{}))} leaveLabel={user.impersonator_id?t('Back to admin','العودة إلى المشرف'):t('Sign out','خروج')}/>}
 {view==='academy'&&!auth&&<Academy key={user?.email} ar={ar} role={user?.role} learners={learners}/>}
 <VerifyLink ar={ar}/>
 {auth?<SignIn view={auth} hash={hash} expired={expired} done={entered}/>:!dashboard?null:
 !user?<div className="si-wait">{error?<><p role="alert">{t('The server is not responding.','الخادم لا يستجيب.')}</p><button className="si-submit" disabled={busy} onClick={()=>run()}>{t('Try again','حاول مجدداً')}</button></>:<p role="status">{t('Loading your dashboard…','جارٍ تحميل لوحتك…')}</p>}</div>:
 user.must_change_password?null:<Desk data={data} busy={busy} run={run} tab={tab} go={go} login={()=>openSignIn()}>
 {error&&<p role="alert">{error}</p>}
 {jobs&&<div><Market inside/></div>}
 {tab==='call'&&user.role==='parent'&&<CallMe phone={user.whatsapp} students={learners.length}/>}
 {tab==='call'&&user.role!=='parent'&&<p>{t('Calls are for parent accounts.','المكالمات لحسابات أولياء الأمور.')}</p>}
 {tab==='calls'&&admin&&<Calls id={hash.split('/')[2]}/>}
 {tab==='applications'&&user.role==='tutor'&&<TutorOnboarding key={user.email} countries={Object.fromEntries((data?.applications||[]).map(a=>[a.id,a.country||'']))} version={data?.applications.length||0} refresh={()=>run()}/>}
 {user&&data&&!jobs&&<div className="mq-account">
 {notice&&<p role="status">{notice}</p>}
 {user.role==='parent'&&tab==='package'&&<Package key={hash} data={data} id={hash.split('/')[2]?.split('?')[0]||''} busy={busy} run={run}/>}
 {user.role==='parent'&&tab==='family'&&<Students key={hash} learners={learners} start={hash.split('/')[2]} refresh={()=>run()}/>}
 {user.role==='parent'&&['reports','bookings'].includes(tab)&&<div className="mt-4"><label>{t('Student','الطالب')}<select value={active?.id||''} onChange={e=>chooseStudent(e.target.value)}><option value="">{t('All students','كل الطلاب')}</option>{learners.map(s=><option key={s.id} value={s.id}>{s.nickname}</option>)}</select></label></div>}
 {tab==='settings'&&<AccountSettings key={user.email} user={user} ar={ar} refresh={()=>run()}/>}
 {tab==='slots'&&user.role==='tutor'&&(data.applications.some(a=>a.status==='accepted')?<Calendar/>:<p>{t('Your calendar opens after approval.','يتاح التقويم بعد الموافقة.')}</p>)}
 {tab==='bookings'&&<Classes role={user.role as Role} busy={busy} run={run} guide/>}
 {tab==='bookings'&&user.role==='parent'&&<Planner scheduled title={t('My lessons','حصصي')} zone={calendarZone} z={setCalendarZone} ar={ar} slots={visible.filter(b=>b.status==='scheduled'&&b.intro_time&&Date.parse(b.intro_time)+3600000>Date.now()).map(b=>({starts_at:b.intro_time!}))} detail={(_,times)=>times.length?times.map(time=><div key={time} className="pl-time">{new Date(time).toLocaleTimeString(language,{hour:'2-digit',minute:'2-digit',timeZone:'Asia/'+calendarZone})} · {visible.find(b=>b.intro_time&&Date.parse(b.intro_time)===Date.parse(time))?.teacher_name||t('Assessment','التقييم')}</div>):<p>{t('No lessons scheduled','لا توجد حصص مقررة')}</p>}/>}
 {tab==='bookings'&&queue(ordered(visible),'booking')}
 {admin&&tab==='reports'&&<section><h2>{t('Review moderation','مراجعة التعليقات')}</h2>{data.feedback?.map(f=><article key={f.booking_id}><b>★ {f.stars} · {f.moderation}</b><p dir="auto">{f.comment_text}</p>{f.moderation==='pending'&&<button disabled={busy} onClick={()=>run('calendar',{action:'moderate',id:f.booking_id,state:'published'})}>{t('Publish review','نشر التعليق')}</button>}<button disabled={busy} onClick={()=>run('calendar',{action:'moderate',id:f.booking_id,state:'hidden'})}>{t('Hide review','إخفاء التعليق')}</button></article>)}</section>}
 {tab==='reports'&&user.role==='parent'&&<WeeklyReport key={active?.id||'all'} rows={visible} students={active?[active]:learners}/>}
 {tab==='reports'&&user.role==='parent'&&<Progress ar={ar} rows={visible} student={active?.nickname}/>}
 {tab==='reports'&&queue(visible.filter(v=>v.strengths),'booking')}
 {tab==='applications'&&admin&&queue(byStage(data.applications),'application')}
 {tab==='applications'&&user.role==='tutor'&&data.applications.filter(a=>a.status==='accepted').map(a=><section key={a.id}><details><summary>{t('Introduction video','فيديو تعريفي')}</summary><Materials application={a.id} ar={ar} admin={false}/></details></section>)}
 </div>}
 </Desk>}
 </>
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

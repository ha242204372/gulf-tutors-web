import './integrated.css'
import {OfferTools,score,type Setup} from './MarketplaceHub'
import './hub.css'
import {JobShelf} from './JobShelf'
import {RequestTable} from './RequestTable'
import {HowBidding,RequestCard,Steps,useNames} from './BidFlow'
import {answered,published,bookedBid,isLapsed,isLive,isOver,isStale,liveAward,nextStep,when} from '../lib/bidFlow'
import './bids.css'
import {Chips} from './Chips'
import {studentLine,subjectName} from './Students'
import {isComplete,timeName,type Student} from '../lib/student'
import {CallOffer,useCalls} from './Calls'
import {Intro} from './Materials'
import {RequestDates} from './Planner'
import {useEffect,useState,type ReactNode} from 'react'
import {useApp} from '../context/AppContext'
import {curricula,gradesByCurriculum,subjectsByCurriculum,type CurriculumId,type SubjectId,type GradeId} from '../data/tutors'
type Offer={mine?:boolean,assessed?:boolean,paid?:string,awarded?:string,acceptBy?:string,accepted?:string,declined?:string,notSelected?:string,checks:string[],invited?:string,started?:string,promoted:boolean,diagnostic?:string,verified:boolean,rating?:number,milestones?:{week:number,objective:string,demo?:boolean,hold?:{amount:number,state:'funded'|'review'|'disputed'|'released'|'refunded',reason?:string,until?:string},evidence?:string,approved?:string}[],weekly?:string[],intro?:string,profile?:string,id:string,name:string,country:string,experience:number,plan:string,amount:number,shortlisted:boolean,booked:boolean}
export type RequestRow={saved:boolean,reach?:number|null,advised?:boolean,study_times?:string[],other_curriculum?:string,other_subject?:string,screening?:string,baseline?:string,min_budget?:number,city?:string,board?:string,learner_id?:string,cancelled?:boolean,target_grade?:string,exam_date?:string,id:string,curriculum:CurriculumId,subject:SubjectId,grade:GradeId,goal:string,state:string,first_slot:string,sessions:number,budget:number,currency:string,female_only:boolean,offers:Offer[]}
type Act=(body:object)=>void
const pages=['new','bids']
export function Market({inside=false}:{inside?:boolean}){
 const {t,language,currency}=useApp(),names=useNames()
 const tr=(en:string,ar:string)=>language==='ar'?ar:en
 const [students,setStudents]=useState<Student[]>([])
 const [role,setRole]=useState<string>(),[rows,setRows]=useState<RequestRow[]>([]),[busy,wait]=useState(false),[notice,msg]=useState('')
 const [page,turn]=useState(()=>location.hash.split('/')[1]||'')
 const [zone,setZone]=useState(currency==='AED'?'Dubai':'Riyadh')
 const [credits,balance]=useState(0),[sort,sortBy]=useState(''),[tab,pick]=useState('active')
 const [setup,configure]=useState<Setup>({demo:false,video:false,payments:'off',fee:0})
 const parent=role==='parent',teacher=role==='tutor'
 const posting=page==='new'&&parent
 const {lists:calls}=useCalls(parent)
 const offer=parent&&calls&&<CallOffer call={calls.calls[0]}/>
 // A link may carry the request, or one of its bids (notifications do).
 const row=page&&!pages.includes(page)?rows.find(r=>r.id===page||r.offers.some(b=>b.id===page)):undefined
 const at=(iso:string)=>when(iso,language,zone)
 function fill(data:{setup:Setup,remaining?:number,role?:string,requests:RequestRow[],learners?:Student[]}){
  configure(data.setup||{demo:false,video:false,payments:'off',fee:0});balance(data.remaining??0);setRole(data.role||'');setRows(data.requests);setStudents(data.learners||[])
 }
 useEffect(()=>{
  if(!role||posting||busy)return
  const controller=new AbortController()
  const timer=setInterval(async()=>{
   if(document.hidden)return
   try{const r=await fetch('/api/market',{signal:controller.signal});if(r.ok)fill(await r.json())}catch{}
  },10000)
  return ()=>{clearInterval(timer);controller.abort()}
 },[role,posting,busy])
 async function load(body?:{action:string}&Record<string,unknown>){
  wait(true);msg('')
  try{
   let done=''
   if(body){
    const res=await fetch('/api/market',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    if(!res.ok){
     done=res.status===429?tr('You have used your 10 bids for this month.','استخدمت عروضك العشرة لهذا الشهر.'):res.status===409?tr('This changed a moment ago, or the time is already taken. The page now shows the latest.','تغير هذا قبل لحظات أو أن الموعد محجوز. تعرض الصفحة الآن آخر تحديث.'):tr('Check your answers. Do not include phone numbers, emails or links.','راجع إجاباتك. لا تضف أرقام هواتف أو بريداً أو روابط.')
     if(res.status!==409){msg(done);return}
    }else done=({create:tr('Request posted. We check it first, then tutors can bid.','تمت إضافة الطلب. نراجعه أولاً ثم يقدم المعلمون عروضهم.'),offer:tr('Bid sent.','أُرسل العرض.'),withdraw:tr('Bid withdrawn. Your credit is back.','سُحب العرض وأُعيد رصيدك.'),book:tr('Tutor chosen. They have 36 hours to accept.','تم اختيار المعلم. لديه ٣٦ ساعة للقبول.'),accept:tr('Accepted. The free assessment is booked.','تم القبول وحُجز التقييم المجاني.'),close:tr('Request closed.','أُغلق الطلب.')} as Record<string,string>)[body.action]||tr('Saved','تم الحفظ')
    if(res.ok&&body.action==='create')location.hash='jobs'
   }
   const response=await fetch('/api/market')
   if(!response.ok)throw Error()
   const data=await response.json()
   if(done&&body?.action==='publish'){const row=(data.requests as RequestRow[]).find(r=>r.id===body.id);if(row?.state==='open')done=published(row,tr)}
   fill(data);msg(done)
  }catch{setRole(r=>r||'');msg(tr('Could not connect. Try again.','تعذر الاتصال. حاول مجدداً.'))}finally{wait(false)}
 }
 const act:Act=b=>void load(b as {action:string})
 useEffect(()=>{const refresh=()=>void load();refresh();window.addEventListener('session-change',refresh);return()=>window.removeEventListener('session-change',refresh)},[])
 useEffect(()=>{
  const sync=()=>{turn(location.hash.split('/')[1]||'');msg('');window.scrollTo(0,0)}
  window.addEventListener('hashchange',sync)
  return()=>window.removeEventListener('hashchange',sync)
 },[])
 if(role===undefined)return <section id="jobs" className="marketplace job-page bf"><p role="status">{notice||tr('Loading…','جارٍ التحميل…')}</p></section>
 if(!role)return <section id="jobs" className="marketplace job-page bf public"><div className="job-width">
  <div className="bf-head"><h1>{tr('Tutors bid. You choose.','المعلمون يقدمون العروض وأنت تختار.')}</h1><button className="bf-btn" onClick={()=>window.dispatchEvent(new Event('account-open'))}>{tr('Sign in to post a request','سجل الدخول لإضافة طلب')}</button></div>
  {notice&&<p role="status">{notice}</p>}<HowBidding/></div></section>
 const active=rows.filter(r=>!isOver(r)),over=rows.filter(isOver)
 const status=notice&&<p role="status" className="bf-note">{notice}</p>
 const student=(id?:string)=>students.find(s=>s.id===id)?.nickname
 return <section id="jobs" className={'marketplace job-page bf'+(inside?'':' public')}><div className={inside?'':'job-width'}>
 {posting?<>
  <div className="bf-head"><h1>{tr('Post a request','أضف طلباً')}</h1><a className="bf-link" href="#jobs">{tr('Cancel','إلغاء')}</a></div>{status}{offer}
  <PostRequest key={location.hash} {...{students,zone,setZone,busy,act,msg}}/>
 </>:page&&!pages.includes(page)?<>
  <a className="bf-link" href="#jobs">{tr('←','→')}&nbsp;{parent?tr('My requests','طلباتي'):teacher?tr('All jobs','كل الطلبات'):tr('All requests','كل الطلبات')}</a>
  {status}{row?<Detail key={row.id} row={row} {...{role,setup,busy,act,msg,zone,setZone,sort,sortBy,student,tr,at}} refresh={()=>void load()}/>:!busy&&<p>{tr('This request is no longer available.','هذا الطلب لم يعد متاحاً.')}</p>}
 </>:parent?<>
  <div className="bf-head"><h1>{tr('My requests','طلباتي')}</h1><a className="bf-btn" href="#jobs/new">{tr('Post a request','أضف طلباً')}</a></div>{status}
  {!rows.length&&<><h2>{tr('Tutors bid. You choose.','المعلمون يقدمون العروض وأنت تختار.')}</h2><HowBidding/><div style={{height:18}}/>{offer}</>}
  {over.length>0&&<div className="bf-tabs">{[['active',tr('Active','الحالية'),active.length],['over',tr('Closed','المغلقة'),over.length]].map(([k,label,n])=><button key={k} aria-pressed={tab===k} onClick={()=>pick(String(k))}>{label} {n}</button>)}</div>}
  {(tab==='over'&&over.length?over:active).map(r=><RequestCard key={r.id} row={r} role="parent" zone={zone} student={student(r.learner_id)}/>)}
 </>:teacher?<>
  <div className="bf-head"><div><h1>{tr('Find jobs','ابحث عن طلبات')}</h1><p className="bf-mute">{credits} / 10 {tr('bids left this month','عروض متبقية هذا الشهر')}</p></div></div>{status}
  <JobShelf rows={rows} zone={zone} busy={busy} start={page==='bids'?'bids':'open'} save={v=>act({action:'saveJob',id:v.id,saved:!v.saved})}/>
 </>:<>
  <div className="bf-head"><h1>{tr('Requests','الطلبات')}</h1></div>{status}
  {rows.length?<RequestTable rows={rows.filter(v=>!v.cancelled)} role={role} act={act} tr={tr} language={language} zone={zone} subject={names.subject} learnerName={id=>student(id)||'—'} curriculumName={r=>(r.curriculum as string)==='other'?r.other_curriculum||'':t.curricula[r.curriculum]}/>:<p>{tr('No requests yet.','لا توجد طلبات بعد.')}</p>}
 </>}
 </div></section>

}
type Tools={role:string,setup:Setup,busy:boolean,act:Act,tr:(en:string,ar:string)=>string,at:(iso:string)=>string,refresh:()=>void}
function Detail({row:v,msg,zone,setZone,sort,sortBy,student,...tools}:Tools&{row:RequestRow,msg:(s:string)=>void,zone:string,setZone:(s:string)=>void,sort:string,sortBy:(s:string)=>void,student:(id?:string)=>string|undefined}){
  const {role,busy,act,tr,at}=tools,{language}=useApp(),names=useNames()
  const parent=role==='parent',teacher=role==='tutor',admin=role==='admin'
  const next=nextStep(v,role,tr,at),booked=bookedBid(v),award=liveAward(v)
  const canClose=['pending','open'].includes(v.state)&&!booked&&(admin||parent&&!award)
  const bids=[...v.offers].sort((a,b)=>sort==='price'?a.amount-b.amount:sort==='rating'?Number(b.rating||0)-Number(a.rating||0):sort==='years'?b.experience-a.experience:Number(b.shortlisted)-Number(a.shortlisted)||score(b)-score(a))
  const others=booked?bids.filter(b=>b!==booked):[]
  const goal:Record<string,string>={exam:tr('Exam preparation','الاستعداد للاختبار'),revision:tr('Mock exam review','مراجعة الاختبار التجريبي'),foundation:tr('Build foundations','تأسيس المهارات')}
  const facts=[[tr('First lesson','أول حصة'),at(v.first_slot)],[tr('Lessons','الحصص'),v.sessions+' '+tr('in four weeks','في أربعة أسابيع')],[tr('Budget','الميزانية'),v.currency+' '+(v.min_budget?v.min_budget+' – ':'')+v.budget],[tr('Goal','الهدف'),goal[v.goal]],[tr('Student','الطالب'),parent&&student(v.learner_id)],[tr('Score','الدرجة'),[v.baseline,v.target_grade].filter(Boolean).join(' → ')],[tr('Exam','الاختبار'),v.exam_date&&new Date(v.exam_date).toLocaleDateString(language==='ar'?'ar-SA-u-ca-gregory':'en-GB',{dateStyle:'medium',timeZone:'UTC'})],[tr('Best study time','أفضل وقت للدراسة'),v.study_times?.map(x=>timeName(x,tr)).join(tr(', ','، '))],[tr('City','المدينة'),v.city],[tr('Tutor','المعلم'),v.female_only&&tr('Female only','معلمة فقط')]].filter(f=>f[1]) as [string,ReactNode][]
  const unclassified=(v.curriculum as string)==='other'||(v.subject as string)==='other'
  const here=next.href==='#jobs/'+v.id
  return <>
  <div className="bf-card" style={{marginTop:10}}>
   <div className="bf-line"><div><h1>{names.subject(v)}</h1><p className="bf-mute">{names.curriculum(v)} · {names.grade(v)}</p></div>
   {teacher&&!v.offers.length&&v.state==='open'&&<button className="bf-btn quiet" disabled={busy} onClick={()=>act({action:'saveJob',id:v.id,saved:!v.saved})}>{v.saved?tr('Saved ✓','محفوظ ✓'):tr('Save','حفظ')}</button>}</div>
   {(!teacher||v.offers.length>0)&&<Steps row={v}/>}
   <div className="bf-next"><span>{next.text}</span>{next.href&&!here&&<a className="bf-btn" href={next.href}>{next.label}</a>}</div>
   {parent&&!v.cancelled&&isStale(v)&&!award&&<form className="bf-group" onSubmit={e=>{e.preventDefault();const slot=String(new FormData(e.currentTarget).get('slot')||'');if(!slot){msg(tr('Choose a day and time.','اختر اليوم والوقت.'));return}act({action:'retime',id:v.id,slot:slot+(zone==='Dubai'?'+04:00':'+03:00')})}}><RequestDates zone={zone} z={setZone} ar={language==='ar'}/><button className="bf-btn" disabled={busy}>{tr('Save new time','حفظ الوقت الجديد')}</button></form>}
   <dl className="bf-facts">{facts.map(([k,x])=><div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
   {v.advised&&!v.cancelled&&['pending','open'].includes(v.state)&&!booked&&<p className="bf-mute" style={{marginTop:14}}>{parent?<>{tr('Our advisor wrote this after your call. If something is wrong, close it and ','كتب مستشارنا هذا الطلب بعد مكالمتك. إن كان فيه خطأ فأغلقه و')}<a className="bf-inline" href="#dashboard/call">{tr('ask for another call','اطلب مكالمة أخرى')}</a>.</>:tr('Written by the team after a call with the parent. The parent chooses the tutor.','كتبه الفريق بعد مكالمة مع ولي الأمر، وولي الأمر يختار المعلم.')}</p>}
   {admin&&v.screening&&<p className="bf-mute" style={{marginTop:14}}>{tr('Question for tutors','سؤال للمعلمين')}: {v.screening}</p>}
   {(canClose||admin&&v.state==='pending'||v.cancelled&&parent)&&<div className="bf-actions">
    {v.cancelled&&parent&&<a className="bf-btn" href="#jobs/new">{tr('Post a new request','أضف طلباً جديداً')}</a>}
    {admin&&v.state==='pending'&&(unclassified?<span className="bf-mute">{tr('Set the curriculum and subject in the request list, then publish.','حدد المنهج والمادة في قائمة الطلبات ثم انشر.')}</span>:<button className="bf-btn" disabled={busy} onClick={()=>act({id:v.id,action:'publish'})}>{tr('Publish to tutors','انشر للمعلمين')}</button>)}
    {canClose&&<button className="bf-link" disabled={busy} onClick={()=>{if(confirm(tr('Close this request? Tutors can no longer bid on it.','إغلاق هذا الطلب؟ لن يتمكن المعلمون من تقديم العروض.')))act({id:v.id,action:'close'})}}>{tr('Close request','إغلاق الطلب')}</button>}</div>}
  </div>
  {teacher&&v.state==='open'&&!v.offers.length&&!isStale(v)&&<BidForm v={v} {...tools}/>}
  {!teacher&&v.offers.length>0&&<div className="bf-line" style={{margin:'28px 0 14px'}}><h2>{booked?tr('Your tutor','معلمك'):v.offers.length+' '+(v.offers.length===1?tr('bid','عرض'):tr('bids','عروض'))}</h2>
   {!booked&&v.offers.length>1&&<select aria-label={tr('Sort bids','ترتيب العروض')} value={sort} onChange={e=>sortBy(e.target.value)}><option value="">{tr('Best match first','الأنسب أولاً')}</option><option value="price">{tr('Lowest price','الأقل سعراً')}</option><option value="rating">{tr('Highest rating','الأعلى تقييماً')}</option><option value="years">{tr('Most experience','الأكثر خبرة')}</option></select>}</div>}
  <div className="bf-bids">{(booked?[booked]:bids).map(b=><BidCard key={b.id} v={v} b={b} award={award} {...tools}/>)}</div>
  {others.length>0&&<details style={{marginTop:20}}><summary>{tr('Other bids','العروض الأخرى')} · {others.length}</summary><div className="bf-bids">{others.map(b=><BidCard key={b.id} v={v} b={b} award={award} {...tools}/>)}</div></details>}
  </>
 }
function BidForm({v,busy,act,tr}:Tools&{v:RequestRow}){
 const [amount,quote]=useState(v.budget)
 const weeks=[tr('Find the gaps with a short test','تحديد الفجوات باختبار قصير'),tr('Practise the weak topics','التدرب على المواضيع الضعيفة'),tr('Timed mock paper','اختبار تجريبي بوقت محدد'),tr('Review and next steps','مراجعة وخطوات تالية')]
 return <form className="bf-card bf-form" onSubmit={e=>{e.preventDefault();const d=new FormData(e.currentTarget);act({id:v.id,action:'offer',diagnostic:d.get('diagnostic'),amount,weekly:d.getAll('week')})}}>
  <div><h2>{tr('Your bid','عرضك')}</h2><p className="bf-mute">{tr('Uses 1 of your 10 monthly bids. Do not include contact details.','يستخدم ١ من عروضك العشرة الشهرية. لا تضف بيانات تواصل.')}</p></div>
  <label><span>{tr('Price for','السعر مقابل')} {v.sessions} {tr('lessons','حصص')} · {v.currency}</span><input name="amount" type="number" required min={Math.max(50,v.min_budget||0)} max={v.budget} value={amount||''} onChange={e=>quote(Number(e.target.value))}/>
  <small className="bf-mute">{v.currency} {(amount/v.sessions).toFixed(2)} / {tr('lesson','حصة')} · {tr('Family budget up to','ميزانية الأسرة حتى')} {v.budget}</small></label>
  <label><span>{v.screening||tr('How will you find the learning gaps?','كيف ستحدد الفجوات؟')}</span><textarea required name="diagnostic" minLength={8} maxLength={350} rows={3}/></label>
  <div><span style={{fontWeight:700}}>{tr('Your four-week plan','خطتك لأربعة أسابيع')}</span><div className="bf-two" style={{marginTop:10}}>{weeks.map((w,i)=><label key={i}><span>{tr('Week','الأسبوع')} {i+1}</span><textarea required name="week" minLength={5} maxLength={200} rows={2} placeholder={w}/></label>)}</div></div>
  <div><button className="bf-btn" disabled={busy}>{tr('Send bid','إرسال العرض')}</button></div></form>
}
function BidCard({v,b,award,...tools}:Tools&{v:RequestRow,b:Offer,award?:Offer}){
 const {role,setup,busy,act,tr,at,refresh}=tools,{language}=useApp()
 const parent=role==='parent',teacher=role==='tutor',admin=role==='admin'
 const [reason,why]=useState('')
 const open=v.state==='open'&&!v.cancelled&&Date.parse(v.first_slot)>Date.now()&&!bookedBid(v)
 const state=b.paid?tr('Plan paid','تم دفع الخطة'):b.booked?tr('Chosen','تم الاختيار'):isLive(b)?tr('Waiting for the tutor until ','بانتظار المعلم حتى ')+at(b.acceptBy!):b.declined?tr('Tutor declined','رفض المعلم'):isLapsed(b)?tr('Tutor did not answer in time','لم يرد المعلم في الوقت'):b.notSelected?tr('Not chosen','لم يتم اختياره'):b.shortlisted?tr('On your shortlist','في قائمتك'):''
 const can=open&&!award&&!b.accepted&&!b.declined&&!b.notSelected
 const plan=b.weekly?.length?<ol className="bf-plan">{b.weekly.map((x,i)=><li key={i}>{x}</li>)}</ol>:<p className="whitespace-pre-wrap" dir="auto">{b.plan}</p>
 return <article id={'offer-'+b.id} className={'bf-card'+(b.booked||isLive(b)?' chosen':'')}>
  <div className="bf-line"><div><h3>{teacher?tr('Your bid','عرضك'):b.name}</h3>{!teacher&&<p className="bf-mute">{b.rating?'★ '+b.rating+' · ':''}{b.experience} {tr('years teaching','سنوات تدريس')} · {b.country}</p>}</div>
  <div className="bf-price">{v.currency} {b.amount.toLocaleString('en-US')}<small>{v.currency} {(b.amount/v.sessions).toFixed(2)} / {tr('lesson','حصة')}</small></div></div>
  {(state&&!teacher||b.verified&&!teacher)&&<div className="bf-tags">{state&&<span className={'bf-tag'+(b.booked||isLive(b)?' act':'')}>{state}</span>}{b.verified&&<span className="bf-tag">✓ {tr('Approved tutor','معلم معتمد')}</span>}</div>}
  {b.diagnostic&&<p style={{marginTop:12}} dir="auto">{b.diagnostic}</p>}
  {b.booked&&b.milestones&&!v.cancelled?<details className="job-weeks" open={!!b.paid||setup.demo}><summary>{tr('Weekly plan','الخطة الأسبوعية')} · {b.milestones.filter(m=>m.approved).length}/4 {tr('done','منجز')}</summary>
 {b.milestones.map(m=><div key={m.week} className="job-week"><small>{m.approved?tr('Approved','مقبول'):m.evidence?tr('Ready for review','بانتظار المراجعة'):tr('Upcoming','قادم')}</small><b>{m.week} · {m.objective}</b><p>{m.evidence}</p>
 {m.demo&&(m.hold||parent&&!m.approved&&b.milestones?.find(x=>!x.approved)?.week===m.week)&&<section className="demo-hold">
 <small>{tr('DEMO PAYMENT · No money moves','دفع تجريبي · لا يتم تحويل أموال')}</small>
 <div className="flex flex-wrap gap-3 justify-between"><strong>{v.currency} {((m.hold?.amount??b.amount*25)/100).toFixed(2)}</strong>
 {m.hold&&<strong>{{funded:tr('Held for this week','محجوز لهذا الأسبوع'),review:tr('24-hour review','مراجعة ٢٤ ساعة'),disputed:tr('Dispute open · paused','نزاع مفتوح'),released:tr('Simulated release','تحرير تجريبي'),refunded:tr('Simulated refund','استرداد تجريبي')}[m.hold.state]}</strong>}</div>
 {!m.hold&&parent&&<><p>{tr('One quarter of the package. Approval starts a 24-hour review.','ربع الباقة. تبدأ مراجعة لمدة ٢٤ ساعة بعد الموافقة.')}</p>
 <button disabled={busy} onClick={()=>act({action:'fundDemo',id:v.id,offer:b.id,week:m.week})}>{tr('Simulate hiring · Fund week','تجربة التعاقد · تمويل الأسبوع')} {m.week}</button></>}
 {m.hold?.state==='review'&&m.hold.until&&<p>{tr('Review ends','تنتهي المراجعة')} {new Date(m.hold.until).toLocaleString(language==='ar'?'ar-SA':'en-GB',{timeZone:'Asia/Riyadh'})} · {tr('Riyadh','الرياض')}</p>}
 {m.hold?.reason&&<p>{m.hold.reason}</p>}
 {parent&&m.hold&&['funded','review'].includes(m.hold.state)&&<details><summary>{tr('Raise a dispute','فتح نزاع')}</summary><form onSubmit={e=>{e.preventDefault();void act({action:'disputeDemo',id:v.id,offer:b.id,week:m.week,reason:new FormData(e.currentTarget).get('reason')})}}><textarea required minLength={8} maxLength={350} name="reason" aria-label={tr('Reason','السبب')} placeholder={tr('What needs to be resolved?','ما المشكلة؟')}/><button disabled={busy}>{tr('Pause release','إيقاف التحويل')}</button></form></details>}
 {admin&&m.hold?.state==='disputed'&&<button disabled={busy} onClick={()=>act({action:'refundDemo',id:v.id,offer:b.id,week:m.week})}>{tr('Resolve with demo refund','استرداد تجريبي')}</button>}
 </section>}
 {m.approved||m.hold?.state==='disputed'?null:teacher?<form onSubmit={e=>{e.preventDefault();void act({action:'evidence',id:v.id,offer:b.id,week:m.week,evidence:new FormData(e.currentTarget).get('evidence')})}}><textarea name="evidence" required minLength={8} maxLength={350} defaultValue={m.evidence}/><button disabled={busy}>{tr('Share progress','مشاركة التقدم')}</button></form>:parent&&m.evidence?<button disabled={busy} onClick={()=>act({action:'approveWeek',id:v.id,offer:b.id,week:m.week})}>{tr('Approve progress','اعتماد التقدم')}</button>:null}</div>)}
  </details>:<details><summary>{tr('Four-week plan','خطة أربعة أسابيع')}</summary>{plan}</details>}
  {(b.profile||b.intro)&&!teacher&&<details><summary>{tr('About the tutor','عن المعلم')}</summary>{b.profile&&<p>{b.profile}</p>}{b.intro&&<Intro id={b.intro} ar={language==='ar'}/>}</details>}
  <OfferTools {...{role,setup,tr,b}} active={!v.cancelled&&Date.parse(v.first_slot)>Date.now()&&(v.state==='open'||b.booked)} refresh={refresh}/>
  <div className="bf-actions">
   {teacher&&isLive(b)&&<><button className="bf-btn" disabled={busy} onClick={()=>act({action:'accept',id:v.id,offer:b.id})}>{tr('Accept and book assessment','اقبل واحجز التقييم')}</button><button className="bf-btn quiet" disabled={busy} onClick={()=>{if(confirm(tr('Decline? The family will choose another tutor.','رفض؟ ستختار الأسرة معلماً آخر.')))act({action:'decline',id:v.id,offer:b.id})}}>{tr('Decline','رفض')}</button></>}
   {teacher&&open&&!b.shortlisted&&!b.awarded&&!answered(b)&&!b.invited&&<button className="bf-link" disabled={busy} onClick={()=>{if(confirm(tr('Withdraw this bid? Your credit comes back.','سحب هذا العرض؟ سيُعاد رصيدك.')))act({action:'withdraw',id:v.id,offer:b.id})}}>{tr('Withdraw bid','سحب العرض')}</button>}
   {(parent||admin)&&can&&<>
    {admin&&b.shortlisted&&<label style={{width:'100%'}}>{tr('Reason for choosing for the family (10+ characters)','سبب الاختيار نيابة عن الأسرة (١٠ أحرف على الأقل)')}<input value={reason} maxLength={300} onChange={e=>why(e.target.value)}/></label>}
    {b.shortlisted&&<button className="bf-btn" disabled={busy||admin&&reason.trim().length<10} onClick={()=>{if(confirm(tr('Choose this tutor? They have 36 hours to accept. The free assessment is then booked for ','اختيار هذا المعلم؟ لديه ٣٦ ساعة للقبول. ثم يُحجز التقييم المجاني في ')+at(v.first_slot)))act({action:'book',id:v.id,offer:b.id,...(admin?{reason:reason.trim()}:{})})}}>{tr('Choose this tutor','اختر هذا المعلم')}</button>}
    <button className={b.shortlisted?'bf-link':'bf-btn quiet'} disabled={busy} onClick={()=>act({action:'shortlist',id:v.id,offer:b.id})}>{b.shortlisted?tr('Remove from shortlist','إزالة من القائمة'):tr('Shortlist','أضف للقائمة المختصرة')}</button></>}
  </div></article>
}
/** The two-step request form. `advisor` is a team member filling it in for a parent during a call. */
export function PostRequest({students,zone,setZone,busy,act,msg,advisor}:{advisor?:boolean,students:Student[],zone:string,setZone:(s:string)=>void,busy:boolean,act:Act,msg:(s:string)=>void}){
 const {t,language,finder:search,currency:shown}=useApp()
 const tr=(en:string,ar:string)=>language==='ar'?ar:en
 // What the team member searched for, and the currency they browse in, say nothing about the parent.
 const finder:Partial<typeof search>=advisor?{}:search
 const [paid,pay]=useState(zone==='Dubai'?'AED':'SAR'),currency=advisor?paid:shown
 const [cur,choose]=useState<string>(finder.curriculum||''),[subject,study]=useState<string>(finder.subject||''),[grade,level]=useState<string>(finder.grade||''),[goal,aim]=useState('exam'),[learner,who]=useState('')
 const [course,nameCourse]=useState(''),[topic,nameTopic]=useState(''),[full,showAll]=useState(false)
 const child=students.find(s=>s.id===learner)
 // A complete profile answers curriculum, class and subjects. "Change" opens every choice again.
 const short=isComplete(child)&&!full
 const [step,move]=useState(1),[budget,quote]=useState(800),[volume,lessons]=useState('8')
 function selectStudent(id:string){
  who(id);showAll(false)
  const s=students.find(v=>v.id===id)
  if(!s||!isComplete(s))return
  choose(s.curriculum!);level(s.grade!);nameCourse(s.other_curriculum||'');nameTopic(s.other_subject||'')
  study(s.subjects!.length===1?s.subjects![0]:s.subjects!.includes(subject)?subject:'')
 }
 // The link from a student's card names the student. With one student there is nothing to ask.
 useEffect(()=>{
  const first=students.length===1?students[0]:students.find(s=>s.id===location.hash.split('/')[2])
  if(!learner&&first)selectStudent(first.id)
 },[students])
 const other=cur==='other',known=cur as CurriculumId
 const question=tr('How will you find and fix my child’s weakest topic?','كيف ستحدد أضعف موضوع لدى طفلي وتعالجه؟')
 function swap(v:string){choose(v);const next=v as CurriculumId;if(v==='other')study('other');else if(!subjectsByCurriculum[next].includes(subject as SubjectId))study('');if(!gradesByCurriculum[v==='other'?'igcse':next].includes(grade as GradeId))level('')}
 function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault()
  if(step===1){msg('');move(2);window.scrollTo(0,0);return}
  const d=Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>
  if(!d.slot){msg(tr('Choose the day and time of the first lesson.','اختر يوم ووقت أول حصة.'));window.scrollTo(0,0);return}
  act({action:'create',curriculum:cur,subject,grade,goal,learner:learner||undefined,other_curriculum:course,other_subject:topic,baseline:d.baseline,target:d.target,board:cur==='igcse'?d.board:'',city:d.city,screening:d.screening?.trim()||question,female:!!d.female,sessions:Number(volume),budget,currency,zone,exam:d.exam,slot:d.slot+(zone==='Dubai'?'+04:00':'+03:00')})
 }
 return <form className="bf-card bf-form" onSubmit={submit}>
  <p className="bf-mute">{tr('Step','الخطوة')} {step} / 2</p>
  <div className="bf-form" hidden={step!==1} style={step!==1?{display:'none'}:undefined}>
   {students.length>1&&<Chips name="learner" legend={tr('Who is it for?','لمن الطلب؟')} value={learner} change={selectStudent} options={students.map(s=>[s.id,s.nickname])}/>}
   {!advisor&&!isComplete(child)&&<p className="bf-mute">{students.length?child&&tr('Tip: save the class and subjects once, and this step is filled in for you. ','نصيحة: احفظ الصف والمواد مرة واحدة لتُملأ هذه الخطوة تلقائياً. '):tr('Tip: add the student once, and this step is filled in for you. ','نصيحة: أضف الطالب مرة واحدة لتُملأ هذه الخطوة تلقائياً. ')}{(!students.length||child)&&<a className="bf-link" href={'#dashboard/family'+(child?'/'+child.id:'')}>{child?tr('Add class and subjects','أضف الصف والمواد'):tr('Add a student','أضف طالباً')}</a>}</p>}
   {short&&<><div className="bf-line bf-from"><div><b>{child!.nickname}</b><p className="bf-mute">{studentLine(child!,t)}</p></div><button type="button" className="bf-link" onClick={()=>showAll(true)}>{tr('Change','تغيير')}</button></div>
    <Chips name="subject" legend={t.finder.subject} value={subject} change={study} options={child!.subjects!.map(v=>[v,subjectName(v,child!,t)])}/></>}
   {!short&&<><Chips name="curriculum" legend={t.finder.curriculum} value={cur} change={swap} options={[...curricula.map(v=>[v,t.curricula[v]] as [string,string]),['other',tr('Other','أخرى')]]}/>
   {cur&&!other&&<Chips name="subject" legend={t.finder.subject} value={subject} change={study} options={[...subjectsByCurriculum[known].map(v=>[v,t.subjects[v]] as [string,string]),['other',tr('Other','أخرى')]]}/>}
   {other&&<label><span>{tr('Which course?','أي منهج؟')}</span><input name="other_curriculum" required maxLength={120} value={course} onChange={e=>nameCourse(e.target.value)}/></label>}
   {(other||subject==='other')&&<label><span>{tr('Which subject?','أي مادة؟')}</span><input name="other_subject" required maxLength={120} value={topic} onChange={e=>nameTopic(e.target.value)}/></label>}
   {cur&&<Chips name="grade" legend={t.finder.grade} value={grade} change={level} options={gradesByCurriculum[other?'igcse':known].map(v=>[v,t.grades[v]])}/>}</>}
   <Chips name="goal" legend={tr('Goal','الهدف')} value={goal} change={aim} options={[['exam',tr('Exam preparation','الاستعداد للاختبار')],['revision',tr('Mock exam review','مراجعة الاختبار التجريبي')],['foundation',tr('Build foundations','تأسيس المهارات')]]}/>
  </div>
  <div className="bf-form" hidden={step!==2} style={step!==2?{display:'none'}:undefined}>
   {advisor&&<Chips name="currency" legend={tr('Currency','العملة')} value={currency} change={pay} options={[['SAR',tr('Saudi riyal (SAR)','ريال سعودي')],['AED',tr('UAE dirham (AED)','درهم إماراتي')]]}/>}
   <Chips name="sessions" legend={tr('Lessons in four weeks','الحصص في أربعة أسابيع')} value={volume} change={lessons} options={['4','8','12','16'].map(n=>[n,n])}/>
   <label><span>{advisor?tr('The parent’s highest budget for these lessons','أعلى ميزانية لولي الأمر لهذه الحصص'):tr('Your highest budget for these lessons','أعلى ميزانية لهذه الحصص')} · {currency}</span><input name="budget" type="number" min="50" max="30000" required={step===2} value={budget||''} onChange={e=>quote(Number(e.target.value))}/><small className="bf-mute">{currency} {(budget/Number(volume)).toFixed(2)} / {tr('lesson','حصة')}</small></label>
   <div><span style={{fontWeight:700}}>{tr('First lesson (free assessment)','أول حصة (تقييم مجاني)')}</span>{!!child?.study_times?.length&&<p className="bf-mute">{child.nickname}: {child.study_times.map(v=>timeName(v,tr)).join(tr(', ','، '))}</p>}<RequestDates zone={zone} z={setZone} ar={language==='ar'}/></div>
   <label><input type="checkbox" name="female" defaultChecked={finder.femaleOnly}/> {tr('Female tutor only','معلمة فقط')}</label>
   <details><summary>{tr('More details (optional)','تفاصيل أكثر (اختياري)')}</summary><div className="bf-two">
    <label><span>{tr('Score now','الدرجة الحالية')}</span><input name="baseline" placeholder="C, 6, 65%" pattern="A[*]|[A-F]|[0-9]{1,2}%?|100%?" maxLength={5}/></label>
    <label><span>{tr('Target score','الدرجة المستهدفة')}</span><input name="target" dir="ltr" maxLength={5} pattern="A[*]|[A-F]|[1-9][0-9]?%?|100%?" placeholder="A*, 7, 95%"/></label>
    {cur==='igcse'&&<label><span>{tr('Exam board','مجلس الامتحان')}</span><select name="board" defaultValue=""><option value="">—</option><option>Cambridge</option><option>Edexcel</option></select></label>}
    <label><span>{tr('City','المدينة')}</span><select name="city" defaultValue=""><option value="">—</option>{['Riyadh','Dammam','Jeddah','Dubai','Abu Dhabi','Sharjah','Doha','Kuwait City'].map(x=><option key={x}>{x}</option>)}</select></label>
    <label style={{gridColumn:'1/-1'}}><span>{tr('One question for every tutor','سؤال واحد لكل معلم')}</span><input name="screening" minLength={8} maxLength={350} defaultValue={question}/></label></div></details>
  </div>
  <div className="bf-actions">{step===2&&<button type="button" className="bf-btn quiet" onClick={()=>move(1)}>{tr('Back','رجوع')}</button>}<button className="bf-btn" disabled={busy}>{step===1?tr('Next: time and budget','التالي: الوقت والميزانية'):advisor?tr('Send to tutors','أرسل إلى المعلمين'):tr('Post request','أضف الطلب')}</button></div>
 </form>
}

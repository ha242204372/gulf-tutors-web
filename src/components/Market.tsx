import {MarketplaceHub,OfferTools,score,type Setup} from './MarketplaceHub'
import './hub.css'
import {JobShelf} from './JobShelf'
import './bids.css'
import {Intro} from './Materials'
import {RequestDates} from './Planner'
import {useEffect,useState} from 'react'
import {useApp} from '../context/AppContext'
import {curricula,gradesByCurriculum,subjectsByCurriculum,type CurriculumId,type SubjectId,type GradeId} from '../data/tutors'
type Offer={checks:string[],invited?:string,started?:string,promoted:boolean,diagnostic?:string,verified:boolean,rating?:number,milestones?:{week:number,objective:string,demo?:boolean,hold?:{amount:number,state:'funded'|'review'|'disputed'|'released'|'refunded',reason?:string,until?:string,responseDue?:string,response?:string},evidence?:string,approved?:string}[],weekly?:string[],intro?:string,profile?:string,mine?:boolean,id:string,name:string,country:string,experience:number,plan:string,amount:number,shortlisted:boolean,booked:boolean}
export type RequestRow={saved:boolean,screening?:string,baseline?:string,min_budget?:number,city?:string,board?:string,learner_id?:string,cancelled?:boolean,target_grade?:string,exam_date?:string,id:string,curriculum:CurriculumId,subject:SubjectId,grade:GradeId,goal:string,state:string,first_slot:string,sessions:number,budget:number,currency:string,female_only:boolean,offers:Offer[]}
export function Market(){
 const {t,language,finder,currency}=useApp()
 const tr=(en:string,ar:string)=>language==='ar'?ar:en
 const words:Record<string,string>={pending:tr('Awaiting review','بانتظار المراجعة'),open:tr('Open','متاح'),closed:tr('Closed','مغلق'),matched:tr('Assessment booked','تم حجز التقييم'),exam:tr('Exam preparation','الاستعداد للاختبار'),revision:tr('Mock exam review','مراجعة الاختبار التجريبي'),foundation:tr('Build foundations','تأسيس المهارات')}
 const [students,setStudents]=useState<{id:string,nickname:string}[]>([])
 const [role,setRole]=useState(''),[rows,setRows]=useState<RequestRow[]>([]),[busy,wait]=useState(false),[notice,msg]=useState(''),[posting,post]=useState(false),[cur,choose]=useState<CurriculumId>('igcse'),[zone,setZone]=useState('Riyadh')
 const [credits,balance]=useState(0),[detail,focus]=useState(location.hash.startsWith('#jobs/')?location.hash.split('/')[1]:''),[hourly,unit]=useState(false),[amount,quote]=useState(800),[volume,lessons]=useState(8)
 const rate=hourly?amount:amount/Math.max(1,volume)
 const total=hourly?amount*volume:amount
 const [step,move]=useState(1),[review,preview]=useState<Record<string,string>>({})
 const [sort,sortBy]=useState<Record<string,string>>({})

 useEffect(()=>{
  if(!detail||!rows.some(r=>r.id===detail))return
  const destination=sessionStorage.getItem('mutqan-destination')
  if(!destination)return
  const [id,part]=destination.split('/')
  if(id!==detail)return
  sessionStorage.removeItem('mutqan-destination')
  const el=document.querySelector(part==='plan'?'.job-weeks':part==='interview'?'.hub-interview':'.proposal-table, .bid-profile')
  if(el instanceof HTMLDetailsElement)el.open=true
  if(el){const timer=setTimeout(()=>el.scrollIntoView({block:'center'}),300);return()=>clearTimeout(timer)}
 },[detail,rows])
 const [setup,configure]=useState<Setup>({demo:false,video:false,payments:'off',fee:0})
 useEffect(()=>{
  if(!role||posting||busy)return
  const controller=new AbortController()
  const timer=setInterval(async()=>{
   if(document.hidden||!location.hash.startsWith('#jobs'))return
   try{const r=await fetch('/api/market',{signal:controller.signal})
    if(r.ok){const data=await r.json();if(data.role===role){setRows(data.requests);configure(data.setup);balance(data.remaining??0)}}}catch{}
  },10000)
  return ()=>{clearInterval(timer);controller.abort()}
 },[role,posting,busy])
 function rank(v:RequestRow){
  const mode=sort[v.id]
  if(mode==='selected')return v.offers.filter(o=>o.shortlisted)
  return [...v.offers].sort((a,b)=>mode==='rating'?Number(b.rating||0)-Number(a.rating||0):mode==='price'?a.amount-b.amount:mode==='years'?b.experience-a.experience:Number(b.shortlisted)-Number(a.shortlisted)||score(b)-score(a))
 }
 async function load(body?:object){
  wait(true);msg('')
  try{
   if(body){
    const res=await fetch('/api/market',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    if(!res.ok){msg(res.status===429?tr('Monthly proposal limit reached.','اكتمل عدد العروض الشهري.'):res.status===409?tr('Slot taken or request changed. Refresh and check.','الموعد محجوز أو الطلب تغير. حدّث الصفحة.'):tr('Check your access and entries. Use a future hour and omit contact details.','تحقق من صلاحياتك. اختر موعداً مستقبلياً ولا تضف بيانات اتصال.'));return}
    post(false)
    const action=(body as {action:string}).action
    if(action==='create'){location.hash='jobs';document.getElementById('jobs')?.scrollIntoView()}
    msg(action==='create'?tr('Request saved. An admin will review it before tutors can respond.','تم الحفظ. سيراجع المسؤول الطلب قبل نشره.'):action==='offer'?tr('Proposal sent. Track it here.','تم إرسال العرض.'):tr('Saved','تم الحفظ'))
   }
   const response=await fetch('/api/market')
   if(!response.ok)throw Error()
   const data=await response.json();configure(data.setup);balance(data.remaining??0);setRole(data.role||'');setRows(data.requests);setStudents(data.learners||[])
  }catch{setRows([]);setRole('');msg(tr('Connect to the marketplace API to use requests.','يتطلب استخدام الطلبات الاتصال بالخادم.'))}finally{wait(false)}
 }
 useEffect(()=>{const refresh=()=>{post(false);void load()};refresh();window.addEventListener('session-change',refresh);return()=>window.removeEventListener('session-change',refresh)},[])
 const parent=role==='parent',teacher=role==='tutor',admin=role==='admin'
 const start=()=>{location.hash=posting?'jobs':'jobs/new'}
 useEffect(()=>{
  const sync=()=>{
   const page=location.hash.split('/')[1]||''
   focus(page==='new'?'':page)
   post(page==='new'&&parent)
   if(page==='new'){move(1);unit(false);quote(800);lessons(8);choose((finder.curriculum||'igcse') as CurriculumId)}
   window.scrollTo(0,0)
  }
  sync()
  window.addEventListener('hashchange',sync)
  return()=>window.removeEventListener('hashchange',sync)
 },[role])
 return <section id="jobs" className="marketplace job-page">
 <div className="job-band"><div className="job-width">
 <div><small>MUTQAN / {tr('MARKETPLACE','سوق التعليم')}</small>
 <h1>{posting?tr('Post a request','أضف طلباً'):detail?tr('Request details','تفاصيل الطلب'):teacher?tr('Tutoring jobs','فرص التدريس'):tr('Learning requests','طلبات التعلم')}</h1>
 <p>{teacher?credits+'/10 '+tr('free proposals left this month','عروض مجانية متبقية هذا الشهر'):admin?tr('Review family requests before publishing.','راجع الطلبات قبل النشر.'):tr('Set a goal, compare plans and book a free assessment.','حدد هدفك وقارن الخطط واحجز تقييماً مجانياً.')}</p></div>
 <div className="job-controls">
 {!role&&<button onClick={()=>window.dispatchEvent(new Event('account-open'))}>{tr('Sign in or create an account','دخول أو إنشاء حساب')}</button>}
 {parent&&<button onClick={start}>{posting?tr('Cancel','إلغاء'):tr('+ Post a request','أضف طلباً')}</button>}
 {role&&!posting&&<button disabled={busy} onClick={()=>load()}>{tr('Refresh','تحديث')}</button>}
 {role&&<select aria-label="Time zone" value={zone} onChange={e=>setZone(e.target.value)}><option value="Riyadh">{tr('Saudi time','توقيت السعودية')}</option><option value="Dubai">{tr('UAE time','توقيت الإمارات')}</option></select>}
 </div></div></div>
 <div className="job-width job-content">
 {role&&!posting&&<MarketplaceHub key={detail} {...{role,setup,tr,rows,detail}} subject={r=>t.subjects[r.subject]}/>}
 {parent&&posting&&<form className="panel grid gap-4 sm:grid-cols-2 lg:grid-cols-3" onSubmit={e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget));if(step===1){move(2);return}if(!d.slot||Date.parse(String(d.slot)+(zone==='Dubai'?'+04:00':'+03:00'))<=Date.now()){msg(tr('Select a future assessment time.','اختر موعداً مستقبلياً للتقييم.'));return}if(step===2){if(total>30000||Number(d.minimum)>amount){msg(tr('Check the budget range. Maximum total is 30,000.','راجع الميزانية، الحد الأقصى ٣٠٠٠٠.'));return}msg('');preview(d as Record<string,string>);move(3);return}void load({...d,zone,action:'create',curriculum:cur,female:!!d.female,budget:total,minimum:Number(d.minimum)*(hourly?volume:1),sessions:Number(d.sessions),currency,slot:d.slot+(zone==='Dubai'?'+04:00':'+03:00')})}}>
 <div className="col-span-full"><progress className="w-full accent-teal-500" value={step} max={3}/></div>
 <div style={{display:step===1?'contents':'none'}}>
 <h3 className="col-span-full font-bold text-xl">{tr('01  ·  Learning goals','٠١  ·  أهداف التعلم')}</h3>
 {students.length>0&&<label>{tr('Student','الطالب')}<select name="learner" required defaultValue=""><option value="" disabled>{tr('Choose student','اختر الطالب')}</option>{students.map(s=><option key={s.id} value={s.id}>{s.nickname}</option>)}</select></label>}
 <label>{t.finder.curriculum}<select value={cur} onChange={e=>choose(e.target.value as CurriculumId)}>{curricula.map(v=><option key={v} value={v}>{v==='igcse'?'IGCSE / O & A Levels':t.curricula[v]}</option>)}</select></label>
 <label>{t.finder.subject}<select key={cur} name="subject" defaultValue={finder.subject}>{subjectsByCurriculum[cur].map(v=><option key={v} value={v}>{t.subjects[v]}</option>)}</select></label>
 <label>{t.finder.grade}<select key={cur} name="grade" defaultValue={finder.grade}>{gradesByCurriculum[cur].map(v=><option key={v} value={v}>{t.grades[v]}</option>)}</select></label>
 <label>{tr('Learning goal','هدف التعلم')}<select name="goal">{['exam','revision','foundation'].map(v=><option key={v} value={v}>{words[v]}</option>)}</select></label>
 <label>{tr('Current score (optional)','الدرجة الحالية')}<input name="baseline" placeholder="C, 6, 65%" pattern="A[*]|[A-F]|[0-9]{1,2}%?|100%?" maxLength={5}/></label>
 <label>{tr('Target grade or score (optional)','الدرجة المستهدفة (اختياري)')}<input name="target" dir="ltr" maxLength={5} pattern="A[*]|[A-F]|[1-9][0-9]?%?|100%?" placeholder="A*, 7, 95%"/></label>
 {cur==='igcse'&&<label>{tr('Exam board','مجلس الامتحان')}<select name="board"><option>Cambridge</option><option>Edexcel</option></select></label>}
 <label>{tr('City (optional)','المدينة (اختياري)')}<select name="city"><option value="">—</option>{['Riyadh','Dammam','Jeddah','Dubai','Abu Dhabi','Sharjah','Doha','Kuwait City'].map(x=><option key={x}>{x}</option>)}</select></label>
 <label className="col-span-full">{tr('Ask each tutor one question','سؤال لكل معلم')}<input name="screening" required minLength={8} maxLength={350} defaultValue={tr('How will you identify and address my child’s weakest topic?','كيف ستحدد وتعالج أضعف موضوع لدى طفلي؟')}/></label>
 </div><div style={{display:step===2?'contents':'none'}}>
 <h3 className="col-span-full font-bold text-xl">{tr('02  ·  Schedule & budget','٠٢  ·  المواعيد والميزانية')}</h3>
 <label>{tr('Lessons in four weeks','حصص في أربعة أسابيع')}<input name="sessions" onChange={e=>lessons(Number(e.target.value))} type="number" min="1" max="24" required value={volume||''}/></label>
 <label>{tr('Budget type','نوع الميزانية')}<select onChange={e=>{unit(e.target.value==='hour');quote(e.target.value==='hour'?100:800)}} value={hourly?'hour':'total'}><option value="total">{tr('Four-week package','باقة أربعة أسابيع')}</option><option value="hour">{tr('Per hour','بالساعة')}</option></select></label>
 <label>{tr('Maximum','الحد الأعلى')} · {currency}<input name="budget" type="number" min="50" max="30000" required value={amount||''} onChange={e=>quote(Number(e.target.value))}/></label>
 <label>{tr('Minimum (optional)','الحد الأدنى (اختياري)')} · {currency}<input key={String(hourly)} name="minimum" type="number" min="50" max={amount}/></label>
 <div className="col-span-full min-w-0"><RequestDates zone={zone} z={setZone} ar={language==='ar'}/></div>
 <label className="self-center"><input type="checkbox" name="female" defaultChecked={finder.femaleOnly}/> {tr('Female tutor only','معلمة فقط')}</label>
 <strong>{currency} {rate.toFixed(2)} / {tr('lesson','حصة')}</strong></div>
 {step===3&&<div className="col-span-full"><h3 className="text-xl font-bold">{tr('03 · Review your request','٠٣ · راجع الطلب')}</h3>
 <p>{review.board?review.board+' · IGCSE / O & A Levels':t.curricula[cur]} · {t.subjects[review.subject as SubjectId]} · {t.grades[review.grade as GradeId]} · {words[review.goal]} {review.target}</p>
 <p>{review.city&&review.city+' · '}{review.slot.replace('T',' ')} {zone} · {review.exam} {review.female&&tr('Female only','معلمة فقط')}</p>
 {review.minimum&&<p>{tr('Budget range','نطاق الميزانية')} · {currency} {review.minimum} – {review.budget} {hourly?tr('per hour','بالساعة'):tr('total','الإجمالي')}</p>}
 <p>{review.sessions} × {rate.toFixed(2)} {currency} · {tr('Total','المجموع')} {currency} {total}</p><p>{review.screening}</p></div>}
 {step>1&&<button type="button" onClick={()=>move(step-1)}>{tr('Back','رجوع')}</button>}
 <button className="self-end" disabled={busy}>{step===3?tr('Submit for review','إرسال للمراجعة'):tr('Continue','متابعة')}</button></form>}
 <p role="status">{notice}</p>
 {role&&!posting&&<div hidden={!!detail}><JobShelf role={role} rows={rows} words={words} zone={zone} busy={busy} save={v=>load({action:'saveJob',id:v.id,saved:!v.saved})}/></div>}
 {detail&&<a href="#jobs" className="block my-4">← {tr('All requests','كل الطلبات')}</a>}
 {detail&&role&&!busy&&!rows.some(v=>v.id===detail)&&<p>{tr('This request is no longer available.','هذا الطلب لم يعد متاحاً.')}</p>}
 {!posting&&detail&&rows.filter(v=>detail===v.id).map(v=><article key={v.id} className="panel"><div className="flex justify-between gap-3 flex-wrap"><h3 className="font-bold text-lg">{v.learner_id&&students.find(s=>s.id===v.learner_id)?.nickname+' · '}{t.subjects[v.subject]} · {v.board?'IGCSE / O & A Levels':t.curricula[v.curriculum]}</h3><b>{v.cancelled?tr('Assessment cancelled','تم إلغاء التقييم'):words[v.state]}</b></div>
 {teacher&&(v.saved||v.state==='open')&&<button disabled={busy} onClick={()=>load({action:'saveJob',id:v.id,saved:!v.saved})}>{v.saved?tr('Remove from saved','إزالة من المحفوظات'):tr('Save job','حفظ الطلب')}</button>}
 {!teacher&&<p>{v.screening}</p>}<p>{v.baseline&&v.target_grade&&<bdi>{v.baseline} → {v.target_grade}</bdi>}</p>
 <p>{v.city}{v.city&&v.board?' · ':''}{v.board} · {v.currency} {(v.budget/v.sessions).toFixed(2)} / {tr('lesson','حصة')}</p>
 <p>{t.grades[v.grade]} · {words[v.goal]} · {v.sessions} {tr('lessons','حصص')} · {v.currency} {v.min_budget?v.min_budget+' – ':''}{v.budget} {v.female_only&&tr('· Female tutor only','· معلمة فقط')}</p>
 <p>{v.target_grade&&!v.baseline&&<b>{tr('Target','الهدف')} <bdi>{v.target_grade}</bdi>　</b>}{v.exam_date&&<span>{tr('Exam','الاختبار')} · {new Date(v.exam_date).toLocaleDateString(language,{dateStyle:'medium',timeZone:'UTC'})}</span>}</p>
 <p>{tr('Assessment','التقييم')} · {new Date(v.first_slot).toLocaleString(language,{timeZone:'Asia/'+zone,dateStyle:'medium',timeStyle:'short'})}</p>
 {admin&&v.state==='pending'&&<button disabled={busy} onClick={()=>load({id:v.id,action:'publish'})}>{tr('Publish','نشر')}</button>}
 {admin&&['pending','open'].includes(v.state)&&<button disabled={busy} onClick={()=>load({id:v.id,action:'close'})}>{tr('Close request','إغلاق الطلب')}</button>}
 {teacher&&v.state==='open'&&!v.offers.length&&<details className="bid-editor"><summary>{tr('Propose a plan','تقديم خطة')} ↗</summary><form onSubmit={e=>{e.preventDefault();let d=new FormData(e.currentTarget);void load({id:v.id,action:'offer',diagnostic:d.get('diagnostic'),amount:Number(d.get('amount'))*(d.get('unit')==='hour'?v.sessions:1),weekly:d.getAll('week')})}}>
 <label>{v.screening||tr('How will you diagnose learning gaps?','كيف ستحدد الفجوات؟')}<textarea required name="diagnostic" minLength={8} maxLength={350}/></label>
 <b>{tr('Four-week proposal · No contact details','خطة أربعة أسابيع دون بيانات الاتصال')}</b>
 {[1,2,3,4].map(n=><label key={n}>{tr('Week','الأسبوع')} {n}<textarea required placeholder={[tr('Diagnosis','التشخيص'),tr('Targeted practice','تمارين مركزة'),tr('Timed mock','اختبار تجريبي'),tr('Review & next steps','مراجعة وخطوات تالية')][n-1]} name="week" minLength={5} maxLength={200}/></label>)}
 <p>{tr('Maximum hourly rate','الحد الأعلى للساعة')} · {v.currency} {(v.budget/v.sessions).toFixed(2)}</p>
 <label>{tr('Quote basis','نوع العرض')}<select name="unit"><option value="total">{tr('Full package','باقة كاملة')}</option><option value="hour">{tr('Hourly','بالساعة')}</option></select></label>
 <label>{tr('Your quote','سعر العرض')} {v.currency}<input name="amount" type="number" required min="50" max={v.budget}/></label>
 <button disabled={busy||!credits}>{tr('Send proposal · 1 credit','إرسال العرض · رصيد واحد')}</button></form></details>}
 {parent&&v.offers.length>0&&<div className="mt-5 flex flex-wrap items-center justify-between gap-2"><h4 className="font-bold">{tr('Compare proposals','قارن العروض')} · {v.offers.length}</h4>
 <small>{tr('Best fit considers published ratings, experience, teaching plan and verified credentials. Sponsorship has no effect.','الترتيب حسب التقييم والخبرة والخطة والتحقق دون تأثير الرعاية.')}</small>
 <select aria-label={tr('Compare by','ترتيب العروض')} value={sort[v.id]||''} onChange={e=>sortBy({...sort,[v.id]:e.target.value})}>
 <option value="">{tr('Shortlist, then best fit','المختارون أولاً')}</option><option value="rating">{tr("Highest rating","الأعلى تقييماً")}</option><option value="years">{tr('Most experience','الأكثر خبرة')}</option><option value="price">{tr('Lowest total','الأقل تكلفة')}</option><option value="selected">{tr('Shortlist only','المختارون فقط')}</option></select></div>}
 {parent&&v.offers.length>0&&<div style={{overflowX:'auto',marginTop:16}}><table className="proposal-table w-full text-start my-4"><thead><tr>{[tr('Tutor','المعلم'),tr('Rating','التقييم'),tr('Per hour','بالساعة'),tr('Package','الباقة'),tr('Below budget','التوفير')].map(h=><th className="text-start p-2" key={h}>{h}</th>)}</tr></thead><tbody>{rank(v).map(b=><tr className="border-t" key={b.id}><td className="p-2"><button className="bid-name" onClick={()=>document.getElementById('offer-'+b.id)?.scrollIntoView({block:'center'})}>{b.shortlisted?'★ ':''}{b.name}{b.promoted?tr(' · Sponsored',' · إعلان'):''}</button>{b.verified&&<small className="block">✓ {tr('Approved','معتمد')}</small>}</td><td>{b.rating?b.rating+' / 5':'—'}</td><td>{(b.amount/v.sessions).toFixed(2)}</td><td>{v.currency} {b.amount}</td><td>{v.currency} {v.budget-b.amount}</td></tr>)}</tbody></table></div>}
 {parent&&sort[v.id]==='selected'&&!rank(v).length&&<p>{tr('No shortlisted tutors yet.','لم تختر أي معلم بعد.')}</p>}
 <div className="bid-grid">{rank(v).map(b=><div id={"offer-"+b.id} key={b.id} className="bid-profile mt-3 min-w-0 rounded-2xl border border-sand-dark p-5 break-words shadow-sm"><div className="offer-title"><span>{b.name.slice(0,1)}</span><strong>{b.name} · {b.country} · {b.experience} {tr('years','سنوات')}</strong><b>{v.currency} {(b.amount/v.sessions).toFixed(2)} / {tr('hr','ساعة')}</b></div> {b.profile&&<details><summary>{tr('Teaching background','الخبرة التدريسية')}</summary>{b.profile}</details>}
 <OfferTools {...{role,setup,tr,b}} active={!v.cancelled&&Date.parse(v.first_slot)>Date.now()&&(v.state==='open'||b.booked)} refresh={()=>void load()}/>
 {teacher&&b.mine&&!b.shortlisted&&!b.booked&&v.state==='open'&&<button disabled={busy} onClick={()=>load({action:'withdraw',id:v.id,offer:b.id})}>{tr('Withdraw proposal (credit returned)','سحب العرض (يُعاد الرصيد)')}</button>}
 {b.verified&&<p>✓ {tr('Application approved','طلب تدريس معتمد')}</p>}
 {b.diagnostic&&<p className="my-3"><b>{tr('First assessment','التقييم الأول')}</b> · {b.diagnostic}</p>}
 {b.intro&&<Intro id={b.intro} ar={language==='ar'}/>}
 {b.booked&&b.milestones&&!v.cancelled?<details className="job-weeks" open><summary>{tr('Weekly learning plan','الأهداف الأسبوعية')} · {b.milestones.filter(m=>m.approved).length}/4</summary><progress max={4} value={b.milestones.filter(m=>m.approved).length}/><small>{tr('Progress approvals do not transfer funds.','اعتماد التقدم لا يحوّل الأموال.')}</small>
 {b.milestones.map(m=><div key={m.week} className="job-week"><small>{m.approved?tr('Approved','مقبول'):m.evidence?tr('Ready for review','بانتظار المراجعة'):tr('Upcoming','قادم')}</small><b>{m.week} · {m.objective}</b><p>{m.evidence}</p>
 {m.demo&&(m.hold||parent&&!m.approved&&b.milestones?.find(x=>!x.approved)?.week===m.week)&&<section className="demo-hold">
 <small>{tr('DEMO PAYMENT · No money moves','دفع تجريبي · لا يتم تحويل أموال')}</small>
 <div className="flex flex-wrap gap-3 justify-between"><strong>{v.currency} {((m.hold?.amount??b.amount*25)/100).toFixed(2)}</strong>
 {m.hold&&<strong>{{funded:tr('Held for this week','محجوز لهذا الأسبوع'),review:tr('24-hour review','مراجعة ٢٤ ساعة'),disputed:tr('Dispute open · paused','نزاع مفتوح'),released:tr('Simulated release','تحرير تجريبي'),refunded:tr('Simulated refund','استرداد تجريبي')}[m.hold.state]}</strong>}</div>
 {!m.hold&&parent&&<><p>{tr('One quarter of the package. Approval starts a 24-hour review.','ربع الباقة. تبدأ مراجعة لمدة ٢٤ ساعة بعد الموافقة.')}</p>
 <button disabled={busy} onClick={()=>load({action:'fundDemo',id:v.id,offer:b.id,week:m.week})}>{tr('Simulate hiring · Fund week','تجربة التعاقد · تمويل الأسبوع')} {m.week}</button></>}
 {m.hold?.state==='review'&&m.hold.until&&<p>{tr('Review ends','تنتهي المراجعة')} {new Date(m.hold.until).toLocaleString(language==='ar'?'ar-SA':'en-GB',{timeZone:'Asia/Riyadh'})} · {tr('Riyadh','الرياض')}</p>}
 {m.hold?.reason&&<p>{m.hold.reason}</p>}
 {m.hold?.responseDue&&m.hold.state==='disputed'&&!m.hold.response&&<p>{tr('Tutor response due','مهلة رد المعلم')} {new Date(m.hold.responseDue).toLocaleString(language==='ar'?'ar-SA':'en-GB',{timeZone:'Asia/Riyadh'})} · {tr('Riyadh','الرياض')}</p>}
 {m.hold?.response&&<p>{tr('Tutor response','رد المعلم')}: {m.hold.response}</p>}
 {teacher&&m.hold?.state==='disputed'&&!m.hold.response&&<details><summary>{tr('Respond to dispute','الرد على النزاع')}</summary><form onSubmit={e=>{e.preventDefault();void load({action:'respondDemo',id:v.id,offer:b.id,week:m.week,response:new FormData(e.currentTarget).get('response')})}}><textarea required minLength={20} maxLength={350} name="response" aria-label={tr('Response','الرد')} placeholder={tr('Share the evidence you have.','شارك الدليل المتوفر لديك.')}/><button disabled={busy}>{tr('Send response','إرسال الرد')}</button></form></details>}
 {parent&&m.hold?.state==='disputed'&&!m.hold.response&&m.hold.responseDue&&Date.parse(m.hold.responseDue)<=Date.now()&&<button disabled={busy} onClick={()=>load({action:'closeDemo',id:v.id,offer:b.id,week:m.week})}>{tr('Close in my favour (no response)','إغلاق لصالحي (لا يوجد رد)')}</button>}
 {parent&&m.hold&&['funded','review'].includes(m.hold.state)&&<details><summary>{tr('Raise a dispute','فتح نزاع')}</summary><form onSubmit={e=>{e.preventDefault();void load({action:'disputeDemo',id:v.id,offer:b.id,week:m.week,reason:new FormData(e.currentTarget).get('reason')})}}><textarea required minLength={8} maxLength={350} name="reason" aria-label={tr('Reason','السبب')} placeholder={tr('What needs to be resolved?','ما المشكلة؟')}/><button disabled={busy}>{tr('Pause release','إيقاف التحويل')}</button></form></details>}
 {admin&&m.hold?.state==='disputed'&&<button disabled={busy} onClick={()=>load({action:'refundDemo',id:v.id,offer:b.id,week:m.week})}>{tr('Resolve with demo refund','استرداد تجريبي')}</button>}
 </section>}
 {m.approved||m.hold?.state==='disputed'?null:teacher?<form onSubmit={e=>{e.preventDefault();void load({action:'evidence',id:v.id,offer:b.id,week:m.week,evidence:new FormData(e.currentTarget).get('evidence')})}}><textarea name="evidence" required minLength={8} maxLength={350} defaultValue={m.evidence}/><button disabled={busy}>{tr('Share progress','مشاركة التقدم')}</button></form>:parent&&m.evidence?<button disabled={busy} onClick={()=>load({action:'approveWeek',id:v.id,offer:b.id,week:m.week})}>{tr('Approve progress','اعتماد التقدم')}</button>:null}</div>)}
 </details>:b.weekly?b.weekly.map((x,i)=><p key={i}><b>{tr('Week','الأسبوع')} {i+1}</b> · {x}</p>):<p className="my-3 whitespace-pre-wrap" dir="auto">{b.plan}</p>}<p><b>{v.currency} {b.amount}</b> · {(b.amount/v.sessions).toFixed(2)} {v.currency} {tr('per lesson','للحصة')} </p>
 {parent&&b.booked&&<a className="font-bold underline" href={'#dashboard/orders/'+b.id}>{tr('Review plan & payment','راجع الخطة والدفع')} ↗</a>}
 {parent&&v.state==='open'&&<><button disabled={busy} onClick={()=>load({action:'shortlist',id:v.id,offer:b.id})}>{b.shortlisted?tr('Remove from shortlist','إزالة من المختارين'):tr('Shortlist','إضافة للمختارين')}</button>
 {b.shortlisted&&<button disabled={busy} onClick={()=>load({action:'book',id:v.id,offer:b.id})}>{tr('Book free assessment','احجز التقييم المجاني')}</button>}</>}</div>)}</div></article>)}
 </div></section>
}

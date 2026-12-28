import {HealthCheck} from './HubSummary'
import {RequestTable} from './RequestTable'
import {lazy,Suspense,useEffect,useState} from 'react'
import {createPortal} from 'react-dom'
import {Bell,Video,ShieldCheck,Wallet,ArrowUpRight} from 'lucide-react'
import type {RequestRow} from './Market'
const Conference=lazy(()=>import('./Conference'))
type Bid=RequestRow['offers'][number]
export type Setup={video:boolean,demo:boolean,payments:string,fee:number}
type Props={role:string,setup:Setup,tr:(a:string,b:string)=>string}
export function score(b:Bid){
 return Math.round(40*Number(b.rating||0)/5+Math.min(20,b.experience*2)+(b.diagnostic?10:0)+(b.weekly?.length===4?15:0)+(b.verified?5:0)+5*Number(b.checks.includes('degree'))+5*Number(b.checks.includes('identity')))
}
export function MarketplaceHub({role,setup,tr,rows,detail,subject,act,learnerName=()=>'—',curriculumName=()=>'',language='en'}:{rows:RequestRow[],detail:string,subject:(r:RequestRow)=>string,act?:(body:object)=>void,learnerName?:(id?:string)=>string,curriculumName?:(r:RequestRow)=>string,language?:string}&Props){
 const selected=rows.filter(v=>!detail||detail===v.id)
 const bids=selected.flatMap(v=>v.offers)
 const steps=[
  [tr('Requests','الطلبات'),selected.length,()=>location.hash='jobs'],
  [tr('Offers','العروض'),bids.length,()=>jump(v=>v.offers.length>0,'.proposal-table, .bid-profile')],
  [tr('Interviews','المقابلات'),bids.filter(b=>b.invited).length,()=>jump(v=>!v.cancelled&&v.offers.some(b=>b.shortlisted&&(v.state==='open'||b.booked)),'.hub-interview')],
  [tr('Weekly learning plan','الخطة الأسبوعية'),selected.filter(v=>!v.cancelled&&v.offers.some(b=>b.booked&&b.milestones)).length,()=>jump(v=>!v.cancelled&&v.offers.some(b=>b.booked&&b.milestones),'.job-weeks')]
 ] as const
 const [message,set]=useState('')
 function jump(test:(v:RequestRow)=>boolean,selector:string){
  const r=selected.find(test)
  if(!r){set(tr('No matching plans yet. Shortlist a teacher, then book an assessment to unlock the weekly plan.','اختر معلماً واحجز التقييم لفتح الخطة الأسبوعية.'));return}
  set('')
  location.hash='jobs/'+r.id
  setTimeout(()=>{const el=document.querySelector(selector);if(el instanceof HTMLDetailsElement)el.open=true;el?.scrollIntoView({block:'center'})},250)
 }
 return <section className="mh">
 <header><h2>{tr('Marketplace Hub','مركز السوق')}</h2><small>● {tr('Updates every 10 seconds','تحديث كل ١٠ ثوان')}</small></header>
 <div className="mh-flow">{steps.map(([label,count,go])=><button key={label} onClick={go}><strong>{count}</strong><ArrowUpRight size={17}/><span>{label}</span></button>)}</div>
 {message&&<p role="status">{message}</p>}
 {!detail&&<RequestTable rows={selected.filter(v=>!v.cancelled)} role={role} act={act} tr={tr} language={language} subject={subject} learnerName={learnerName} curriculumName={curriculumName} />}
 {role==='admin'&&<details open><summary>{tr('Integrations & setup','التكامل والإعدادات')}</summary>
 <div className="mh-flow">{[[Video,'LiveKit',setup.video],[Bell,tr('In-app alerts','التنبيهات'),true],[Wallet,'Moyasar',setup.payments!=='off'],[ShieldCheck,tr('Sponsorship','الرعاية'),!!setup.fee||setup.demo]].map(([Icon,label,ok]:any)=><div key={label}><Icon size={20}/>{label}<b>{ok?(label==='Moyasar'?setup.payments:setup.demo?tr('Demo','تجريبي'):tr('Configured','تم الإعداد')):tr('Setup needed','يحتاج إعداد')}</b></div>)}</div>
 <p>{tr('Shortlisted','القائمة المختصرة')} {bids.filter(b=>b.shortlisted).length} · {tr('Sponsored','برعاية')} {bids.filter(b=>b.promoted).length} · {tr('Assessments booked','التقييمات المحجوزة')} {bids.filter(b=>b.booked).length}</p>
 <HealthCheck tr={tr}/>
 <details><summary>{tr('Setup checklist','خطوات الإعداد')}</summary><ol className="list-decimal ps-6 my-3 space-y-2">
 <li>{tr('Apply database migrations through 029.','طبّق تحديثات قاعدة البيانات حتى 029.')}</li>
 <li>{tr('Configure LiveKit URL, key and secret on the server. Test a private interview with both accounts.','أضف رابط ومفاتيح LiveKit على الخادم واختبر المقابلة بحسابين.')}</li>
 <li>{tr('Set an HTTPS public origin and a Moyasar test key. Verify an invoice before enabling live checkout.','اضبط رابط HTTPS ومفتاح اختبار ميسر وتحقق من فاتورة قبل التشغيل.')}</li>
 <li>{tr('Set SPONSOR_SAR_MINOR to the fee in halalas. Leave it empty to disable paid highlights.','اضبط SPONSOR_SAR_MINOR بالهللات أو اتركه فارغاً لإيقاف الرعاية.')}</li>
 </ol></details>
 <small>{tr('Use the server environment for keys. Status reflects configuration, not a connection test.','ضع المفاتيح في إعدادات الخادم. الحالة تعرض الإعداد فقط.')}</small></details>}
 </section>
}
export function OfferTools({role,setup,tr,b,refresh,active}:Props&{b:Bid,refresh:()=>void,active:boolean}){
 const [room,enter]=useState<{url:string,token:string,end:number}|null>(null)
 const [error,msg]=useState(''),[busy,wait]=useState(false),[left,tick]=useState(900)
 useEffect(()=>{if(!room)return
 const update=()=>{const n=Math.ceil((room.end-Date.now())/1000);tick(n);if(n<=0)enter(null)}
 update();const id=setInterval(update,1000);return()=>clearInterval(id)},[room])
 async function send(action:string,kind?:string){
 wait(true);msg('')
 try{
 const response=await fetch('/api/hub',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,offer:b.id,kind,checked:kind&&!b.checks.includes(kind),amount:setup.fee})})
 if(!response.ok)throw Error()
 const data=await response.json()
 if(data.token)enter(data)
 else if(data.url)location.assign(data.url)
 else refresh()
 }catch{msg(tr('Unavailable. Refresh and check this offer.','غير متاح. حدّث العرض.'))}finally{wait(false)}
 }
 const badges:Record<string,string>={identity:tr('Identity','الهوية'),degree:tr('Degree','الشهادة'),english:tr('English proficiency','إتقان الإنجليزية'),arabic:tr('Arabic proficiency','إتقان العربية')}
 const ended=b.started&&Date.now()>=Date.parse(b.started)+900000
 return <div className="mh-tools">
 {b.promoted&&<mark>{setup.demo?'Demo · ':''}{tr('Sponsored','إعلان ممول')}</mark>}
 {b.verified&&b.checks.map(k=><span key={k}>✓ {badges[k]}</span>)}
 {role==='admin'&&b.verified&&<details><summary>{tr('Manage verified credentials','إدارة الاعتمادات')}</summary><p>{tr('Confirm only after checking evidence.','أكد بعد مراجعة الأدلة فقط.')}</p>{Object.entries(badges).map(([k,label])=><button disabled={busy} key={k} onClick={()=>{if(confirm(label+' · '+tr('Change verification status?','تغيير حالة التحقق؟')))void send('check',k)}}>{b.checks.includes(k)?'✓ − ':'+ '}{label}</button>)}</details>}
 {active&&role==='tutor'&&!b.booked&&!b.promoted&&(setup.demo||!!setup.fee)&&<button disabled={busy} onClick={()=>send('promote')}>{setup.demo?tr('Preview sponsorship','تجربة الرعاية'):tr('Sponsor · Checkout','رعاية · الدفع')+' SAR '+setup.fee/100}</button>}
 {b.shortlisted&&<div className="hub-interview">{ended?tr('Interview ended','انتهت المقابلة'):!active||!setup.video?tr('Interview unavailable','المقابلة غير متاحة'):role==='admin'?tr('Private interview','مقابلة خاصة'):!b.invited?role==='parent'?<button disabled={busy} onClick={()=>send('invite')}>{tr('Invite to 15-minute video intro','دعوة لمقابلة ١٥ دقيقة')}</button>:tr('Awaiting invitation','بانتظار الدعوة'):!b.started&&role==='parent'?tr('Invitation sent · Waiting for tutor','أرسلت الدعوة · بانتظار المعلم'):<button disabled={busy} onClick={()=>send('join')}>{tr('Join 15-minute interview','الانضمام للمقابلة')}</button>}</div>}
 {error&&<p role="alert">{error}</p>}
 {room&&createPortal(<div className="mh-room"><header>{Math.floor(left/60)}:{String(left%60).padStart(2,'0')} <button onClick={()=>enter(null)}>{tr('Leave','مغادرة')}</button></header><Suspense fallback="…"><Conference id={b.id} tutor={false} allowed={false} online={false} room={{...room,observe:false}} leave={()=>enter(null)} connected={()=>{}} ar={document.dir==='rtl'}/></Suspense></div>,document.body)}
 </div>
}

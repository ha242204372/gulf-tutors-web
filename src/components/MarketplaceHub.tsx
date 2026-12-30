import {modules} from '../config/modules'
import {lazy,Suspense,useEffect,useState} from 'react'
import {createPortal} from 'react-dom'
import type {RequestRow} from './Market'
const Conference=lazy(()=>import('./Conference'))
type Bid=RequestRow['offers'][number]
export type Setup={video:boolean,demo:boolean,payments:string,fee:number}
type Props={role:string,setup:Setup,tr:(a:string,b:string)=>string}
export function score(b:Bid){
 return Math.round(40*Number(b.rating||0)/5+Math.min(20,b.experience*2)+(b.diagnostic?10:0)+(b.weekly?.length===4?15:0)+(b.verified?5:0)+5*Number(b.checks.includes('degree'))+5*Number(b.checks.includes('identity')))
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
 const badges:Record<string,string>={identity:tr('Identity','الهوية'),degree:tr('Degree','الشهادة'),audit:tr('Live teaching check','تدقيق التدريس المباشر'),demo:tr('Demo lesson','حصة تجريبية'),english:tr('English proficiency','إتقان الإنجليزية'),arabic:tr('Arabic proficiency','إتقان العربية')}
 const ended=b.started&&Date.now()>=Date.parse(b.started)+900000
 return <div className="mh-tools">
 {modules.sponsorship&&b.promoted&&<mark>{setup.demo?'Demo · ':''}{tr('Sponsored','إعلان ممول')}</mark>}
 {b.verified&&b.checks.map(k=><span key={k}>✓ {badges[k]}</span>)}
 {role==='admin'&&b.verified&&<details><summary>{tr('Manage verified credentials','إدارة الاعتمادات')}</summary><p>{tr('Confirm only after checking evidence.','أكد بعد مراجعة الأدلة فقط.')}</p>{Object.entries(badges).map(([k,label])=><button disabled={busy} key={k} onClick={()=>{if(confirm(label+' · '+tr('Change verification status?','تغيير حالة التحقق؟')))void send('check',k)}}>{b.checks.includes(k)?'✓ − ':'+ '}{label}</button>)}</details>}
 {modules.sponsorship&&active&&role==='tutor'&&!b.booked&&!b.promoted&&(setup.demo||!!setup.fee)&&<button disabled={busy} onClick={()=>send('promote')}>{setup.demo?tr('Preview sponsorship','تجربة الرعاية'):tr('Sponsor · Checkout','رعاية · الدفع')+' SAR '+setup.fee/100}</button>}
 {b.shortlisted&&setup.video&&active&&role!=='admin'&&<div className="hub-interview">{ended?tr('Interview ended','انتهت المقابلة'):!b.invited?role==='parent'?<button disabled={busy} onClick={()=>send('invite')}>{tr('Invite to 15-minute video intro','دعوة لمقابلة ١٥ دقيقة')}</button>:tr('Awaiting invitation','بانتظار الدعوة'):!b.started&&role==='parent'?tr('Invitation sent · Waiting for tutor','أرسلت الدعوة · بانتظار المعلم'):<button disabled={busy} onClick={()=>send('join')}>{tr('Join 15-minute interview','الانضمام للمقابلة')}</button>}</div>}
 {error&&<p role="alert">{error}</p>}
 {room&&createPortal(<div className="mh-room"><header>{Math.floor(left/60)}:{String(left%60).padStart(2,'0')} <button onClick={()=>enter(null)}>{tr('Leave','مغادرة')}</button></header><Suspense fallback="…"><Conference id={b.id} tutor={false} allowed={false} online={false} room={{...room,observe:false}} leave={()=>enter(null)} connected={()=>{}} ar={document.dir==='rtl'}/></Suspense></div>,document.body)}
 </div>
}

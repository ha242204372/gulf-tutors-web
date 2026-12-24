import {useEffect,useState} from 'react'
import {ArrowUpRight,Activity} from 'lucide-react'
import type {RequestRow} from './Market'
import './hub.css'
type Tr=(en:string,ar:string)=>string
type Health={database:boolean,alerts:boolean,room:string,payments:string,checkedAt:string}
export function HealthCheck({tr}:{tr:Tr}){
 const [result,set]=useState<Health>(),[busy,wait]=useState(false),[error,fail]=useState(false)
 async function check(){
  wait(true);fail(false);set(undefined)
  try{
   const r=await fetch('/api/hub/status',{cache:'no-store'})
   if(!r.ok)throw Error()
   set(await r.json())
  }catch{fail(true)}finally{wait(false)}
 }
 const ready=(v:boolean)=>v?tr('Ready','جاهز'):tr('Check setup','راجع الإعدادات')
 return <div className="mq-health">
 <button disabled={busy} onClick={check}><Activity size={17}/>{busy?tr('Checking…','جارٍ الفحص'):tr('Run system checks','فحص النظام')}</button>
 <div role="status">{error&&tr('Check failed. Try again.','تعذر الفحص. حاول لاحقاً.')}
 {result&&<><span>PostgreSQL · {ready(result.database)}</span><span>{tr('Alerts table','جدول الإشعارات')} · {ready(result.alerts)}</span><span>LiveKit · {result.room==='online'?tr('Connected','متصل'):result.room==='error'?tr('Connection failed','فشل الاتصال'):tr('Not configured','غير معد')}</span><span>Moyasar · {tr('Configuration','الإعداد')} · {result.payments}</span><time>{new Date(result.checkedAt).toLocaleTimeString()}</time></>}</div></div>
}
export function HubSummary({role,tr}:{role:string,tr:Tr}){
 const [rows,set]=useState<RequestRow[]>([])
 useEffect(()=>{
  const controller=new AbortController()
  async function refresh(){
   if(document.hidden)return
   try{
    const r=await fetch('/api/market',{signal:controller.signal})
    if(!r.ok)throw Error()
    const data=await r.json()
    set(data.role===role?data.requests:[])
   }catch{if(!controller.signal.aborted)set([])}
  }
  void refresh()
  const timer=setInterval(refresh,10000)
  return ()=>{controller.abort();clearInterval(timer)}
 },[role])
 const admin=role==='admin',tutor=role==='tutor'
 const open=rows.filter(r=>r.state==='open'&&Date.parse(r.first_slot)>Date.now())
 const plans=rows.filter(r=>!r.cancelled&&r.offers.some(b=>b.booked&&b.milestones?.length))
 const reviews=rows.filter(r=>r.state==='pending')
 const invites=rows.filter(r=>!r.cancelled&&Date.parse(r.first_slot)>Date.now()&&r.offers.some(b=>b.shortlisted&&b.invited&&(!b.started||Date.parse(b.started)+900000>Date.now())))
 const offers=open.filter(r=>tutor?!r.offers.length:r.offers.length>0)
 function link(row:RequestRow,label:string,part:string){
  return <a key={part+row.id} href={'#jobs/'+row.id} onClick={()=>sessionStorage.setItem('vizprolms-destination',row.id+'/'+part)}>{label}<ArrowUpRight size={16}/></a>
 }
 return <section className="mq-summary">
 <a href="#jobs">{tr('Marketplace Hub','مركز السوق')} <ArrowUpRight size={17}/></a>
 {admin?<>{reviews.length>0&&link(reviews[0],tr('Review requests','مراجعة الطلبات')+' · '+reviews.length,'review')}<HealthCheck tr={tr}/></>:<>
 {invites.length>0&&link(invites[0],tr('Video interview','مقابلة فيديو'),'interview')}
 {offers.length>0&&link(offers[0],tutor?tr('New opportunities','فرص جديدة'):tr('Compare offers','مقارنة العروض'),'offers')}
 {plans.map(r=>link(r,tr('Weekly learning plan','الخطة الأسبوعية')+' · '+r.subject+' · '+r.offers.find(b=>b.booked)?.name,'plan'))}
 {!plans.length&&!offers.length&&<a href={tutor?'#jobs':'#jobs/new'}>{tutor?tr('Browse requests','تصفح الطلبات'):tr('Post a request','أضف طلباً')}</a>}
 </>}
 </section>
}

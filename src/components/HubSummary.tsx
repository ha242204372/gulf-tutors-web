import {useState} from 'react'
import {Activity} from 'lucide-react'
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

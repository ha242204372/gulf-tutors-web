import {useState} from 'react'
import {Modal} from './Modal'
async function post(route:string,body:object){
 return fetch('/api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
}
export function VerifyLink({ar}:{ar:boolean}){
 const [token,set]=useState(()=>location.hash.startsWith('#verify-email/')?location.hash.split('/')[1]:'')
 const [message,note]=useState('')
 function close(){history.replaceState(null,'',location.pathname);set('')}
 if(!token)return null
 return <Modal open onClose={close} title={ar?'تأكيد البريد':'Verify email'}>
 {message?<p>{message}</p>:<button className="rounded-xl bg-emerald p-3 text-white" onClick={async()=>{
 const ok=await post('verify-email',{token}).then(r=>r.ok).catch(()=>false)
 note(ok?(ar?'تم التأكيد':'Email verified'):(ar?'اطلب رابطاً جديداً':'Could not verify. Request a new link.'))
 }}>{ar?'تأكيد':'Confirm email'}</button>}</Modal>
}
export function Preferences({ar,parent,verified,opted,refresh,demo}:{ar:boolean,parent:boolean,verified:boolean,opted:boolean,refresh:()=>Promise<void>,demo:boolean}){
 const t=(en:string,a:string)=>ar?a:en
 const [message,note]=useState(''),[busy,wait]=useState(false)
 async function save(route:string,body:object){
  wait(true)
  try{
   const r=await post(route,body)
   if(r.ok){await refresh();note(route==='whatsapp'?t('Preference saved','تم الحفظ'):t('Check your email within 20 minutes.','تحقق من بريدك خلال ٢٠ دقيقة.'))}
   else note(r.status===503?t('Email delivery is not configured.','البريد غير مفعل.'):t('Check your details or try later.','تحقق من البيانات أو حاول لاحقاً.'))
  }catch{note(t('Connection failed','انقطع الاتصال'))}finally{wait(false)}
 }
 return <section><h2>{t('Verification & reminders','التحقق والتذكيرات')}</h2>
 {verified?<p>✓ {t('Email verified','تم تأكيد البريد')}</p>:<button disabled={busy} onClick={()=>save('verify-email',{})}>{t('Send verification link','أرسل رابط التحقق')}</button>}
 {parent&&<form onSubmit={e=>{e.preventDefault();void save('whatsapp',{optIn:!opted,reports:new FormData(e.currentTarget).has('reports'),phone:new FormData(e.currentTarget).get('phone')})}}>
 <b>{t('WhatsApp lesson reminders','تذكير الحصص عبر واتساب')}</b>
 <small>{demo?t('Demo only. Use a dummy number.','تجربة فقط. استخدم رقماً وهمياً.'):t('Delivery requires an enabled WhatsApp provider.','يتطلب الإرسال تفعيل الخدمة.')}</small>
 {!opted&&<><input aria-label="WhatsApp" name="phone" type="tel" dir="ltr" required placeholder="+9665… / +9715…"/><label><input required type="checkbox"/>{t('I agree to receive lesson reminders at this number.','أوافق على استقبال تذكيرات الحصص على هذا الرقم.')}</label><label><input name="reports" type="checkbox"/>{t('Also notify me when my private lesson report is ready.','أبلغني أيضاً عندما يكون تقرير الدرس جاهزاً.')}</label></>}
 <button disabled={busy}>{opted?t('Stop reminders','إيقاف التذكيرات'):t('Save reminder preference','حفظ تفضيلات التذكير')}</button></form>}
 <p role="status">{message}</p></section>
}
export function Replace({id,previous,ar,run,busy}:{id:string,previous?:string,ar:boolean,run:(p:string,b:object)=>Promise<void>,busy:boolean}){
 const t=(en:string,a:string)=>ar?a:en
 const [options,set]=useState<{slug:string,full_name:string,starts_at:string}[]>(),[err,error]=useState(false)
 return <details onToggle={async e=>{
 if(!e.currentTarget.open)return
 try{const r=await fetch('/api/replacements?id='+id);if(!r.ok)throw Error();set(await r.json());error(false)}catch{error(true)}
 }}><summary>{t('Change tutor','تغيير المعلم')}</summary>
 {err?t('Could not load tutors','تعذر التحميل'):!options?'…':!options.length?t('No eligible replacement. Matched plans stay with the agreed tutor.','لا بديل متاح. الباقات المتفق عليها مرتبطة بالمعلم.'):
 <form onSubmit={e=>{e.preventDefault();const choice=options[Number(new FormData(e.currentTarget).get('choice'))];void run('calendar',{action:'replace',id,previous,slug:choice.slug,slot:choice.starts_at})}}>
 <p>{t('Only this booking changes. Your original time will be released. Times shown in Riyadh.','سيتغير هذا الحجز فقط وسيُتاح الموعد السابق. الأوقات بتوقيت الرياض.')}</p>
 <select name="choice" aria-label={t('Replacement','البديل')} required defaultValue=""><option disabled value="">{t('Select tutor and time','حدد المعلم والوقت')}</option>{options.map((o,i)=><option key={i} value={i}>{o.full_name} · {new Date(o.starts_at).toLocaleString(ar?'ar-EG':'en-GB',{timeZone:'Asia/Riyadh'})}</option>)}</select>
 <button disabled={busy}>{t('Confirm replacement','تأكيد التغيير')}</button></form>}</details>
}

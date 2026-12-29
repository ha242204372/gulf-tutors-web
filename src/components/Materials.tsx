import {useEffect,useState} from 'react'
type FileItem={id:string,label:string,mime:string,published:boolean,mine:boolean}
async function post(body:object){
 const r=await fetch('/api/media',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(!r.ok)throw Error()
 return r.json()
}
async function get(id:string){
 const r=await fetch('/api/media/'+id+'?json=1')
 if(!r.ok)throw Error()
 const {content,mime}=await r.json()
 const raw=atob(content),bytes=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
 return URL.createObjectURL(new Blob([bytes],{type:mime}))
}
export function Intro({id,ar}:{id:string,ar:boolean}){
 const [src,set]=useState(''),[error,fail]=useState(false)
 useEffect(()=>()=>{if(src)URL.revokeObjectURL(src)},[src])
 return <div>{src?<video controls autoPlay={false} playsInline src={src} className="w-full max-h-80" onError={()=>fail(true)}/>:<button type="button" className="my-2 rounded-xl bg-[var(--vz-accent)] p-3 text-[var(--vz-accent-text)]" onClick={()=>get(id).then(set).catch(()=>fail(true))}>{ar?'عرض المقدمة':'View introduction'}</button>}{error&&<p>{ar?'تعذر تشغيل الفيديو':'Video unavailable'}</p>}</div>
}
export function Materials({booking,application,ar,admin,readonly}:{booking?:string,application?:string,ar:boolean,admin?:boolean,readonly?:boolean}){
 const [files,set]=useState<FileItem[]>([]),[busy,wait]=useState(false),[message,note]=useState('')
 const t=(en:string,a:string)=>ar?a:en
 const [loaded,ready]=useState(false)
 const refresh=async()=>{set(await post({action:'list',booking,application}));ready(true)}
 const error=()=>note(t('Cannot complete action. Check the file format, size and connection.','تحقق من نوع الملف وحجمه والاتصال.'))
 useEffect(()=>{refresh().catch(error)},[booking,application])
 async function perform(task:()=>Promise<void>){
  wait(true);note('')
  try{await task();await refresh();note('')}catch{error()}finally{wait(false)}
 }
 async function upload(f:File){
  if(!f.size||f.size>(booking?5:12)*1048576)throw Error()
  const {id}=await post({action:'start',booking,application,label:f.name,mime:f.type})
  for(let i=0;i<f.size;i+=61440){
   const bytes=new Uint8Array(await f.slice(i,i+61440).arrayBuffer())
   const data=btoa(String.fromCharCode(...bytes))
   await post({action:'chunk',id,index:i/61440,data,last:i+61440>=f.size})
   note(Math.round((i+bytes.length)*100/f.size)+'%')
  }
 }
 return <div className="my-3 space-y-3 break-words">
 <b>{booking?t('Lesson materials','ملفات الحصة'):t('Tutor introduction','مقدمة المعلم')}</b>
 <button disabled={busy} type="button" onClick={()=>perform(async()=>{})}>{t('Refresh','تحديث')}</button>
 {!readonly&&!admin&&<label className="block">{booking?t('PDF, PNG or JPEG · 5 MB','ملف أو صورة · ٥ ميغابايت'):t('MP4 or WebM · 12 MB · Replaces previous video after upload. Admin approval required.','فيديو حتى ١٢ ميغابايت يستبدل السابق ويتطلب موافقة المشرف.')}
 <input className="block max-w-full" type="file" disabled={busy} accept={booking?'application/pdf,image/png,image/jpeg':'video/mp4,video/webm'} onChange={e=>{const f=e.target.files?.[0];if(f)void perform(()=>upload(f));e.target.value=''}}/></label>}
 <small role="status">{message}</small>
 {booking&&!files.length&&!message&&<p role="status" className="my-4 text-sm opacity-80">{!loaded?t('Loading materials…','جارٍ تحميل الملفات…'):readonly?t('No files shared yet. Refresh after the tutor or student adds a file. Observer access is read-only.','لا توجد ملفات بعد. حدّث القائمة بعد رفع الملفات. وضع المشاهدة للقراءة فقط.'):t('No files shared yet.','لا توجد ملفات بعد.')}</p>}
 {files.map(f=><div key={f.id}>{application?<><Intro id={f.id} ar={ar}/><small>{f.published?t('Published','منشور'):t('Under review','قيد المراجعة')}</small>
 {admin&&<button disabled={busy} onClick={()=>perform(()=>post({action:'publish',id:f.id,publish:!f.published}))}>{f.published?t('Unpublish','إلغاء النشر'):t('Approve & publish','اعتماد ونشر')}</button>}</>:<button onClick={async()=>{try{const a=document.createElement('a');a.href=await get(f.id);a.download='lesson-'+f.id.slice(0,8)+'.'+f.mime.split('/')[1];a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}catch{error()}}}>↓ {f.label}</button>}
 {f.mine&&!readonly&&<button disabled={busy} onClick={()=>{if(confirm(t('Delete this file?','حذف الملف؟')))void perform(()=>post({action:'remove',id:f.id}))}}>{t('Delete','حذف')}</button>}</div>)}</div>
}

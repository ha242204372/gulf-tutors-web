import {useEffect,useState,lazy,Suspense,useRef} from 'react'
import {createPortal} from 'react-dom'
import {Logo} from './Logo'
import {Video,MessagesSquare,Eye,Maximize2,LogOut} from 'lucide-react'
import {Replays} from './ReplayList'
import {Board} from './Board'
import {Materials} from './Materials'
import './room.css'
const Conference=lazy(()=>import('./Conference'))
type Room={url:string,token:string,end:number,observe:boolean}
// With `enter` it shows the buttons that open the room. Without it, only the messages of the lesson.
export function Lesson({id,ar,parent,name,enter,started,left}:{id:string,ar:boolean,parent:boolean,name:string,enter?:'start'|'join',started?:boolean,left?:()=>void}){
 const [messages,set]=useState<{id:string,mine:boolean,body:string}[]>([]),[error,fail]=useState(''),[active,open]=useState(false),[room,join]=useState<Room>(),[text,write]=useState('')
 const [tab,choose]=useState(0),[online,connect]=useState(false),[consent,update]=useState<{mine:boolean|null,both:boolean}>()
 const shell=useRef<HTMLDivElement>(null)
 const t=(e:string,a:string)=>ar?a:e
 async function request(action:string,body?:string|boolean,observe=false){
  try{
   const r=await fetch('/api/lesson',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,action,body,observe})})
   if(!r.ok){const problem=await r.json().catch(()=>null);fail(problem?.code==='waiting'?t('The tutor has not started the class yet.','لم يبدأ المعلم الحصة بعد.'):r.status===409?t('Class unavailable. Check your lesson time.','تحقق من وقت الحصة.'):r.status===400?t('Remove contact details.','احذف معلومات التواصل.'):t('Service unavailable.','الخدمة غير متاحة.'));return}
   const data=await r.json()
   if(action==='consent')update(data)
   if(action==='join'){fail('');choose(0);connect(false);join(data)}
   if(data.messages){set(data.messages);if(action==='send'){write('');fail('')}}
  }catch{fail(t('Connection interrupted','انقطع الاتصال'))}
 }
 useEffect(()=>{if(!active&&!(room&&tab===1))return;void request('read');const timer=setInterval(()=>request('read'),5000);return()=>clearInterval(timer)},[active,room,tab])
 useEffect(()=>{
  if(!room)return
  const previous=document.body.style.overflow
  document.body.style.overflow='hidden'
  const timer=setInterval(()=>{if(Date.now()>=room.end)leave()},3000)
  void request('consent')
  return()=>{clearInterval(timer);document.body.style.overflow=previous}
 },[room])
 useEffect(()=>{
  if(!room||!online)return
  const poll=()=>{void request('consent');if(!room.observe)void request('presence')}
  poll();const timer=setInterval(poll,5000)
  return()=>clearInterval(timer)
 },[room,online])
 const leave=()=>{join(undefined);left?.()}
 const chat=<form onSubmit={e=>{e.preventDefault();void request('send',text)}}><div className="thread">{messages.map(m=><p key={m.id} className={m.mine?'mine':''}>{m.body}</p>)}</div>
 {!room?.observe&&<><input aria-label={t('Message','رسالة')} value={text} onChange={e=>write(e.target.value)} required maxLength={1000} placeholder={t('Ask about this lesson','اسأل عن الدرس')}/><button>{t('Send','إرسال')}</button></>}</form>
 return <div>{enter?<><button className="bf-btn" onClick={()=>request('join')}><Video size={16}/> {enter==='join'?t('Join class','ادخل الحصة'):started?t('Back to class','العودة إلى الحصة'):t('Start class','ابدأ الحصة')}</button>
 {parent&&<button className="bf-btn quiet" onClick={()=>request('join',undefined,true)}><Eye size={16}/> {t('Watch as parent','شاهد كولي أمر')}</button>}</>:
 <button onClick={()=>open(!active)}><MessagesSquare size={16}/> {t('Messages','الرسائل')}</button>}
 {!room&&error&&<p role="alert">{error}</p>}{active&&!room&&chat}
 {room&&createPortal(<div ref={shell} className="mq-room" role="dialog" aria-modal="true" aria-label={t('Classroom','الفصل المباشر')} dir={ar?'rtl':'ltr'}>
 <header><strong><Logo onDark className="h-7"/></strong><span>{name}</span><small>{room.observe&&online?t('Observer · Connected','مشاهد · متصل'):online?t('Connected','متصل'):t('Connecting…','اتصال…')}</small>
 <button aria-label="Full screen" onClick={()=>{if(document.fullscreenElement)void document.exitFullscreen();else void shell.current?.requestFullscreen?.().catch(()=>fail(t('Full screen unavailable','تعذر ملء الشاشة')))}}><Maximize2 size={17}/></button>
 <button className="exit-room" onClick={leave}><LogOut size={16}/>{t('Leave','خروج')}</button></header>
 <div className="room-layout"><div className="room-stage"><Suspense fallback="…"><Conference id={id} tutor={!parent} allowed={!!consent?.both} ar={ar} online={online} room={room} connected={()=>connect(true)} leave={leave}/></Suspense></div>
 <aside><nav>{[t('Board','السبورة'),t('Messages','الرسائل'),t('Files','الملفات'),t('Consent','الموافقة')].map((v,i)=><button key={i} aria-pressed={tab===i} onClick={()=>choose(i)}>{v}</button>)}</nav>
 {error&&<p role="alert">{error}</p>}
 {tab===0&&<Board id={id} ar={ar} readonly={room.observe}/>}
 {tab===1&&chat}
 {tab===2&&<Materials booking={id} ar={ar} readonly={room.observe}/>}
 {tab===3&&<div><h2>{t('Recording preferences','تفضيلات التسجيل')}</h2><p>{t('Tutor camera, active tutor mic and visible board only. Start with mic on for sound. Clips up to 10 min, kept for 30 days. Both parties can replay, transcribe locally or delete. Withdrawal deletes all recordings.','كاميرا وصوت المعلم والسبورة فقط. مدة المقطع ١٠ دقائق والحفظ ٣٠ يوماً. يمكن للطرفين التشغيل والنسخ محلياً والحذف. سحب الموافقة يحذف التسجيلات.')}</p>
 <p>{consent?.both?t('Both parties agreed','وافق الطرفان'):t('Both approvals required','موافقة الطرفين مطلوبة')}</p>
 {[true,false].map(v=><button key={String(v)} aria-pressed={consent?.mine===v} onClick={()=>request('consent',v)}>{v?t('Allow','موافقة'):t('Decline / withdraw','رفض أو سحب')}</button>)}</div>}
 <footer><Replays id={id} ar={ar} live/> · {t('Ends','ينتهي')} {new Date(room.end).toLocaleTimeString(ar?'ar':'en-GB',{timeZone:'Asia/Riyadh'})} {t('Riyadh','الرياض')}</footer>
 </aside></div></div>,document.body)}</div>
}

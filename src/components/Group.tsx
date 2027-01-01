import {useEffect,useState} from 'react'
import {Board} from './Board'
import {Polls} from './Polls'
import {createPortal} from 'react-dom'
import {LiveKitRoom,RoomAudioRenderer,GridLayout,ParticipantTile,useTracks,TrackToggle} from '@livekit/components-react'
import {Track} from 'livekit-client'
import {Hand,Presentation,Users,PhoneOff} from 'lucide-react'
import '@livekit/components-styles'
import './group.css'
export type Session={id:string,batch_id:string,learner_id:string,starts_at:string,started_at?:string|null,teacher:boolean,available:boolean,seconds_present:number,joined_at:string,ended:boolean,title:string}
type Member={member:string,raised_at:string,seconds_present:number,joined_at:string,mic:boolean,online:boolean}
type Login={url:string,token:string,teacher:boolean,end:number}
type Props={teacher:boolean,mic:boolean,ar:boolean,people:Member[],raised:boolean,board:boolean,panel:boolean,pen:boolean,title:string,startedAt:number,onRaise:()=>void,onBoard:()=>void,onPanel:()=>void,onLeave:()=>void,onEnd:()=>void}
function useElapsed(startedAt:number){
 const [now,set]=useState(Date.now())
 useEffect(()=>{const id=setInterval(()=>set(Date.now()),1000);return()=>clearInterval(id)},[])
 const s=Math.max(0,Math.floor((now-startedAt)/1000))
 const pad=(n:number)=>String(n).padStart(2,'0')
 return Math.floor(s/3600)>0?`${Math.floor(s/3600)}:${pad(Math.floor(s%3600/60))}:${pad(s%60)}`:`${pad(Math.floor(s/60))}:${pad(s%60)}`
}
function Stage({teacher,mic,ar,people,raised,board,panel,title,startedAt,onRaise,onBoard,onPanel,onLeave,onEnd}:Props){
 const t=(en:string,a:string)=>ar?a:en
 const tutor=useTracks([{source:Track.Source.Camera,withPlaceholder:true},{source:Track.Source.ScreenShare,withPlaceholder:false}]).filter(x=>x.participant.identity==='teacher')
 const elapsed=useElapsed(startedAt)
 const online=people.filter(m=>m.online).length
 return <div className="zm-stage">
  <div className="zm-top"><b>{title}</b><span className="zm-time">{elapsed}</span><span className="zm-live"><i/>{t('Live','مباشر')}</span><span className="zm-count">{online} {t('online','متصل')}</span></div>
  <div className="zm-main">
   {tutor.length?<GridLayout tracks={tutor}><ParticipantTile/></GridLayout>:<div className="zm-wait"><span>{t('Waiting for the tutor to join…','في انتظار المعلم…')}</span></div>}
  </div>
  <div className="zm-strip">{people.map(m=><div key={m.member} className={'zm-tile'+(m.online?'':' off')}>
    <b>{teacher?t('Student','طالب')+' '+m.member.slice(0,5):t('You','أنت')}</b>
    <span className="zm-tag">{m.raised_at?'✋ ':''}{m.mic?'🎙 ':''}{m.online?'':t('offline','غير متصل')}</span>
   </div>)}</div>
  <RoomAudioRenderer/>
  <div className="zm-bar">
   {(teacher||mic)&&<TrackToggle source={Track.Source.Microphone}/>}
   {teacher&&<TrackToggle source={Track.Source.Camera}/>}
   {teacher&&<TrackToggle source={Track.Source.ScreenShare}/>}
   {!teacher&&<button className={'zm-btn'+(raised?' on':'')} onClick={onRaise}><Hand size={18}/><span>{raised?t('Lower hand','خفض اليد'):t('Raise hand','ارفع يدك')}</span></button>}
   <button className={'zm-btn'+(board?' on':'')} onClick={onBoard}><Presentation size={18}/><span>{t('Board','السبورة')}</span></button>
   <button className={'zm-btn'+(panel?' on':'')} onClick={onPanel}><Users size={18}/><span>{t('Participants','المشاركون')}</span></button>
   {teacher?<button className="zm-btn zm-end" onClick={onEnd}><PhoneOff size={18}/><span>{t('End for all','إنهاء للجميع')}</span></button>:<button className="zm-btn zm-end" onClick={onLeave}><PhoneOff size={18}/><span>{t('Leave','مغادرة')}</span></button>}
  </div>
 </div>
}
export default function Group({session:s,ar,done}:{session:Session,ar:boolean,done:()=>void}){
 const [pen,permit]=useState(false)
 const [panel,setPanel]=useState(false)
 const [board,show]=useState(false)
 const [login,set]=useState<Login>(),[connected,connect]=useState(false),[error,fail]=useState(false),[early,preview]=useState(false),[people,update]=useState<Member[]>([])
 const t=(en:string,a:string)=>ar?a:en
 async function request(action:string,member?:string){
  try{
   const r=await fetch('/api/groups',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:s.id,learner:s.learner_id,action,member,allow:!pen})})
   if(!r.ok){if(r.status===403||login&&Date.now()>=login.end)done();throw Error()}
   const v=await r.json()
   fail(false)
   if(typeof v.openPen==="boolean")permit(v.openPen)
   if(v.token)set(v)
   if(v.ended)done()
   if(v.roster){update(v.roster);preview(v.early)}
  }catch{fail(true)}
 }
 useEffect(()=>{void request('join')},[])
 useEffect(()=>{
  if(!connected||!login)return
  void request('state')
  const timer=setInterval(()=>Date.now()>=login.end?done():void request('state'),3500)
  return ()=>clearInterval(timer)
 },[connected,login])
 const me=people[0]
 return createPortal(<div dir={ar?'rtl':'ltr'} className="group-room zm-room" data-lk-theme="default">
 {error&&<p role="alert" className="zm-alert">{t('Could not sync classroom. Check connection or rejoin.','تعذرت المزامنة. أعد الانضمام.')}</p>}
 {login?<div className={'zm-layout'+(panel?' with-panel':'')}>
  <div className="zm-primary">
   {board&&<div className="zm-board"><Board group id={s.id} learner={s.learner_id} ar={ar} readonly={!s.teacher&&!pen}/></div>}
   <LiveKitRoom serverUrl={login.url} token={login.token} audio={false} video={false} onConnected={()=>connect(true)} onDisconnected={()=>fail(true)} onError={()=>fail(true)}>
    <Stage ar={ar} teacher={s.teacher} mic={!!me?.mic} people={people} raised={!!me?.raised_at} board={board} panel={panel} pen={pen} title={s.title} startedAt={Date.parse(s.starts_at)} onRaise={()=>request(me?.raised_at?'lower':'raise')} onBoard={()=>show(!board)} onPanel={()=>setPanel(!panel)} onLeave={done} onEnd={()=>{if(confirm(t('End this session for everyone?','إنهاء الحصة للجميع؟')))void request('end')}}/>
   </LiveKitRoom>
  </div>
  {panel&&<aside className="zm-panel">
   <header><b>{t('Participants','المشاركون')}</b><button onClick={()=>setPanel(false)} aria-label={t('Close','إغلاق')}>×</button></header>
   <h2>{s.teacher?t('Class roster','قائمة الطلاب'):t('Participation','المشاركة')}</h2>
   {early&&<p>{t('Early access · attendance starts at lesson time','الدخول المبكر · يبدأ الحضور وقت الحصة')}</p>}
   {s.teacher&&<button onClick={()=>request('pen')}>{pen?t('Lock student drawing','منع الرسم'):t('Allow student drawing','السماح بالرسم')}</button>}
   <Polls id={s.id} learner={s.learner_id} teacher={s.teacher} ar={ar}/>
   {people.map(m=><section key={m.member}>
    <b>{m.raised_at?'✋ ':''}{s.teacher?'Student '+m.member.slice(0,5):t('You','أنت')}</b>
    <p>{m.online?t('Online','متصل'):t('Offline','غير متصل')} · {m.joined_at?t('Present','حاضر')+' · '+Math.floor(m.seconds_present/60)+'m '+m.seconds_present%60+'s':t('Not marked','غير مسجل')}</p>
    {s.teacher?m.online&&<button onClick={()=>request(m.mic?'mute':'allow',m.member)}>{m.mic?t('Revoke mic','إيقاف الميكروفون'):t('Allow mic','السماح بالميكروفون')}</button>:m.mic?<p>{t('Mic unlocked. Use the microphone button to speak.','يمكنك تشغيل الميكروفون الآن.')}</p>:<button onClick={()=>request(m.raised_at?'lower':'raise')}>{m.raised_at?t('Lower hand','خفض اليد'):t('Raise hand','رفع اليد')}</button>}
   </section>)}
  </aside>}
 </div>:<div className="zm-loading"><p>{t('Connecting to the classroom…','جار الاتصال بالفصل…')}</p>{error&&<button onClick={()=>done()}>{t('Leave','مغادرة')}</button>}</div>}
</div>,document.body)
}

import {useEffect,useState} from 'react'
import {Board} from './Board'
import {Polls} from './Polls'
import {createPortal} from 'react-dom'
import {LiveKitRoom,RoomAudioRenderer,GridLayout,ParticipantTile,useTracks,TrackToggle} from '@livekit/components-react'
import {Track} from 'livekit-client'
import '@livekit/components-styles'
import './group.css'
export type Session={id:string,batch_id:string,learner_id:string,starts_at:string,teacher:boolean,available:boolean,seconds_present:number,joined_at:string,ended:boolean,title:string}
type Member={member:string,raised_at:string,seconds_present:number,joined_at:string,mic:boolean,online:boolean}
type Login={url:string,token:string,teacher:boolean,end:number}
function Stage({teacher,mic,ar}:{teacher:boolean,mic:boolean,ar:boolean}){
 const tracks=useTracks([{source:Track.Source.Camera,withPlaceholder:true},{source:Track.Source.ScreenShare,withPlaceholder:false}]).filter(t=>t.participant.identity==='teacher')
 return <div className="group-stage">{tracks.length?<GridLayout tracks={tracks}><ParticipantTile/></GridLayout>:<span style={{alignSelf:'center',textAlign:'center'}}>{ar?'في انتظار المعلم…':'Waiting for the tutor to join…'}</span>}<RoomAudioRenderer/>
 <div>{(teacher||mic)&&<TrackToggle source={Track.Source.Microphone}/>}{teacher&&<><TrackToggle source={Track.Source.Camera}/><TrackToggle source={Track.Source.ScreenShare}/></>}</div></div>
}
export default function Group({session:s,ar,done}:{session:Session,ar:boolean,done:()=>void}){
 const [pen,permit]=useState(false)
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
 return createPortal(<div dir={ar?'rtl':'ltr'} className="group-room" data-lk-theme="default">
 <header><b>{s.title}</b><button onClick={()=>show(!board)}>{board?t('Video','فيديو'):t('Board','السبورة')}</button><span>{connected?t('Connected','متصل'):t('Connecting…','جار الاتصال')}</span><button onClick={done}>{t('Leave','مغادرة')}</button></header>
 {error&&<p role="alert">{t('Could not sync classroom. Check connection or rejoin.','تعذرت المزامنة. أعد الانضمام.')}</p>}
 {login&&<div className="group-layout"><div className="group-primary">{board&&<Board group id={s.id} learner={s.learner_id} ar={ar} readonly={!s.teacher&&!pen}/>}<div style={{height:board?'25%':'100%'}}><LiveKitRoom serverUrl={login.url} token={login.token} audio={false} video={false} onConnected={()=>connect(true)} onDisconnected={done} onError={()=>fail(true)}><Stage ar={ar} teacher={s.teacher} mic={!!me?.mic}/></LiveKitRoom></div></div>
 <aside><h2>{s.teacher?t('Class roster','قائمة الطلاب'):t('Participation','المشاركة')}</h2>
 {early&&<p>{t('Early access · attendance starts at lesson time','الدخول المبكر · يبدأ الحضور وقت الحصة')}</p>}
 {s.teacher&&<p>{people.filter(m=>m.online).length} / {people.length} {t('online','متصل')}</p>}
 {s.teacher&&<button onClick={()=>request('pen')}>{pen?t('Lock student drawing','منع الرسم'):t('Allow student drawing','السماح بالرسم')}</button>}
 <Polls id={s.id} learner={s.learner_id} teacher={s.teacher} ar={ar}/>
 {people.map(m=><section key={m.member}>
 <b>{m.raised_at?'✋ ':''}{s.teacher?'Student '+m.member.slice(0,5):t('You','أنت')}</b>
 <p>{m.online?t('Online','متصل'):t('Offline','غير متصل')} · {m.joined_at?t('Present','حاضر')+' · '+Math.floor(m.seconds_present/60)+'m '+m.seconds_present%60+'s':t('Not marked','غير مسجل')}</p>
 {s.teacher?m.online&&<button onClick={()=>request(m.mic?'mute':'allow',m.member)}>{m.mic?t('Revoke mic','إيقاف الميكروفون'):t('Allow mic','السماح بالميكروفون')}</button>:m.mic?<p>{t('Mic unlocked. Use the microphone button to speak.','يمكنك تشغيل الميكروفون الآن.')}</p>:<button onClick={()=>request(m.raised_at?'lower':'raise')}>{m.raised_at?t('Lower hand','خفض اليد'):t('Raise hand','رفع اليد')}</button>}
 </section>)}
 {s.teacher&&<button className="end" onClick={()=>{if(confirm(t('End this session for everyone?','إنهاء الحصة للجميع؟')))void request('end')}}>{t('End for everyone','إنهاء للجميع')}</button>}
 </aside></div>}</div>,document.body)
}

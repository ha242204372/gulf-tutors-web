import {Capture} from './Replay'
import '@livekit/components-styles'
import {LiveKitRoom,VideoConference,GridLayout,ParticipantTile,RoomAudioRenderer,useTracks} from '@livekit/components-react'
import {Eye} from 'lucide-react'
import {Track} from 'livekit-client'
function Observer({ar,online}:{ar:boolean,online:boolean}){
 const tracks=useTracks([{source:Track.Source.Camera,withPlaceholder:true},{source:Track.Source.ScreenShare,withPlaceholder:false}]).filter(t=>!t.participant.isLocal)
 if(!tracks.length)return <div role="status" className="observer-wait"><Eye size={34}/><strong>{online?(ar?'بانتظار المعلم والطالب':'Waiting for the tutor and student'):(ar?'جارٍ الاتصال…':'Connecting to classroom…')}</strong><span>{ar?'ستظهر الحصة هنا تلقائيًا عند الانضمام. الكاميرا والميكروفون معطلان في وضع المشاهدة.':'The class will appear here automatically when someone joins. Your camera and microphone stay off in observer mode.'}</span></div>
 return <><GridLayout tracks={tracks}><ParticipantTile/></GridLayout><RoomAudioRenderer/></>
}
export default function Conference({id,tutor,allowed,room,leave,connected,ar,online}:{id:string,tutor:boolean,allowed:boolean,ar:boolean,online:boolean,room:{token:string,url:string,observe:boolean},leave:()=>void,connected:()=>void}){
 return <div data-lk-theme="default" style={{height:'100%'}}><LiveKitRoom token={room.token} serverUrl={room.url} video={false} audio={false} onConnected={connected} onDisconnected={leave}>{room.observe?<Observer ar={ar} online={online}/>:<VideoConference chatMessageFormatter={()=>''}/>}{tutor&&<Capture id={id} ar={ar} allowed={allowed&&online}/>}</LiveKitRoom></div>
}


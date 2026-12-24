import {useEffect,useRef,useState} from 'react'
import {useRoomContext} from '@livekit/components-react'
import {Track} from 'livekit-client'
type Clip={id:string,created_at:string,finished:boolean,parts:number}
async function api(id:string,action:string,body:object={}){
 const r=await fetch('/api/clips',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,action,...body}),signal:AbortSignal.timeout(action==='transcribe'?95000:10000)})
 if(!r.ok)throw Error()
 return r.json()
}
export function Capture({id,ar,allowed}:{id:string,ar:boolean,allowed:boolean}){
 const {localParticipant:p}=useRoomContext()
 const [state,set]=useState(''),stop=useRef<()=>void>(()=>{}),mounted=useRef(true)
 const t=(en:string,a:string)=>ar?a:en
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;stop.current()}},[])
 useEffect(()=>{if(!allowed)stop.current()},[allowed])
 async function begin(){
  set('starting')
  let clip='',clear=()=>{}
  try{
   if(!MediaRecorder.isTypeSupported('video/webm'))throw Error()
   const canvas=document.createElement('canvas');canvas.width=960;canvas.height=540
   const ctx=canvas.getContext('2d')!,video=document.createElement('video')
   video.muted=true;video.playsInline=true
   const stream=canvas.captureStream(12)
   const mic=p.getTrackPublication(Track.Source.Microphone)?.track?.mediaStreamTrack
   if(mic)stream.addTrack(mic)
   clear=()=>{stream.getVideoTracks().forEach(x=>x.stop());video.srcObject=null}
   const recorder=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:360000,audioBitsPerSecond:48000})
   clip=(await api(id,'start')).id
   if(!mounted.current){clear();await api(id,'delete',{clip});return}
   let frames=0,n=0,broken=false,queue=Promise.resolve()
   const draw=()=>{
    ctx.fillStyle='#102939';ctx.fillRect(0,0,960,540)
    ctx.fillStyle='white';ctx.font='bold 22px sans-serif';ctx.fillText('Mutqan   /   '+t('Lesson replay','إعادة الدرس'),24,34)
    ctx.font='18px sans-serif';ctx.fillText(Math.floor(frames++/10)+' s',860,34)
    const cam=p.getTrackPublication(Track.Source.Camera)
    if(cam?.track&&!cam.isMuted){
     if((video.srcObject as MediaStream|null)?.getVideoTracks()[0]!==cam.track.mediaStreamTrack){
      video.srcObject=new MediaStream([cam.track.mediaStreamTrack]);void video.play().catch(()=>{})
     }
     if(video.readyState>=2)ctx.drawImage(video,0,48,960,492)
    }
    const board=document.querySelector('.mq-room svg[viewBox="0 0 1000 500"]')
    if(board){
     ctx.fillStyle='white';ctx.fillRect(20,54,920,460)
     for(const el of board.querySelectorAll('polyline')){
      ctx.beginPath();ctx.strokeStyle=el.getAttribute('stroke')||'navy';ctx.lineWidth=4
      for(const pt of Array.from(el.points))ctx.lineTo(20+.92*pt.x,54+.92*pt.y)
      ctx.stroke()
     }
     if(cam?.track&&!cam.isMuted&&video.readyState>=2)ctx.drawImage(video,740,390,196,120)
    }
   }
   draw();recorder.start(2000)
   const timer=setInterval(draw,100)
   const finish=()=>{if(recorder.state!=='inactive')recorder.stop()}
   stop.current=finish
   const limit=setTimeout(finish,10*60000)
   const check=setInterval(()=>api(id,'list').then(v=>{if(!v.agreed||!v.items.some((x:Clip)=>x.id===clip))finish()}).catch(finish),2500)
   recorder.onerror=()=>{broken=true;finish()}
   recorder.ondataavailable=e=>{
    queue=queue.then(async()=>{
     if(broken)return
     const bytes=new Uint8Array(await e.data.arrayBuffer())
     for(let i=0;i<bytes.length;i+=32000){
      const data=btoa(String.fromCharCode(...bytes.subarray(i,i+32000)))
      await api(id,'chunk',{clip,n,data});n++
     }
    }).catch(()=>{broken=true;finish()})
   }
   recorder.onstop=async()=>{
    clearInterval(timer);clearInterval(check);clearTimeout(limit);clear()
    set('saving');await queue
    try{if(broken)throw Error();await api(id,'finish',{clip,n});set('saved')}
    catch{await api(id,'delete',{clip}).catch(()=>{});set('error')}
   }
   set('active')
  }catch{clear();if(clip)await api(id,'delete',{clip}).catch(()=>{});set('error')}
 }
 return <div className="capture">
 {state==='active'?<button onClick={()=>stop.current()}>● {t('Stop & save','إيقاف وحفظ')}</button>:<button title={t('Both approvals required','موافقة الطرفين مطلوبة')} disabled={!allowed||['starting','saving'].includes(state)} onClick={begin}>{t('Record lesson','تسجيل الدرس')}</button>}
 {state==='saving'?'…':state==='saved'?t('Saved','تم الحفظ'):state==='error'?t('Recording unavailable or discarded','التسجيل غير متاح'):null}</div>
}
export function Replays({id,ar,live=false}:{id:string,ar:boolean,live?:boolean}){
 const [items,set]=useState<Clip[]>([]),[url,play]=useState(''),[msg,note]=useState(''),[seconds,time]=useState(0),[asr,enable]=useState(false),[busy,lock]=useState(false)
 const t=(en:string,a:string)=>ar?a:en
 const epoch=useRef(0)
 async function list(){
  try{
   const v=await api(id,'list')
   set(v.items);time(v.seconds);enable(v.asr)
   if(!v.agreed){epoch.current++;play('');note('')}
  }catch{epoch.current++;play('');set([])}
 }
 useEffect(()=>{void list();if(!live&&!url)return;const timer=setInterval(list,3500);return()=>clearInterval(timer)},[id,live,url])
 useEffect(()=>()=>{if(url)URL.revokeObjectURL(url)},[url])
 async function run(c:Clip,action:string){
  const key=++epoch.current
  lock(true);note('');play('')
  try{
   const clip=c.id
   if(action==='read'){
    const parts:Blob[]=[]
    for(let n=0;n<c.parts;n+=8){
     const {chunks}=await api(id,action,{clip,n})
     if(epoch.current!==key)return
     for(const x of chunks)parts.push(new Blob([Uint8Array.from(atob(x),s=>s.charCodeAt(0))]))
    }
    play(URL.createObjectURL(new Blob(parts,{type:'video/webm'})))
   }else{
    const v=await api(id,action,{clip})
    if(key===epoch.current)note(v.text||'')
    await list()
   }
  }catch{note(t('Replay or transcript unavailable','تعذر تحميل التسجيل أو النص'))}finally{lock(false)}
 }
 return <div className="replays">
 <small>{t('Time together','مدة الحضور')} · {Math.floor(seconds/60)}m {seconds%60}s</small>
 {items.some(x=>!x.finished)&&<strong role="status"> ● {t('Recording','جارٍ التسجيل')}</strong>}
 {items.filter(c=>c.finished).map(c=><div key={c.id}><button disabled={busy} onClick={()=>run(c,'read')}>{t('Play recording','تشغيل التسجيل')} · {new Date(c.created_at).toLocaleTimeString()}</button>
 {asr&&<button disabled={busy} onClick={()=>run(c,'transcribe')}>{t('Transcribe locally','نسخ محلي')}</button>}
 <button disabled={busy} onClick={()=>{if(confirm(t('Delete this recording for everyone?','حذف التسجيل للجميع؟')))void run(c,'delete')}}>{t('Delete','حذف')}</button></div>)}
 {busy&&'…'}{url&&<video controls playsInline src={url} style={{width:'100%'}}/>}{msg&&<p dir="auto">{msg}</p>}</div>
}

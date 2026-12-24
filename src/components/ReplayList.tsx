import {useEffect,useRef,useState} from 'react'
import {api,type Clip} from './clipApi'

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

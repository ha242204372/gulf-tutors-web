import {useEffect,useRef,useState,type PointerEvent} from 'react'
type Line={color:string,xy:number[]}
export function Board({id,ar,readonly=false,group=false,learner}:{id:string,ar:boolean,readonly?:boolean,group?:boolean,learner?:string}){
 const [lines,set]=useState<Line[]>([]),[ink,color]=useState('navy'),[draft,draw]=useState<Line>(),[error,fail]=useState(false)
 const rev=useRef(-1),pen=useRef<number|null>(null)
 async function sync(change:object={}){
  try{
   const r=await fetch(group?'/api/groups':'/api/lesson',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,learner,action:'board',after:rev.current,...change})})
   if(!r.ok)throw Error()
   const data=await r.json()
   if(data.lines&&data.rev>rev.current){set(data.lines);rev.current=data.rev}
   if(Object.keys(change).length)fail(false)
  }catch{fail(true)}
 }
 useEffect(()=>{void sync();const timer=setInterval(()=>sync(),1000);return()=>clearInterval(timer)},[id])
 function point(e:PointerEvent<SVGSVGElement>){
  const r=e.currentTarget.getBoundingClientRect()
  return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height].map(n=>Math.max(0,Math.min(1000,Math.round(n*1000))))
 }
 return <div className="my-4 rounded-2xl bg-slate-900 p-3 text-white">
 <div className="flex flex-wrap gap-2 items-center"><strong>{ar?'سبورة مشتركة':'Shared board'}</strong>
 {!readonly&&<>{['navy','teal','red'].map((c,i)=><button type="button" key={c} aria-pressed={ink===c} onClick={()=>color(c)} style={{background:'white',color:c,border:ink===c?'3px solid orange':'3px solid transparent'}}>{ar?['أزرق','أخضر','أحمر'][i]:c}</button>)}
 <button type="button" onClick={()=>sync({undo:true})}>{ar?'تراجع عن خطي':'Undo my stroke'}</button></>}</div>
 <svg viewBox="0 0 1000 500" preserveAspectRatio="none" style={{width:'100%',aspectRatio:'2',pointerEvents:readonly?'none':'auto',touchAction:'none',cursor:'crosshair',background:'radial-gradient(#ccd7df 1px, transparent 1px) 0 0/18px 18px white',borderRadius:12,marginTop:8}}
 onPointerDown={e=>{if(pen.current!==null)return;pen.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);draw({color:ink,xy:point(e)})}}
 onPointerMove={e=>{if(pen.current===e.pointerId&&draft&&draft.xy.length<1998)draw({...draft,xy:draft.xy.concat(point(e))})}}
 onPointerCancel={()=>{pen.current=null;draw(undefined)}}
 onPointerUp={e=>{if(pen.current!==e.pointerId||!draft)return;pen.current=null;void sync({line:{...draft,xy:draft.xy.concat(point(e))}});draw(undefined)}}>
 {(draft?[...lines,draft]:lines).map((l,i)=><polyline key={i} points={l.xy.map((n,j)=>j%2?n/2:n).join(' ')} stroke={l.color} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" fill="none"/>)}</svg>
 <small>{group?(ar?'سبورة المجموعة':'Shared with this class'):ar?'تُحفظ في تقرير الحصة':'Saved with the lesson report'}</small>
 {error&&<div role="alert">{ar?'تعذرت المزامنة':'Sync failed. Check your connection or undo a stroke if the board is full.'}</div>}</div>
}
export function Archive({id,ar}:{id:string,ar:boolean}){
 const [lines,set]=useState<Line[]>(),[error,fail]=useState(false)
 async function read(){
  try{
   const r=await fetch('/api/lesson',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,action:'archive'})})
   if(!r.ok)throw Error()
   set((await r.json()).lines);fail(false)
  }catch{fail(true)}
 }
 return <div><button type="button" onClick={()=>lines?set(undefined):void read()}>{lines?(ar?'إغلاق':'Close board'):(ar?'عرض السبورة':'View whiteboard')}</button>
 {error&&<p role="alert">{ar?'تعذر التحميل':'Could not load board'}</p>}
 {lines&&(lines.length?<svg className="w-full rounded-xl bg-white" viewBox="0 0 1000 500">{lines.map((l,i)=><polyline key={i} points={l.xy.map((n,j)=>j%2?n/2:n).join(' ')} stroke={l.color} strokeWidth={4} strokeLinecap="round" fill="none"/>)}</svg>:<p>{ar?'لم يتم الرسم':'No drawings for this lesson'}</p>)}</div>
}

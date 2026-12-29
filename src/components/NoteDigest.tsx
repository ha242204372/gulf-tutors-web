import {useEffect,useState} from 'react'
type LocalAI={
 availability:()=>Promise<string>
 create:()=>Promise<{summarize:(text:string)=>Promise<string>,destroy:()=>void}>
}
export function NoteDigest({notes,ar}:{notes:string,ar:boolean}){
 const [status,set]=useState('checking'),[result,show]=useState('')
 const ai=(window as Window & {Summarizer?:LocalAI}).Summarizer
 const t=(en:string,a:string)=>ar?a:en
 useEffect(()=>{
  let current=true
  show('')
  set('checking')
  const timer=setTimeout(()=>{if(current)set('unavailable')},5000)
  async function check(){
   try{const state=await ai?.availability()
    if(current)set(state==='available'?'ready':'unavailable')
   }catch{if(current)set('unavailable')}
   finally{clearTimeout(timer)}
  }
  void check()
  return ()=>{current=false;clearTimeout(timer)}
 },[ai,notes])
 async function generate(){
  if(!ai||status!=='ready')return
  set('busy')
  let model
  try{
   model=await ai.create()
   const text=(await model.summarize(notes)).trim()
   if(!text)throw Error()
   show(text);set('done')
  }catch{set('failed')}finally{model?.destroy()}
 }
 return <div className="my-3 rounded-xl border border-[var(--vz-border)] p-3 text-sm" aria-live="polite">
 {status==='ready'&&<button type="button" onClick={generate}>{t('Summarize notes on this device','تلخيص الملاحظات على هذا الجهاز')}</button>}
 {status==='busy'&&t('Summarizing…','جارٍ التلخيص…')}
 {status==='done'&&<><b>{t('AI draft · Check against tutor notes','مسودة آلية · راجع ملاحظات المعلم')}</b><p className="whitespace-pre-line" dir="auto">{result}</p></>}
 {status==='unavailable'&&t('On-device AI unavailable. See the original tutor notes above.','التلخيص الآلي غير متاح على هذا الجهاز. راجع ملاحظات المعلم أعلاه.')}
 {status==='failed'&&t('Could not summarize these notes. Use the original report above.','تعذر التلخيص. راجع التقرير أعلاه.')}
 </div>
}

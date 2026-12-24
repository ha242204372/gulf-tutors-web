import {useState} from 'react'
export function Coach({ar,staff,context}:{ar:boolean,staff:boolean,context:string}){
 const [text,set]=useState(''),[busy,lock]=useState(false)
 const t=(en:string,a:string)=>ar?a:en
 return <details><summary>{t('AI lesson assistant','مساعد الدرس الذكي')}</summary>
 <p>{t('Draft only. Review before sharing. Omit names and personal details.','مسودة للمراجعة. لا تضع أسماء أو بيانات شخصية.')}</p>
 <form onSubmit={async e=>{
  e.preventDefault();const f=new FormData(e.currentTarget);lock(true);set('')
  try{
   const r=await fetch('/api/coach',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:f.get('kind'),notes:f.get('notes'),ar})})
   if(!r.ok)throw Error()
   set((await r.json()).text)
  }catch{set(t('Local model unavailable. Ask the administrator to check the AI service.','النموذج المحلي غير متاح حالياً.'))}finally{lock(false)}
 }}>
 <select name="kind">{staff&&<><option value="homework">{t('Homework','واجب')}</option><option value="quiz">{t('Quiz questions','أسئلة اختبار')}</option><option value="summary">{t('Lesson summary','ملخص الدرس')}</option></>}<option value="plan">{t('Personal study plan','خطة دراسة شخصية')}</option></select>
 <textarea required minLength={3} maxLength={6000} rows={5} name="notes" defaultValue={context.slice(0,6000)}/>
 <button disabled={busy}>{busy?'…':t('Generate draft','إنشاء مسودة')}</button></form>
 {text&&<p dir="auto" style={{whiteSpace:'pre-wrap'}}>{text}</p>}</details>
}

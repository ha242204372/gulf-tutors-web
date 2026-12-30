import {useEffect,useState} from 'react'
import {Logo} from './Logo'
import {Coach} from './Coach'
import {QRCodeSVG} from 'qrcode.react'
import './study.css'
type Row={id:string,title:string}
type Item={id:string,prompt:string,choices:string[],correct:number,topic:string}
type Data={staff:boolean,live:boolean,title:string,lessons:(Row&{chapter:string,notes:string,done:boolean})[],exams:(Row&{kind:string,minutes:number,best:number|null,average:number|null,attempts:number})[],bank:Item[],active:{id:string,assessment_id:string,deadline:string,answers:Record<string,number>,questions:Item[]}[],topics:{topic:string,total:number,hits:number}[],certificate?:{id:string,issued_at:string},now:number}
export function Verify({id,ar}:{id:string,ar:boolean}){
 const [value,set]=useState<{title:string,issued_at:string}|null>()
 useEffect(()=>{fetch('/api/certificate/'+encodeURIComponent(id)).then(r=>r.ok?r.json():null).then(set).catch(()=>set(null))},[id])
 return <div className="study"><Logo className="h-9"/><h2>{value===undefined?'…':value?ar?'شهادة موثقة':'Verified certificate':ar?'تعذر التحقق':'Could not verify'}</h2>{value&&<p>{value.title} · {value.issued_at.slice(0,10)} · {id}</p>}<a href="/academy">← Academy</a></div>
}
export function Study({learner,ar}:{learner?:string,ar:boolean}){
 const [rows,set]=useState<Row[]>([]),[batch,select]=useState('')
 useEffect(()=>{fetch('/api/study').then(r=>r.ok?r.json():[]).then(set).catch(()=>set([]))},[])
 const t=(e:string,a:string)=>ar?a:e
 if(!rows.length)return null
 return <details className="study"><summary>{t('Learning centre · Lessons, exams & certificates','مركز التعلم · الدروس والاختبارات والشهادات')}</summary>
 <label>{t('Course','الدورة')}<select value={batch} onChange={e=>select(e.target.value)}><option value="">—</option>{rows.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select></label>
 {batch&&<Course key={batch+learner} {...{batch,learner,ar}}/>}</details>
}
function Course({batch,learner,ar}:{batch:string,learner?:string,ar:boolean}){
 const t=(en:string,a:string)=>ar?a:en
 const [d,set]=useState<Data>(),[busy,lock]=useState(false),[error,fail]=useState(false),[clock,tick]=useState(0),[offset,adjust]=useState(0)
 async function run(action:string,body:object={},form?:HTMLFormElement){
  lock(true)
  try{
   const r=await fetch('/api/study',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({batch,learner,action,...body})})
   if(!r.ok)throw Error()
   const data=await r.json();adjust(data.now-Date.now());tick(data.now);set(data);fail(false);form?.reset()
  }catch{fail(true)}finally{lock(false)}
 }
 useEffect(()=>{void run('read')},[])
 useEffect(()=>{
  if(!d?.active.length)return
  const timer=setInterval(()=>tick(Date.now()+offset),1000)
  return ()=>clearInterval(timer)
 },[d,offset])
 useEffect(()=>{if(!busy&&!error&&d?.active.some(x=>Date.parse(x.deadline)<=clock))void run('read')},[clock,busy])
 const form=(action:string)=>(e:React.FormEvent<HTMLFormElement>)=>{
  e.preventDefault();const f=e.currentTarget,fd=new FormData(f),body=Object.fromEntries(fd)
  void run(action,{...body,minutes:Number(body.minutes),correct:Number(body.correct),choices:fd.getAll('option'),ids:fd.getAll('item')},f)
 }
 const warning=error&&<p role="alert">{t('Could not save or load. Check the selected student and try again.','تعذر الحفظ أو التحميل. تحقق من الطالب المحدد.')} <button onClick={()=>run('read')}>{t('Reload','تحديث')}</button></p>
 if(!d)return warning||<p>…</p>
 const count=d.lessons.filter(x=>x.done).length+d.exams.filter(e=>(e.best??0)>=70).length,total=d.lessons.length+d.exams.length
 const cert=d.certificate
 const url=location.origin+'/academy#verify/'+cert?.id
 return <div>{warning}
 <Coach key={d.topics.map(x=>x.total).join(',')+d.lessons.length} ar={ar} staff={d.staff} context={[d.title,...d.lessons.map(l=>l.title+' '+l.notes),...d.topics.map(t=>t.topic+': '+t.hits+'/'+t.total)].join('\n')}/>
 {!d.live&&d.staff&&<fieldset disabled={busy}>
 <form onSubmit={form('lesson')}><b>{t('1 · Lesson library','١ · مكتبة الدروس')}</b>
 <input name="chapter" placeholder={t('Chapter','الفصل')} required/><input name="title" placeholder={t('Lesson title','عنوان الدرس')} required/>
 <textarea name="notes" placeholder={t('Study notes & resources','ملاحظات وموارد')} maxLength={8000} required/><button>{t('Add lesson','أضف الدرس')}</button></form>
 <form onSubmit={form('question')}><b>{t('2 · Question bank','٢ · بنك الأسئلة')}</b>
 <input required name="topic" placeholder={t('Topic','الموضوع')}/><input name="prompt" placeholder={t('Question','السؤال')} required/>
 {[1,2,3,4].map(n=><input key={n} name="option" required placeholder={t('Choice ','الخيار ')+n}/>)}
 <label>{t('Correct choice','الإجابة الصحيحة')}<select name="correct">{[0,1,2,3].map(n=><option key={n} value={n}>{n+1}</option>)}</select></label><button>{t('Save question','حفظ السؤال')}</button></form>
 <form onSubmit={form('assessment')}><b>{t('3 · Build assessment','٣ · إنشاء اختبار')}</b>
 <input name="title" placeholder={t('Assessment title','اسم الاختبار')} required/><select name="kind"><option value="quiz">{t('Quiz','اختبار قصير')}</option><option value="mock">{t('Mock exam','اختبار تجريبي')}</option><option value="exam">{t('Final exam','اختبار نهائي')}</option></select>
 <label>{t('Minutes','دقائق')}<input type="number" min={1} max={180} defaultValue={15} name="minutes" required/></label>
 {d.bank.map(q=><label key={q.id}><input type="checkbox" name="item" value={q.id}/> {q.topic} · {q.prompt} ✓ {q.choices[q.correct]}</label>)}
 <button disabled={!d.bank.length}>{t('Add assessment','إضافة اختبار')}</button></form>
 </fieldset>}
 {d.live&&!d.staff&&<><h2>{count} / {total} {t('completed','مكتمل')}</h2><progress value={count} max={total||1}/><p>{t('Complete all lessons and score 70% or higher on each assessment. Retakes are available below 70%.','أكمل كل الدروس واحصل على ٧٠٪ في كل اختبار. يمكنك الإعادة إذا لم تنجح.')}</p></>}
 {!d.live&&!d.staff&&<p>{t('The tutor has not published lessons yet.','لم ينشر المعلم الدروس بعد.')}</p>}
 {d.lessons.map(l=><details key={l.id}><summary>{l.done?'✓ ':''}{l.chapter} / {l.title}</summary><p style={{whiteSpace:'pre-wrap'}}>{l.notes}</p>{!d.staff&&!l.done&&<button disabled={busy} onClick={()=>run('complete',{id:l.id})}>{t('Mark complete','إتمام الدرس')}</button>}</details>)}
 {d.exams.map(e=>{
 const a=d.active.find(x=>x.assessment_id===e.id)
 const seconds=a?Math.max(0,Math.ceil((Date.parse(a.deadline)-clock)/1000)):0
 return <section key={e.id}><b>{e.title} · {e.kind} · {e.minutes} min</b>
 <p>{t('Attempts','المحاولات')} {e.attempts} · {d.staff?t('Group average','متوسط المجموعة'):t('Best score','أفضل نتيجة')} {e.best===null?'—':(d.staff?e.average:e.best)+'%'}</p>
 {a?<><strong>{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</strong>
 {a.questions.map((q,i)=><fieldset key={q.id} disabled={busy||!seconds}><legend>{i+1}. {q.prompt}</legend>{q.choices.map((v,k)=><label key={k}><input type="radio" name={a.id+q.id} checked={a.answers[q.id]===k} onChange={()=>run('answer',{id:a.id,question:q.id,choice:k})}/> {v}</label>)}</fieldset>)}
 <button disabled={busy} onClick={()=>run('submit',{id:a.id})}>{t('Submit answers','تسليم الإجابات')}</button></>:!d.staff&&(e.best??0)<70&&<button disabled={busy} onClick={()=>run('start',{id:e.id})}>{t('Start timed assessment','بدء الاختبار المؤقت')}</button>}</section>})}
 {!d.live&&d.staff&&<button disabled={busy||!total||!d.exams.length||!d.lessons.length} onClick={()=>{if(confirm(t('Publish and lock these lessons and assessments?','نشر الدروس والاختبارات وقفلها؟')))void run('publish')}}>{t('Publish & lock syllabus','نشر وقفل المنهج')}</button>}
 {!!d.topics.length&&<h2>{t('Topic results · All attempts','نتائج المواضيع · كل المحاولات')}</h2>}
 {d.topics.map(x=><p key={x.topic}>{x.topic} · {x.hits}/{x.total} {x.hits/x.total<.7?t('· Needs practice','· يحتاج إلى تدريب'):''}<progress value={x.hits} max={x.total}/></p>)}
 {cert&&<section className="study-cert"><QRCodeSVG value={url} size={110} marginSize={3}/><Logo className="h-9"/><h2>{t('Certificate of completion','شهادة إتمام')}</h2>{d.title} · {cert.issued_at.slice(0,10)}<p><a href={url}>{t('Verify certificate','تحقق من الشهادة')} ↗</a></p></section>}
 </div>
}

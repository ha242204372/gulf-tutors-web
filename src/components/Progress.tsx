import {useState} from 'react'
import {createPortal} from 'react-dom'
import {Printer} from 'lucide-react'
import {Logo} from './Logo'
import type {Work} from './Homework'
import type {SubjectId} from '../data/tutors'
import {useApp} from '../context/AppContext'
import './progress.css'
type Row={id:string,homework?:Work|null,teacher_name?:string,intro_time?:string,subject?:string,attendance?:string,strengths?:string,next_steps?:string,status:string,paired:boolean}
export function Progress({rows,ar,student}:{student?:string,rows:Row[],ar:boolean}){
 const {t:copy,currency}=useApp()
 const t=(e:string,a:string)=>ar?a:e
 const [subject,filter]=useState(''),[period,range]=useState(0),[monthly,group]=useState(true),[focus,inspect]=useState('')
 const zone=currency==='SAR'?'Asia/Riyadh':'Asia/Dubai'
 const date=(v:string,month=false)=>new Date(v).toLocaleDateString(ar?'ar-EG':'en-GB',{timeZone:zone,month:'short',year:'numeric',day:month?undefined:'numeric'})
 const label=(s?:string)=>copy.subjects[s as SubjectId]||t('Unspecified','غير محدد')
 const all=rows.filter(b=>b.paired&&b.intro_time&&b.status!=='cancelled'&&(b.strengths||Date.parse(b.intro_time)+3600000<=Date.now())).sort((a,b)=>a.intro_time!.localeCompare(b.intro_time!))
 const list=all.filter(b=>(!subject||subject===b.subject)&&(!period||Date.parse(b.intro_time!)>=Date.now()-period*86400000))
 const work=list.filter(b=>b.homework),done=work.filter(b=>b.homework?.answer).length
 const scores=work.filter(b=>b.homework?.score!=null)
 const avg=(r:Row[])=>r.length?Math.round(r.reduce((a,b)=>a+b.homework!.score!,0)/r.length):0
 const marked=list.filter(b=>b.attendance),attended=marked.filter(b=>b.attendance!=='absent').length
 const points=new Map<string,Row[]>()
 for(const b of scores){
  const key=monthly?date(b.intro_time!,true):b.id
  points.set(key,[...(points.get(key)||[]),b])
 }
 const visible=[...points].slice(-12)
 const selected=visible.find(([k])=>k===focus)||visible[visible.length-1]
 const summary=[[t('Submitted','تم التسليم'),done+'/'+work.length],[t('Average score','متوسط الدرجات'),scores.length?avg(scores)+'%':'—'],[t('Attended incl. late','الحضور مع التأخير'),attended+'/'+marked.length],[t('Unmarked','غير مسجل'),list.length-marked.length]]
 const status=(s?:string)=>s==='late'?t('Late','متأخر'):s==='present'?t('Present','حاضر'):s==='absent'?t('Absent','غائب'):t('Unmarked','غير مسجل')
 const periodName=period?period+t(' days',' يوم'):t('All dates','كل التواريخ')
 return <section className="learning">
 <div className="lp-row"><h2>{t('Homework progress','تقدم الواجبات')}</h2><button disabled={!list.length} onClick={()=>window.print()}><Printer size={16}/> {t('Print / Save PDF','طباعة / حفظ PDF')}</button></div>
 <div className="lp-row"><select aria-label={t('Subject','المادة')} value={subject} onChange={e=>filter(e.target.value)}><option value="">{t('All subjects','جميع المواد')}</option>{[...new Set(all.map(b=>b.subject))].map(s=>s&&<option key={s} value={s}>{label(s)}</option>)}</select>
 <select aria-label={t('Period','المدة')} value={period} onChange={e=>range(+e.target.value)}><option value={0}>{t('All dates','كل التواريخ')}</option>{[30,90,180].map(n=><option key={n} value={n}>{n}{t(' days',' يوم')}</option>)}</select></div>
 <div className="lp-stats">{summary.map(([k,v])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>
 <div className="lp-row"><b>{t('Assignment scores','درجات الواجبات')}</b><div>{[true,false].map(m=><button key={String(m)} aria-pressed={monthly===m} onClick={()=>{group(m);inspect('')}}>{m?t('Monthly','شهري'):t('By lesson','حسب الحصة')}</button>)}</div></div>
 {selected?<><div className="lp-chart">{visible.map(([k,r])=><button key={k} aria-pressed={selected[0]===k} onClick={()=>inspect(k)}><strong>{avg(r)}%</strong><i style={{height:Math.max(3,avg(r)*1.25)}}/><small>{monthly?k:date(r[0].intro_time!)}</small></button>)}</div>
 <div aria-live="polite">{selected[1].map(b=><div className="lp-row" key={b.id}><span>{date(b.intro_time!)} · {label(b.subject)} · {b.teacher_name}</span><b>{b.homework!.score}%</b></div>)}</div></>:<p>{t('No graded work for this selection.','لا توجد درجات لهذا الاختيار.')}</p>}
 {createPortal(<div className="lp-paper" dir={ar?'rtl':'ltr'}><Logo className="mb-4 h-10"/><h1>{t('Learning progress report','تقرير تقدم الأسرة')}</h1>
 <p>{student}</p><p>{subject?label(subject):t('All subjects','جميع المواد')} · {periodName} · {date(new Date().toISOString())}</p>
 {summary.map(([k,v])=><span key={k}>{k} {v}　</span>)}
 {list.map(b=><article key={b.id}><b>{date(b.intro_time!)} · {label(b.subject)} · {b.teacher_name}</b><p>{status(b.attendance)} · {b.homework?.score!=null?b.homework.score+'/100':t('No grade','دون درجة')}</p><p>{b.strengths}</p><p>{b.next_steps}</p><p>{b.homework?.feedback}</p></article>)}</div>,document.body)}
 </section>
}

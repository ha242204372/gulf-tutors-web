import {Bookmark,Search,SlidersHorizontal,CalendarDays,ArrowUpRight,BookOpen,MapPin,CheckCircle2} from 'lucide-react'
import {useState} from 'react'
import {useApp} from '../context/AppContext'
import type {RequestRow} from './Market'
export function JobShelf({rows,role,words,zone,save,busy}:{rows:RequestRow[],role:string,words:Record<string,string>,zone:string,save:(v:RequestRow)=>void,busy:boolean}){
 const {language,t}=useApp()
 const tr=(en:string,ar:string)=>language==='ar'?ar:en
 const tutor=role==='tutor'
 const [tab,pick]=useState('all'),[q,search]=useState(''),[cur,choose]=useState(''),[money,currency]=useState(''),[min,low]=useState(''),[max,high]=useState(''),[sort,order]=useState('new'),[expanded,toggle]=useState(false)
 const tabs=[['all',tr('All','الكل')],...(tutor?[['saved',tr('Saved','المحفوظة')],['sent',tr('My proposals','عروضي')]]:[['pending',words.pending]]),['open',words.open],['matched',tr('Milestones','الأهداف')]]
 function matches(v:RequestRow,key:string){
  return key==='all'||(key==='saved'?v.saved:key==='sent'?v.offers.length>0:v.state===key)
 }
 const list=rows.filter(v=>matches(v,tab)&&(!cur||v.curriculum===cur)&&(!money||v.currency===money)&&(!min||v.budget/v.sessions>=Number(min))&&(!max||v.budget/v.sessions<=Number(max))&&q.trim().toLowerCase().split(/\s+/).every(word=>[v.city,v.board,t.subjects[v.subject],t.curricula[v.curriculum],words[v.goal],v.screening].join(' ').toLowerCase().includes(word)))
 if(sort==='date')list.sort((a,b)=>Date.parse(a.first_slot)-Date.parse(b.first_slot))
 if(sort==='budget')list.sort((a,b)=>a.currency.localeCompare(b.currency)||b.budget/b.sessions-a.budget/a.sessions)
 function reset(){choose('');currency('');low('');high('');search('');pick('all');order('new')}
 return <>
 <div className="job-search"><Search size={20}/><input aria-label={tr('Search requests','بحث')} type="search" placeholder={tr('Search subject, exam board or city','ابحث بالمادة أو الاختبار أو المدينة')} value={q} onChange={e=>search(e.target.value)}/>
 <button className="filter-mobile" aria-expanded={expanded} onClick={()=>toggle(!expanded)}><SlidersHorizontal size={17}/>{tr('Filters','الفلاتر')}</button></div>
 <div className="job-grid">
 <aside className={expanded?'visible-filter':''}>
 <div className="job-line"><b><SlidersHorizontal size={17}/>{tr('Filters','الفلاتر')}</b><button onClick={reset}>{tr('Reset','مسح')}</button></div>
 <label>{tr('Curriculum','المنهج')}<select value={cur} onChange={e=>choose(e.target.value)}><option value="">{tr('All curricula','كل المناهج')}</option>{[...new Set(rows.map(v=>v.curriculum))].map(k=><option key={k} value={k}>{k==='igcse'?'IGCSE / O & A Levels':t.curricula[k]}</option>)}</select></label>
 <label>{tr('Currency','العملة')}<select value={money} onChange={e=>currency(e.target.value)}><option value="">SAR + AED</option><option>SAR</option><option>AED</option></select></label>
 <b>{tr('Hourly budget','ميزانية الساعة')}</b><div className="job-range">{[min,max].map((x,i)=><input key={i} min={0} type="number" aria-label={i?'Maximum':'Minimum'} placeholder={i?tr('Max','أقصى'):tr('Min','أدنى')} value={x} onChange={e=>(i?high:low)(e.target.value)}/>)}</div>
 {min&&max&&+min>+max&&<p role="alert">{tr('Maximum must be at least the minimum.','تحقق من حدود الميزانية.')}</p>}
 </aside>
 <div className="job-list">
 <div className="job-tabs">{tabs.map(([k,label])=><button key={k} aria-pressed={tab===k} onClick={()=>pick(k)}>{label} <small>{rows.filter(v=>matches(v,k)).length}</small></button>)}</div>
 <div className="job-line"><span aria-live="polite">{list.length} {tr('results','نتيجة')}</span>
 <select aria-label={tr('Sort','ترتيب')} value={sort} onChange={e=>order(e.target.value)}><option value="new">{tr('Newest first','الأحدث')}</option><option value="date">{tr('Assessment date','تاريخ التقييم')}</option><option value="budget">{tr('Highest rate by currency','أعلى سعر حسب العملة')}</option></select></div>
 {!list.length&&<div className="job-tile"><h3>{tab==='saved'?tr('No saved jobs here yet','لا توجد وظائف محفوظة'):tr('No matching requests','لا توجد طلبات مطابقة')}</h3><button onClick={reset}>{tr('Show all','عرض الكل')}</button></div>}
 {list.map(v=>{
 const plan=v.offers.find(o=>o.booked)?.milestones,completed=plan?.filter(m=>m.approved).length
 const link='#jobs/'+v.id
 return <article className="job-tile" key={v.id}>
 <div className="job-line"><span className="job-chip">{v.cancelled?tr('Cancelled','ملغي'):words[v.state]}</span>
 {tutor&&(v.saved||v.state==='open')&&<button className="save-job" disabled={busy} aria-pressed={v.saved} onClick={()=>save(v)}><Bookmark size={17} fill={v.saved?'currentColor':'none'}/>{v.saved?tr('Saved','محفوظ'):tr('Save','حفظ')}</button>}</div>
 <div className="job-line"><h3><a href={link}>{t.subjects[v.subject]} · {v.board||t.curricula[v.curriculum]}</a></h3><b className="job-rate">{v.currency} {+(v.budget/v.sessions).toFixed(2)}<small> / {tr('hour','ساعة')}</small></b></div>
 <p>{words[v.goal]} · {t.grades[v.grade]} {v.target_grade&&' · '+tr('Target ','الهدف ')+v.target_grade} {v.female_only&&tr(' · Female tutor only',' · معلمة فقط')}</p>
 <div className="job-meta"><span><BookOpen size={16}/>{v.sessions} {tr('lessons','حصص')}</span>{v.city&&<span><MapPin size={16}/>{v.city}</span>}<span><CalendarDays size={16}/>{new Date(v.first_slot).toLocaleString(language,{timeZone:'Asia/'+zone,dateStyle:'medium',timeStyle:'short'})} · {zone}</span></div>
 {plan&&<div className="job-progress"><b>{completed}/4 {tr('weeks approved','أسابيع معتمدة')}</b><progress value={completed} max={4}/></div>}
 <div className="job-line job-bottom"><span>{tutor?v.offers.length?<><CheckCircle2 size={16}/>{tr('Proposal sent','تم تقديم العرض')}</>:tr('Four-week plan','خطة أربعة أسابيع'):v.offers.length+' '+tr('proposals','عروض')}</span>
 <a href={link}>{plan?tr('Track progress','تتبع التقدم'):!tutor&&v.offers.length?tr('Compare proposals','قارن العروض'):tr('View request','عرض الطلب')} <ArrowUpRight size={17}/></a></div>
 </article>})}
 </div></div></>
}

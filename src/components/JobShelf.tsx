import {useState} from 'react'
import {useApp} from '../context/AppContext'
import type {RequestRow} from './Market'
import {isStale} from '../lib/bidFlow'
import {RequestCard,useNames,useTr} from './BidFlow'
// The tutor's list: open jobs, their own bids, and jobs they saved.
export function JobShelf({rows,zone,save,busy,start}:{rows:RequestRow[],zone:string,save:(v:RequestRow)=>void,busy:boolean,start:string}){
 const {t}=useApp(),tr=useTr(),names=useNames()
 const [tab,pick]=useState(start),[q,search]=useState(''),[cur,choose]=useState(''),[sort,order]=useState('new')
 const mine=(v:RequestRow)=>v.offers.some(b=>b.mine)
 const groups:Record<string,RequestRow[]>={open:rows.filter(v=>v.state==='open'&&!mine(v)&&!isStale(v)),bids:rows.filter(mine),saved:rows.filter(v=>v.saved&&!mine(v))}
 const list=groups[tab].filter(v=>(!cur||v.curriculum===cur)&&q.trim().toLowerCase().split(/\s+/).every(word=>[v.city,names.curriculum(v),names.subject(v),names.grade(v)].join(' ').toLowerCase().includes(word)))
 if(sort==='date')list.sort((a,b)=>Date.parse(a.first_slot)-Date.parse(b.first_slot))
 if(sort==='budget')list.sort((a,b)=>b.budget/b.sessions-a.budget/a.sessions)
 const kinds=[...new Set(groups[tab].map(v=>v.curriculum))]
 return <>
 <div className="bf-tabs">{[['open',tr('Open jobs','طلبات متاحة')],['bids',tr('My bids','عروضي')],['saved',tr('Saved','المحفوظة')]].map(([k,label])=><button key={k} aria-pressed={tab===k} onClick={()=>{pick(k);choose('')}}>{label} {groups[k].length}</button>)}</div>
 {groups[tab].length>3&&<div className="bf-line" style={{marginBottom:14}}><input style={{flex:'1 1 220px'}} type="search" aria-label={tr('Search','بحث')} placeholder={tr('Subject, grade or city','المادة أو الصف أو المدينة')} value={q} onChange={e=>search(e.target.value)}/>
 {kinds.length>1&&<select aria-label={tr('Curriculum','المنهج')} value={cur} onChange={e=>choose(e.target.value)}><option value="">{tr('All curricula','كل المناهج')}</option>{kinds.map(k=><option key={k} value={k}>{t.curricula[k]||k}</option>)}</select>}
 <select aria-label={tr('Sort','ترتيب')} value={sort} onChange={e=>order(e.target.value)}><option value="new">{tr('Newest first','الأحدث')}</option><option value="date">{tr('Earliest lesson','أقرب موعد')}</option><option value="budget">{tr('Highest rate','أعلى سعر')}</option></select></div>}
 {list.map(v=><RequestCard key={v.id} row={v} role="tutor" zone={zone} extra={!mine(v)&&<button className="bf-link" disabled={busy} aria-pressed={v.saved} onClick={()=>save(v)}>{v.saved?tr('Saved ✓','محفوظ ✓'):tr('Save','حفظ')}</button>}/>)}
 {!list.length&&<p className="bf-mute">{q||cur?tr('No match. Change the search.','لا نتائج. غيّر البحث.'):tab==='bids'?tr('You have not sent a bid yet.','لم ترسل أي عرض بعد.'):tab==='saved'?tr('No saved jobs.','لا توجد طلبات محفوظة.'):tr('No open request matches your subjects now. We will notify you when one does.','لا يوجد طلب يناسب تخصصك الآن. سنخبرك عند توفره.')}</p>}
 </>
}

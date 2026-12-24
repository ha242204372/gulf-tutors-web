import {useState} from 'react'
import {ChevronLeft,ChevronRight,Clock3,Globe2,Plus,X,CalendarDays} from 'lucide-react'
import './planner.css'

const iso=(d:Date)=>d.toISOString().slice(0,10)
const shift=(day:string,n:number)=>iso(new Date(Date.parse(day)+n*86400000))
const pad=(n:number)=>String(n).padStart(2,'0')
type Props={scheduled?:boolean,title?:string,request?:boolean,exam?:boolean,min?:string,detail?:(day:string,times:string[],hours:number[])=>React.ReactNode,slots:{starts_at:string}[],zone:string,z:(s:string)=>void,ar:boolean,message?:string,busy?:boolean,action?:(p:object)=>Promise<void>}
export function Planner({slots,zone,z,ar,message,busy,action,scheduled,title,detail,request,exam,min}:Props){
 const t=(a:string,b:string)=>ar?b:a
 const offset=zone==='Dubai'?4:3
 const local=(n:number)=>new Date(n+offset*3600000)
 const now=Date.now(),today=iso(local(now)),last=shift(today,request?3650:90),lower=min||today
 const [weeks,repeat]=useState(1)
 const [choice,pick]=useState(''),[hour,select]=useState(17)
 const open=slots.map(s=>local(Date.parse(s.starts_at)).toISOString()).sort()
 const day=choice||open[0]?.slice(0,10)||lower
 const first=day.slice(0,7)+'-01'
 const start=shift(first,-new Date(first).getUTCDay())
 const next=iso(new Date(Date.UTC(+day.slice(0,4),+day.slice(5,7),1)))
 const prev=shift(first,-1)
 const format=(d:string,opts:Intl.DateTimeFormatOptions)=>new Date(d).toLocaleDateString(ar?'ar-EG':'en-GB',{...opts,timeZone:'UTC'})
 const same=open.filter(s=>s.startsWith(day))
 const available=Array.from({length:24},(_,i)=>i).filter(i=>{
 const n=Date.parse(day)+(i-offset)*3600000
 return n>now&&(request||n<=now+90*86400000)&&!same.some(s=>+s.slice(11,13)===i)})
 const h=available.includes(hour)?hour:available[0]
 const go=(d:string)=>pick(d<lower?lower:d)
 return <div className="planner">
 <div className="pl-top"><strong><CalendarDays/>{title||t('Teaching calendar','تقويم التدريس')}</strong>
 <label><Globe2 size={16}/><select aria-label={t('Time zone','المنطقة الزمنية')} value={zone} onChange={e=>{z(e.target.value);pick('')}}><option value="Riyadh">{t('Riyadh','الرياض')} · GMT+3</option><option value="Dubai">{t('Dubai','دبي')} · GMT+4</option></select></label></div>
 <div className="pl-body"><div className="pl-month">
 <div className="pl-row"><strong>{format(first,{month:'long',year:'numeric'})}</strong>
 <button type="button" disabled={today<lower} onClick={()=>pick(today)}>{t('Today','اليوم')}</button>
 <button type="button" disabled={prev<lower} aria-label={t('Previous month','الشهر السابق')} onClick={()=>go(prev.slice(0,7)+'01')}><ChevronLeft size={17}/></button>
 <button type="button" disabled={next>last} aria-label={t('Next month','الشهر التالي')} onClick={()=>go(next)}><ChevronRight size={17}/></button></div>
 <div className="pl-grid">{Array.from({length:7},(_,i)=><small key={i}>{format(shift(start,i),{weekday:'short'})}</small>)}
 {Array.from({length:Date.parse(next)-Date.parse(start)>35*86400000?42:35},(_,i)=>{
 const d=shift(start,i),count=open.filter(s=>s.startsWith(d)).length
 return <button type="button" key={d} disabled={d<lower||d>last||d<first||d>=next} aria-label={format(d,{dateStyle:'full'})+(request?'':' · '+count+' '+(scheduled?t('scheduled','مجدول'):t('open','متاح')))} aria-pressed={day===d} aria-current={d===today?'date':undefined} onClick={()=>pick(d)}>{+d.slice(8)}{count>0&&<i/>}</button>})}</div>
 {!request&&<div className="pl-key"><i/>{scheduled?t('Scheduled','مجدول'):t('Available','متاح')} · {open.filter(s=>s.startsWith(day.slice(0,7))).length} {scheduled?t('lessons this month','حصص هذا الشهر'):t('open slots this month','مواعيد هذا الشهر')}</div>}
 </div><div className="pl-agenda">
 <small>{format(day,{weekday:'long'})}</small><strong>{format(day,{day:'numeric',month:'long'})}</strong>
 {!exam&&<div className="pl-key"><Clock3 size={15}/>{t('60-minute lessons','حصص ٦٠ دقيقة')}</div>}
 {detail?detail(day,same.map(s=>new Date(Date.parse(s)-offset*3600000).toISOString()),available):<>
 <select aria-label={t('Repeat weekly','تكرار أسبوعي')} value={weeks} onChange={e=>repeat(+e.target.value)}>{Array.from({length:8},(_,i)=><option key={i} value={i+1}>{i?(i+1)+t(' weeks',' أسابيع'):t('One time','مرة واحدة')}</option>)}</select>
 <div className="pl-add"><select aria-label={t('Start time','وقت البدء')} disabled={!available.length} value={h??''} onChange={e=>select(+e.target.value)}>{available.map(i=><option key={i} value={i}>{pad(i)}:00</option>)}</select>
 <button type="button" disabled={busy||!available.length} onClick={()=>{pick(day);void action?.({action:'add',weeks,slot:new Date(Date.parse(day)+(h-offset)*3600000)})}}><Plus size={17}/>{t('Add slot','أضف موعداً')}</button></div>
 <b>{t('Open times','المواعيد المتاحة')} · {same.length}</b>
 {!same.length&&<p>{t('No open times on this day.','لا مواعيد متاحة اليوم.')}</p>}
 {same.map(s=><div key={s} className="pl-time"><span dir="ltr">{s.slice(11,16)} – {pad((+s.slice(11,13)+1)%24)}:00</span><button type="button" aria-label={t('Remove time','حذف الموعد')+' '+s.slice(11,16)} disabled={busy} onClick={()=>{pick(day);void action?.({action:'remove',slot:new Date(Date.parse(s)-offset*3600000)})}}><X size={16}/></button></div>)}
 </>}<div role="status">{message}</div></div></div></div>
}
export function RequestDates({zone,z,ar}:{zone:string,z:(s:string)=>void,ar:boolean}){
 const [slot,set]=useState(''),[exam,save]=useState(''),[second,mode]=useState(false)
 const t=(a:string,b:string)=>ar?b:a
 const minimum=second&&slot?shift(slot.slice(0,10),1):undefined
 return <>
 <input type="hidden" name="slot" value={slot}/><input type="hidden" name="exam" value={exam}/>
 <div className="pl-tabs">
 <button type="button" aria-pressed={!second} onClick={()=>mode(false)}>{t('Assessment','التقييم')} · {slot.replace('T',' ')||t('Choose time','اختر الوقت')}</button>
 <button type="button" aria-pressed={second} disabled={!slot} onClick={()=>mode(true)}>{t('Exam date','تاريخ الاختبار')} · {exam||t('Optional','اختياري')}</button>
 {exam&&<button type="button" onClick={()=>{save('');mode(false)}}>{t('Clear exam','مسح الاختبار')}</button>}
 </div>
 <Planner key={String(second)+zone} request exam={second} min={minimum} slots={[]} ar={ar} zone={zone} z={z} title={second?t('Exam date','تاريخ الاختبار'):t('Free assessment','التقييم المجاني')} detail={(day,_,hours)=>second?
 <div className="pl-options"><button type="button" aria-pressed={exam===day} onClick={()=>save(day)}>{t('Set exam date','تحديد تاريخ الاختبار')}</button></div>:
 <div className="pl-options">{!hours.length&&<p>{t('Choose a later day','اختر يوماً لاحقاً')}</p>}{hours.map(h=>{
 const time=pad(h)+':00',v=day+'T'+time
 return <button type="button" key={v} aria-pressed={slot===v} onClick={()=>{set(v);if(exam&&exam<=day)save('')}}>{time}</button>})}</div>}/>
 </>
}

import {useState} from 'react'
import {ChevronLeft,ChevronRight,Clock3,ArrowRight} from 'lucide-react'
import './planner.css'

const DAY=86400000
const iso=(d:Date)=>d.toISOString().slice(0,10)
const shift=(day:string,n:number)=>iso(new Date(Date.parse(day)+n*DAY))
const monthOf=(day:string)=>day.slice(0,7)+'-01'
const addMonth=(first:string,n:number)=>iso(new Date(Date.UTC(+first.slice(0,4),+first.slice(5,7)-1+n,1)))
const pad=(n:number)=>String(n).padStart(2,'0')
export const zoneOffset=(zone:string)=>zone==='Dubai'?4:3
const localHour=(time:string,zone:string)=>new Date(Date.parse(time)+zoneOffset(zone)*3600000).getUTCHours()
export const slotRange=(time:string,zone:string)=>{const h=localHour(time,zone);return pad(h)+':00 – '+pad((h+1)%24)+':00'}

// open: can be booked. booked: someone has it. closed: the tutor has not opened it (tutor view only).
export type TimeItem={time:string,state:'open'|'booked'|'closed'}
export function Times({items,zone,ar,value,busy,onPick,toggle}:{items:TimeItem[],zone:string,ar:boolean,value?:string,busy?:boolean,onPick:(time:string,state:TimeItem['state'])=>void,toggle?:boolean}){
 const t=(a:string,b:string)=>ar?b:a
 const groups:[string,number,number][]=[[t('Night','ليلاً'),0,6],[t('Morning','صباحاً'),6,12],[t('Afternoon','ظهراً'),12,17],[t('Evening','مساءً'),17,24]]
 const word={open:t('open','متاح'),booked:t('booked','محجوز'),closed:t('closed','مغلق')}
 return <div className="pl-times" data-toggle={toggle||undefined}>{groups.map(([name,from,to])=>{
  const rows=items.filter(i=>{const h=localHour(i.time,zone);return h>=from&&h<to})
  return rows.length>0&&<section key={name}><h4>{name}</h4><div>{rows.map(({time,state})=>{
   const label=pad(localHour(time,zone))+':00'
   return <button type="button" key={time} data-state={state} disabled={busy||state==='booked'} aria-label={label+' '+word[state]} aria-pressed={toggle?state==='open':value===time} onClick={()=>onPick(time,state)}>
    <span>{label}</span>{state==='booked'&&<small>{t('Booked','محجوز')}</small>}</button>})}</div></section>})}</div>
}

type Slots={starts_at:string}[]
type View='month'|'week'|'day'
// The one calendar of the site. What a click does depends on the props:
// onPick: a parent picks an open time. action: a tutor opens and closes times.
// request: any future time can be asked for. Otherwise a click selects a day and `detail` shows it below.
type Props={scheduled?:boolean,title?:string,request?:boolean,exam?:boolean,min?:string,taken?:Slots,value?:string,onPick?:(time:string)=>void,foot?:React.ReactNode,detail?:(day:string,times:string[],hours:number[])=>React.ReactNode,slots:Slots,zone:string,z:(s:string)=>void,ar:boolean,message?:string,busy?:boolean,action?:(p:object)=>Promise<void>}
export function Planner({slots,taken=[],value,onPick,foot,zone,z,ar,message,busy,action,scheduled,title,detail,request,exam,min}:Props){
 const t=(a:string,b:string)=>ar?b:a
 const offset=zoneOffset(zone)
 const local=(n:number)=>new Date(n+offset*3600000).toISOString()
 const utc=(s:string)=>new Date(Date.parse(s)-offset*3600000).toISOString()
 const now=Date.now(),today=local(now).slice(0,10),last=shift(today,request?3650:90),lower=min||today
 const [weeks,repeat]=useState(1),[choice,pick]=useState(''),[view,look]=useState<View>('month')
 // Keys are local times (2027-01-04T17:00:00.000Z means 17:00 in the chosen zone).
 const localise=(rows:Slots)=>rows.map(s=>local(Date.parse(s.starts_at))).sort()
 const open=localise(slots),full=localise(taken),openSet=new Set(open),fullSet=new Set(full)
 const chosen=value?local(Date.parse(value)):''
 const day=choice||chosen.slice(0,10)||open[0]?.slice(0,10)||lower
 const clamp=(d:string)=>d<lower?lower:d>last?last:d
 const format=(d:string,opts:Intl.DateTimeFormatOptions)=>new Date(d).toLocaleDateString(ar?'ar-EG':'en-GB',{...opts,timeZone:'UTC'})
 const within=(rows:string[],from:string,to:string)=>rows.filter(s=>s>=from&&s<to)
 const usable=(key:string)=>{const n=Date.parse(utc(key));return n>now&&(request||n<=now+90*DAY)}
 const stateOf=(key:string):TimeItem['state']=>fullSet.has(key)?'booked':openSet.has(key)?'open':'closed'
 const at=(d:string,h:number)=>d+'T'+pad(h)+':00:00.000Z'

 const first=monthOf(day),weekStart=shift(day,-new Date(day).getUTCDay())
 const [from,to]=view==='month'?[first,addMonth(first,1)]:view==='week'?[weekStart,shift(weekStart,7)]:[day,shift(day,1)]
 const grid=shift(first,-new Date(first).getUTCDay())
 const cells=Array.from({length:Math.ceil((Date.parse(addMonth(first,1))-Date.parse(grid))/(7*DAY))*7},(_,i)=>shift(grid,i))
  // A parent choosing a time does not need the weeks that are already over.
  .filter((_,i,all)=>!onPick||all[i-i%7+6]>=lower)
 const count=within(open,from,to).length
 const later=onPick&&!count?open.find(s=>s>=to):undefined
 function step(n:number){
  if(view==='day')return pick(clamp(shift(day,n)))
  const target=view==='week'?shift(weekStart,7*n):addMonth(first,n),end=view==='week'?shift(target,7):addMonth(target,1)
  pick(within(open,target,end)[0]?.slice(0,10)||clamp(target))
 }
 const heading=view==='month'?format(first,{month:'long',year:'numeric'}):view==='day'?format(day,{weekday:'long',day:'numeric',month:'long'}):format(weekStart,{day:'numeric',month:'short'})+' – '+format(shift(weekStart,6),{day:'numeric',month:'short',year:'numeric'})
 // The booking window is 90 days, so a weekly repeat stops at the last week inside it.
 const fitting=(time:string)=>Math.min(weeks,1+Math.floor((now+90*DAY-Date.parse(time))/(7*DAY)))
 function press(key:string){
  const time=utc(key)
  if(onPick)onPick(time)
  else if(action){pick(day);void action(openSet.has(key)?{action:'remove',slot:time}:{action:'add',weeks:fitting(time),slot:time})}
  else pick(key.slice(0,10))
 }
 const openDay=(d:string)=>{pick(d);if(!detail)look('day')}
 const word={open:scheduled?t('lesson','حصة'):t('open','متاح'),booked:t('booked','محجوز'),closed:t('closed','مغلق')}
 const spoken=(key:string)=>format(key,{weekday:'long',day:'numeric',month:'long'})+' '+key.slice(11,16)+' '+word[stateOf(key)]
 const chip=(key:string,block=false)=>{const state=stateOf(key)
  // In the month view a tutor's click opens the day, so a time is never closed by accident.
  return <button type="button" key={key} className={block?'pl-block':'pl-chip'} data-state={state} aria-label={spoken(key)} aria-pressed={onPick?chosen===key:undefined} disabled={busy||state==='booked'} onClick={()=>action&&!block?openDay(key.slice(0,10)):press(key)}>{key.slice(11,16)}{state==='booked'&&<small>{t('Booked','محجوز')}</small>}{block&&state==='open'&&<small>{word.open}</small>}</button>}
 const events=[...open,...full].sort()
 const dayHours=Array.from({length:24},(_,h)=>h).filter(h=>usable(at(day,h)))
 const busyHours=within(events,from,to).map(s=>+s.slice(11,13))
 const top=Math.min(action?6:23,...busyHours),bottom=Math.max(action?23:0,...busyHours)
 const rows=!action&&!busyHours.length?[]:Array.from({length:bottom-top+1},(_,i)=>top+i)
 const dayItems:TimeItem[]=(action?dayHours.map(h=>at(day,h)):within(events,day,shift(day,1))).map(key=>({time:utc(key),state:stateOf(key)}))
 return <div className={'planner'+(request?' pl-small':'')}>
 <div className="pl-top"><strong aria-live="polite">{heading}</strong>
  <div className="pl-nav"><button type="button" disabled={from<=lower} aria-label={t('Previous','السابق')} onClick={()=>step(-1)}><ChevronLeft size={18}/></button>
  <button type="button" disabled={today<lower} onClick={()=>pick(today)}>{t('Today','اليوم')}</button>
  <button type="button" disabled={to>last} aria-label={t('Next','التالي')} onClick={()=>step(1)}><ChevronRight size={18}/></button></div>
  {!request&&<div className="pl-views" role="group" aria-label={t('View','العرض')}>{([['day',t('Day','يوم')],['week',t('Week','أسبوع')],['month',t('Month','شهر')]] as [View,string][]).map(([id,label])=><button type="button" key={id} aria-pressed={view===id} onClick={()=>{pick(day);look(id)}}>{label}</button>)}</div>}
 </div>
 <div className="pl-info">
  <label><Clock3 size={15}/>{t('All times are','جميع الأوقات')}<select aria-label={t('Time zone','المنطقة الزمنية')} value={zone} onChange={e=>{z(e.target.value);pick('')}}><option value="Riyadh">{t('Riyadh time','بتوقيت الرياض')}</option><option value="Dubai">{t('Dubai time','بتوقيت دبي')}</option></select></label>
  {title&&<span className="pl-name">{title}</span>}
 </div>
 {action&&<div className="pl-help"><p>{view==='month'?t('Choose a day to open or close its times.','اختر يوماً لفتح مواعيده أو إغلاقها.'):t('Tap a time to open it for booking. Tap again to close it.','اضغط على الوقت لفتحه للحجز، واضغط مرة أخرى لإغلاقه.')}</p>
  {view!=='month'&&<label>{t('Repeat when I open a time','التكرار عند فتح موعد')}<select value={weeks} onChange={e=>repeat(+e.target.value)}>{Array.from({length:8},(_,i)=><option key={i} value={i+1}>{i?t('Weekly, '+(i+1)+' weeks','أسبوعياً، '+(i+1)+' أسابيع'):t('This date only','هذا التاريخ فقط')}</option>)}</select></label>}</div>}
 {view==='month'&&<div className="pl-month"><div className="pl-days" aria-hidden="true">{cells.slice(0,7).map(d=><span key={d}><b>{format(d,{weekday:'long'})}</b><i>{format(d,{weekday:'short'})}</i></span>)}</div>
 <div className="pl-grid">{cells.map(d=>{
  const outside=monthOf(d)!==first,off=outside||d<lower||d>last,own=off?[]:within(events,d,shift(d,1)),free=own.filter(k=>openSet.has(k)).length
  // Open times come first, so a day never looks full while something is free.
  const sorted=[...own.filter(k=>openSet.has(k)),...own.filter(k=>!openSet.has(k))],shown=sorted.length>3?sorted.slice(0,2):sorted
  const selectable=!off&&(!onPick||own.length>0)
  return <div key={d} className="pl-cell" data-off={off||undefined} data-day={(detail&&day===d)||undefined} data-today={d===today||undefined}>
  <button type="button" className="pl-date" disabled={!selectable} aria-current={d===today?'date':undefined} aria-pressed={detail?day===d:undefined} aria-label={format(d,{dateStyle:'full'})+(request||off?'':' · '+free+' '+word.open)} onClick={()=>openDay(d)}><b>{+d.slice(8)}</b>
  {own.length>0&&<em data-state={free?'open':'booked'}>{free||t('Full','مكتمل')}</em>}</button>
  {own.length>0&&<div className="pl-chips">{shown.map(k=>chip(k))}{sorted.length>shown.length&&<button type="button" className="pl-more" onClick={()=>openDay(d)}>+{sorted.length-shown.length} {t('more','أخرى')}</button>}</div>}
  </div>})}</div></div>}
 {view==='week'&&rows.length>0&&<div className="pl-scroll" tabIndex={0} role="region" aria-label={heading}><div className="pl-week">
  <span className="pl-corner"/>{Array.from({length:7},(_,i)=>shift(weekStart,i)).map(d=><button type="button" className="pl-weekday" key={d} data-today={d===today||undefined} disabled={d<lower||d>last} onClick={()=>openDay(d)}>{format(d,{weekday:'short'})}<b>{+d.slice(8)}</b></button>)}
  {rows.flatMap(h=>[<span className="pl-hour" key={h}>{pad(h)}:00</span>,...Array.from({length:7},(_,i)=>{const key=at(shift(weekStart,i),h),state=stateOf(key)
   return <div className="pl-slot" key={key} data-off={!usable(key)||undefined}>{usable(key)&&(action||state!=='closed')&&chip(key,true)}</div>})])}
 </div></div>}
 {view==='day'&&!detail&&dayItems.length>0&&<div className="pl-day"><Times toggle={!!action} zone={zone} ar={ar} busy={busy} value={value&&new Date(value).toISOString()} items={dayItems} onPick={time=>press(local(Date.parse(time)))}/></div>}
 {!detail&&((view==='week'&&!rows.length)||(view==='day'&&!dayItems.length))&&<p className="pl-empty">{t('No times here.','لا مواعيد هنا.')}</p>}
 {!later&&onPick&&view==='month'&&cells.length<=14&&to<=last&&<button type="button" className="pl-next" onClick={()=>step(1)}>{t('More times in','مواعيد أكثر في')} {format(to,{month:'long'})}<ArrowRight size={16}/></button>}
 {later&&<button type="button" className="pl-next" onClick={()=>pick(later.slice(0,10))}>{t('Next open day','أقرب يوم متاح')}: {format(later.slice(0,10),{weekday:'short',day:'numeric',month:'long'})}<ArrowRight size={16}/></button>}
 {detail&&<div className="pl-agenda"><strong>{format(day,{weekday:'long',day:'numeric',month:'long'})}</strong>{!exam&&!scheduled&&<p>{t('60-minute lessons','حصص ٦٠ دقيقة')}</p>}
 {detail(day,within(open,day,shift(day,1)).map(utc),dayHours)}</div>}
 {!request&&<ul className="pl-legend"><li data-state="open">{scheduled?t('Upcoming lesson','حصة قادمة'):t('Open','متاح')} · {count}</li>{!scheduled&&(onPick||action)&&<li data-state="booked">{t('Booked','محجوز')}</li>}{onPick&&<li data-state="mine">{t('Your choice','اختيارك')}</li>}</ul>}
 {foot&&<div className="pl-foot">{foot}</div>}
 <div role="status">{message}</div></div>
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
 !hours.length?<p>{t('Choose a later day','اختر يوماً لاحقاً')}</p>:
 <Times zone={zone} ar={ar} value={slot&&new Date(Date.parse(slot+':00Z')-zoneOffset(zone)*3600000).toISOString()} items={hours.map(h=>({time:new Date(Date.parse(day)+(h-zoneOffset(zone))*3600000).toISOString(),state:'open'}))}
 onPick={time=>{set(new Date(Date.parse(time)+zoneOffset(zone)*3600000).toISOString().slice(0,16));if(exam&&exam<=day)save('')}}/>}/>
 </>
}

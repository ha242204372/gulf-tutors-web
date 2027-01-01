import {useEffect,useState} from 'react'
import {Download,ChartColumn} from 'lucide-react'
import {brand} from '../config/brand'
import {Earnings} from './Earnings'
import './business.css'
type Month={month:string,gross:string,refunded:string,projected:string,orders:number,families:number,students:number}
type Fee={id:string,full_name:string,tier:string|null,own:string|null,rate:string}
type Stats={tiers:{code:string,rate:string}[],tutors:Fee[],rate:{id:string,rate:string},audience:{families:number,students:number,booked:number,buyers:number},months:Month[],balances:{state:string,lessons:number,amount:string,spread:string}[]}
async function request(path:string,body?:object){
 const r=await fetch('/api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
 if(!r.ok)throw Error()
 return r.json()
}
function csv(name:string,rows:(number|string)[][]){
 const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
export function Business({ar,currency,initial}:{ar:boolean,currency:string,initial:string}){
 const t=(en:string,a:string)=>ar?a:en
 const [mode,choose]=useState(initial),[data,set]=useState<Stats>(),[metric,select]=useState<'gross'|'students'|'families'>('gross'),[version,reload]=useState(0),[message,note]=useState(''),[busy,wait]=useState(false)
 const key=currency+mode
 const [loaded,show]=useState('')
 useEffect(()=>{
  let active=true
  request('business?currency='+currency+'&mode='+mode).then(v=>{if(active){set(v);show(key)}}).catch(()=>{if(active)note(t('Could not load insights','تعذر التحميل'))})
  return()=>{active=false}
 },[key,version])
 if(!data||loaded!==key)return <p>{message||'…'}</p>
 const {months,audience:a,rate,balances}=data
 const money=(n:number|string)=>currency+' '+(Number(n)/100).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2})
 const total=(k:'gross'|'refunded'|'projected'|'orders')=>months.reduce((s,m)=>s+Number(m[k]),0)
 const max=Math.max(1,...months.map(m=>Number(m[metric])))
 const summary=[[t('Gross collections','إجمالي التحصيل'),money(total('gross'))],[t('Refunds','الاستردادات'),money(total('refunded'))],[t('Projected fees','العمولة المتوقعة'),money(total('projected'))],[t('Paid orders','الطلبات المدفوعة'),total('orders')],[t('New order fee','عمولة الطلبات الجديدة'),rate.rate+'%']]
 return <div className="biz">
 <section><div className="biz-line"><h2><ChartColumn/>{t('Six months · UTC','ستة أشهر · UTC')}</h2>
 <select aria-label={t('Payment environment','بيئة الدفع')} value={mode} onChange={e=>choose(e.target.value)}><option value="test">{t('Test orders','طلبات تجريبية')}</option><option value="live">{t('Live orders','طلبات فعلية')}</option></select>
 <button onClick={()=>csv(brand.name.en+'-'+key,[['Month UTC','Mode','Currency','Gross collections','Refunds','Projected fees','Paid orders','New families','New students'],...months.map(m=>[m.month,mode,currency,(+m.gross/100).toFixed(2),(+m.refunded/100).toFixed(2),(+m.projected/100).toFixed(2),m.orders,m.families,m.students])])}><Download size={16}/> CSV</button></div>
 <div className="biz-grid">{summary.map(([label,value])=><div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
 <p>{t('Package payments only. Collections are before refunds, taxes and payment costs. Fees use the rate saved on each order, after refunds.','مدفوعات الباقات فقط. التحصيل قبل الاسترداد والضرائب ورسوم الدفع. العمولة حسب نسبة كل طلب بعد الاسترداد.')}</p>
 <div className="biz-line">{(['gross','families','students'] as const).map((k,i)=><button key={k} aria-pressed={metric===k} onClick={()=>select(k)}>{[t('Collections','التحصيل'),t('New families','الأسر الجديدة'),t('New students','الطلاب الجدد')][i]}</button>)}</div>
 {months.map(m=><div className="biz-bar" key={m.month}><small>{m.month}</small><div><i style={{width:100*Number(m[metric])/max+'%'}}/></div><b>{metric==='gross'?money(m.gross):m[metric]}</b></div>)}
 </section>
 <section><h2>{t('Acquisition · all time','الاكتساب · كل الفترات')}</h2>
 <div className="biz-grid">{[[t('Parent accounts','حسابات الأسر'),a.families],[t('Student profiles','ملفات الطلاب'),a.students],[t('Families with bookings','أسر لديها حجوزات'),a.booked],[t('Paying families','أسر دفعت')+' · '+currency+' '+mode,a.buyers]].map(([k,v])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>
 <p>{t('Account and booking counts include all users. Payment filters apply only to purchases.','تشمل الحسابات والحجوزات جميع المستخدمين. فلاتر الدفع للمشتريات فقط.')}</p></section>
 <section><h2>{t('Commission policy','سياسة العمولة')}</h2><p>{t('Applies to all new orders across currencies and payment modes. Existing orders keep their rate.','تسري على كل الطلبات الجديدة بجميع العملات والبيئات. تبقى الطلبات السابقة بنفس نسبتها.')}</p>
 <form key={rate.id} onSubmit={async e=>{
  e.preventDefault();const f=new FormData(e.currentTarget);wait(true)
  try{await request('commission',{rate:Number(f.get('rate')),version:rate.id});reload(n=>n+1);note(t('Commission updated','تم تعديل العمولة'))}
  catch{note(t('Refresh to check the latest rate.','حدّث الصفحة للتحقق من النسبة.'))}finally{wait(false)}
 }}><label>{t('Platform fee (%)','عمولة المنصة (%)')} <input type="number" step=".01" min="0" max="99" defaultValue={rate.rate} required name="rate"/></label>
 <label><input required type="checkbox"/> {t('Confirm rate for future orders','تأكيد النسبة للطلبات الجديدة')}</label><button disabled={busy}>{t('Save rate','حفظ النسبة')}</button></form><p role="status">{message}</p>
 <TutorFees key={JSON.stringify([data.tiers,data.tutors,rate.rate])} {...{t,rate:rate.rate,tiers:data.tiers,tutors:data.tutors}} saved={ok=>{note(ok?t('Commission updated','تم تعديل العمولة'):t('Could not save. Check the rate.','تعذر الحفظ. تحقق من النسبة.'));reload(n=>n+1)}}/></section>
 <section><div className="biz-line"><h2>{t('Tutor earnings · all time','الأرباح · كل الفترات')} · {currency} {mode}</h2><button onClick={()=>csv('Earnings-'+key,[['State','Environment','Currency','Lessons','Earnings'],...balances.map(b=>[b.state,mode,currency,b.lessons,(+b.amount/100).toFixed(2)])])}>CSV</button></div>
 {balances.map(b=><div className="biz-line" key={b.state}><span>{b.state} · {b.lessons} {t('lessons','حصص')}</span><b>{money(b.amount)}</b></div>)}
 {!balances.length&&<p>{t('No matching earnings.','لا توجد أرباح مطابقة.')}</p>}
 <a href="#dashboard/finance">{t('Manage withdrawals & refunds','إدارة السحوبات والاستردادات')} ↗</a></section></div>
}
/** Lower rates for chosen tutors. A tutor's own rate wins over the tier, and the tier over the standard rate. */
function TutorFees({t,rate,tiers,tutors,saved}:{t:(en:string,a:string)=>string,rate:string,tiers:Stats['tiers'],tutors:Fee[],saved:(ok:boolean)=>void}){
 const names:Record<string,string>={proven:t('Proven','متمرّس'),top:t('Top','متميز')},[busy,wait]=useState(false)
 const save=async(body:object)=>{wait(true);const ok=await request('commission',body).then(()=>true,()=>false);wait(false);saved(ok)}
 return <><h2 style={{marginTop:28}}>{t('Lower rates for good tutors','نسب أقل للمعلمين الجيدين')}</h2>
 <p>{t('Put a tutor in a tier, or give one tutor their own rate. A new rate applies to package lessons booked from now on, and to plans paid from now on.','ضع المعلم في فئة أو حدد له نسبة خاصة. تسري النسبة الجديدة على حصص الباقات المحجوزة من الآن وعلى الخطط المدفوعة من الآن.')}</p>
 {tiers.map(v=><form key={v.code} onSubmit={e=>{e.preventDefault();void save({tier:v.code,rate:Number(new FormData(e.currentTarget).get('rate'))})}}>
  <label>{names[v.code]} (%) <input name="rate" type="number" step=".01" min="0" max="99" required defaultValue={Number(v.rate)}/></label><button disabled={busy}>{t('Save','حفظ')}</button></form>)}
 {tutors.map(v=><form key={v.id} onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget),own=f.get('own');void save({tutor:v.id,tier:f.get('tier')||null,rate:own===''?null:Number(own)})}}>
  <b style={{minWidth:170}}>{v.full_name}<small>{t('Pays now','يدفع الآن')} {Number(v.rate)}%</small></b>
  <label>{t('Tier','الفئة')} <select name="tier" defaultValue={v.tier||''}><option value="">{t('Standard','أساسي')} ({Number(rate)}%)</option>{tiers.map(k=><option key={k.code} value={k.code}>{names[k.code]} ({Number(k.rate)}%)</option>)}</select></label>
  <label>{t('Own rate (%)','نسبة خاصة (%)')} <input name="own" type="number" step=".01" min="0" max="99" defaultValue={v.own===null?'':Number(v.own)} placeholder="—"/></label>
  <button disabled={busy}>{t('Save','حفظ')}</button></form>)}</>
}
type Order={id:string,currency:string,amount_minor:number,environment:string}
type Ticket=Order&{body:string,reply:string,refund_status?:string,state:string,order_id?:string,created_at:string}
export function Support({admin,ar,parent}:{admin:boolean,ar:boolean,parent:boolean}){
 const t=(en:string,a:string)=>ar?a:en
 const [data,set]=useState<{tickets:Ticket[],eligible:Order[]}>(),[busy,wait]=useState(false),[message,note]=useState('')
 const ticketStates:Record<string,string>={open:t('Open','مفتوحة'),resolved:t('Answered','تم الرد'),approved:t('Approved','معتمد'),declined:t('Declined','مرفوض')}
 const refundStates:Record<string,string>={queued:t('Refund approved','تم اعتماد الاسترداد'),processing:t('Refund being sent','الاسترداد قيد الإرسال'),succeeded:t('Refunded','تم الاسترداد'),failed:t('Refund being checked','الاسترداد قيد المراجعة')}
 const price=(o:Order)=>o.environment+' · '+o.currency+' '+(o.amount_minor/100).toFixed(2)
 async function load(form?:HTMLFormElement,id?:string){
  wait(true);note('')
  try{
   if(form){await request('support',{...Object.fromEntries(new FormData(form)),id});form.reset();note(t('Ticket saved','تم حفظ التذكرة'));window.dispatchEvent(new Event('session-change'))}
   set(await request('support'))
  }catch{note(t('Unable to update. Refresh and check eligibility.','تعذر التحديث. حدّث الصفحة وتحقق من الأهلية.'))}finally{wait(false)}
 }
 useEffect(()=>{void load()},[])
 return <div className="biz"><section><div className="biz-line"><h2>{t('Support & refund requests','الدعم والاسترداد')}</h2><button disabled={busy} onClick={()=>load()}>{t('Refresh','تحديث')}</button></div>
 <p>{t('A refund covers lessons you have not booked. Cancel upcoming lessons first if you want them refunded too. For a problem with one lesson, open Payments.','يشمل الاسترداد الحصص غير المحجوزة. ألغِ الحصص القادمة أولاً إن أردت استردادها. لمشكلة في حصة واحدة افتح المدفوعات.')}</p>
 {!admin&&<form onSubmit={e=>{e.preventDefault();void load(e.currentTarget)}}>
 {parent&&<select aria-label={t('Request type','نوع الطلب')} name="order"><option value="">{t('General support','دعم عام')}</option>{data?.eligible.map(o=><option key={o.id} value={o.id}>{t('Refund unused lessons','استرداد الحصص غير المستخدمة')} · {price(o)} · {o.id.slice(0,8)}</option>)}</select>}
 <label>{t('Describe the issue. Omit passwords and payment details.','اشرح المشكلة دون بيانات الدفع أو كلمات المرور.')}<textarea required minLength={5} maxLength={800} name="body"/></label>
 <button disabled={busy}>{t('Submit ticket','إرسال التذكرة')}</button></form>}
 <p role="status">{message}</p></section>
 {data?.tickets.map(v=><section key={v.id}><div className="biz-line"><b>#{v.id.slice(0,8)} · {v.order_id?price(v)+' · '+v.order_id.slice(0,8):t('Support','الدعم')}</b><span>{v.refund_status?refundStates[v.refund_status]:ticketStates[v.state]||v.state}</span></div>
 <small>{new Date(v.created_at).toLocaleString(ar?'ar':'en-GB')}</small><p dir="auto">{v.body}</p>{v.reply&&<blockquote dir="auto">{v.reply}</blockquote>}
 {admin&&v.state==='open'&&<form onSubmit={e=>{e.preventDefault();void load(e.currentTarget,v.id)}}>
 {v.order_id?<select required name="state" defaultValue=""><option disabled value="">{t('Select decision','اختر القرار')}</option><option value="approved">{t('Approve and send the refund','اعتماد وإرسال الاسترداد')}</option><option value="declined">{t('Decline and release credits','رفض وإتاحة الرصيد')}</option></select>:<input type="hidden" name="state" value="resolved"/>}
 <label>{t('Reply','الرد')}<textarea required minLength={5} maxLength={800} name="body"/></label><button disabled={busy}>{t('Send reply & close','إرسال وإغلاق')}</button></form>}</section>)}
 {data&&!data.tickets.length&&<section>{t('No tickets yet.','لا توجد تذاكر.')}</section>}
 {admin&&<Earnings role="admin" ar={ar}/>}</div>
}

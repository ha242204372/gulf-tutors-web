import {useState} from 'react'
import {createPortal} from 'react-dom'
import {CalendarDays,GraduationCap,LockKeyhole} from 'lucide-react'
import {Modal} from './Modal'
import {whatsappUrl} from '../lib/whatsapp'
import {formatMoney} from '../lib/format'
import './enrol.css'
export type Learner={id:string,nickname:string}
export type Batch={private_group:boolean,share:string|null,id:string,title:string,overview:string,title_ar?:string|null,overview_ar?:string|null,full_name_ar?:string|null,starts_at:string,ends_at:string|null,lessons:number,price_sar:number,capacity:number,remaining:string,full_name:string,closed:boolean,enrolled:number,mine:string[],waiting:string[],holds:Record<string,string>|null}
// Private study groups use these fixed names.
export const groupNames:Record<string,string>={'IGCSE Maths':'رياضيات IGCSE','Qudurat':'القدرات','STEP English':'الإنجليزية لاختبار STEP','IB Physics':'فيزياء IB','Arabic':'اللغة العربية'}
/** The words of a course in the page's language. Without Arabic text the English text is shown. */
export const courseText=(b:Batch,ar:boolean)=>({title:ar&&(b.title_ar||b.private_group&&groupNames[b.title])||b.title,overview:ar&&b.overview_ar||b.overview,tutor:ar&&b.full_name_ar||b.full_name})
// Remembers the course while the parent signs in or pays on Moyasar's page.
const kept=(key:string)=>({
 read():{id:string,learner:string}|undefined{
  try{const v=JSON.parse(sessionStorage.getItem(key)||'null');return v&&Date.now()-v.at<7200000?v:undefined}catch{return undefined}
 },
 save(id:string,learner=''){try{sessionStorage.setItem(key,JSON.stringify({id,learner,at:Date.now()}))}catch{/* Storage is blocked: the parent only has to press Enrol again. */}},
 clear(){try{sessionStorage.removeItem(key)}catch{/* nothing was stored */}}
})
export const wanted=kept('vz-enrol'),paying=kept('vz-enrol-paying')
type Props={batch:Batch,role?:string,learners:Learner[],chosen?:string,mode?:string,invite:string,ar:boolean,date:(iso:string)=>string,close:()=>void,reload:()=>Promise<void>,added:(l:Learner)=>void,done:(learner:string)=>void}
class Failed extends Error{status;detail;constructor(status:number,detail=''){super();this.status=status;this.detail=detail}}
async function post(path:string,body:object){
 const r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).catch(()=>{throw new Failed(0)})
 const v=await r.json().catch(()=>null)
 if(!r.ok||!v)throw new Failed(r.status,v?.detail)
 return v
}
export function Enrol({batch:b,role,learners,chosen,mode,invite,ar,date,close,reload,added,done}:Props){
 const t=(en:string,a:string)=>ar?a:en
 const open=learners.filter(l=>!b.mine.includes(l.id))
 const [student,pick]=useState(chosen||open[0]?.id||'new'),[name,type]=useState(''),[busy,lock]=useState(false),[error,fail]=useState('')
 const full=Number(b.remaining)<=0&&!b.holds?.[student],price=formatMoney(b.price_sar,'SAR',ar?'ar':'en'),text=courseText(b,ar)
 const offline=!!b.price_sar&&!full&&mode==='off'
 async function submit(e:React.FormEvent){
  e.preventDefault();lock(true);fail('')
  let step='student',learner=student
  try{
   if(learner==='new'){
    learner=(await post('family',{action:'create',nickname:name})).id
    added({id:learner,nickname:name.trim()});pick(learner)
   }
   step='seat'
   const {state}=await post('academy',{action:'join',id:b.id,learner,invite})
   if(state==='held'){
    step='payment'
    const v=await post('course-payment',{action:'checkout',id:b.id,learner})
    if(v.url){paying.save(b.id,learner);location.assign(v.url);return}
   }
   await reload();done(learner)
  }catch(x){
   const {status,detail}=x instanceof Failed?x:new Failed(0)
   fail(step==='student'?status===409?t('You already have a student with this name. Choose it above.','لديك طالب بهذا الاسم. اختره من الأعلى.'):status===400?t('Use letters only for the name, 32 at most.','استخدم الحروف فقط في الاسم، ٣٢ حرفاً كحد أقصى.'):t('Could not add the student. Try again.','تعذرت إضافة الطالب. حاول مجدداً.')
    :step==='seat'?status===409?t('This course is no longer open for enrolment.','لم يعد التسجيل متاحاً في هذه الدورة.'):t('Could not hold a seat. Nothing was charged. Try again.','تعذر حجز المقعد. لم يتم خصم أي مبلغ. حاول مجدداً.')
    :status===409?t('An earlier payment is still being checked. Try again in a few minutes.','ما زلنا نتحقق من عملية دفع سابقة. حاول بعد بضع دقائق.')
    :t('The payment page could not be opened. You were not charged. Try again.','تعذر فتح صفحة الدفع. لم يتم خصم أي مبلغ. حاول مجدداً.')+(detail?' Moyasar: '+detail:''))
   await reload().catch(()=>{})
   lock(false)
  }
 }
 const facts=<dl className="en-facts">
  {!b.private_group&&<div><dt>{t('Tutor','المعلم')}</dt><dd>{text.tutor}</dd></div>}
  <div><dt>{b.private_group?t('Proposed time','الموعد المقترح'):t('First class','أول حصة')}</dt><dd>{date(b.starts_at)}</dd></div>
  {!b.private_group&&<div><dt>{t('Classes','الحصص')}</dt><dd>{b.lessons} × {t('60 minutes, every week','٦٠ دقيقة أسبوعياً')}</dd></div>}
  <div className="en-total"><dt>{t('Total for the full course','الإجمالي للدورة كاملة')}</dt><dd>{b.price_sar?price:t('Free','مجاني')}</dd></div>
 </dl>
 return createPortal(<div dir={ar?'rtl':'ltr'} className="enrol"><Modal open title={(b.private_group?t('Join ','الانضمام إلى '):t('Enrol in ','التسجيل في '))+text.title} onClose={()=>{if(!busy)close()}}>
 {role!=='parent'?<div>
  {facts}
  <p>{t('Parents enrol a student from a parent account.','يسجّل ولي الأمر الطالب من حساب ولي الأمر.')} {role==='admin'?t('To see it as a parent, open Users and sign in as a parent test account.','لتجربة ذلك افتح صفحة المستخدمين وادخل بحساب ولي أمر تجريبي.'):t('Sign out and sign in with a parent account.','سجّل الخروج وادخل بحساب ولي أمر.')}</p>
  {role==='admin'&&<a className="en-main" href="#dashboard/users">{t('Open Users','فتح المستخدمين')}</a>}
 </div>:<form onSubmit={submit}>
  <fieldset disabled={busy}><legend><GraduationCap/>{t('Who is joining?','من سينضم؟')}</legend>
  {open.map(l=><label key={l.id} className="en-pick"><input type="radio" name="student" checked={student===l.id} onChange={()=>pick(l.id)}/>{l.nickname}</label>)}
  {!!open.length&&<label className="en-pick"><input type="radio" name="student" checked={student==='new'} onChange={()=>pick('new')}/>{t('Add another student','إضافة طالب آخر')}</label>}
  {student==='new'&&<label className="en-name">{t('First name or nickname','الاسم الأول أو المستعار')}<input value={name} onChange={e=>type(e.target.value)} required maxLength={32} autoComplete="off"/></label>}
  </fieldset>
  <h3><CalendarDays/>{t('Course details','تفاصيل الدورة')}</h3>
  {facts}
  {error&&<p role="alert" className="en-error">{error}</p>}
  {offline?<><p>{t('Online payment is not switched on yet, so this course cannot be paid here. Message us and we will help you enrol.','الدفع الإلكتروني غير مفعّل حالياً. راسلنا لنساعدك في التسجيل.')}</p>
   <a className="en-main" target="_blank" rel="noreferrer" href={whatsappUrl(t('Hello, I want to enrol in: ','مرحباً، أرغب بالتسجيل في: ')+text.title)}>{t('Enrol on WhatsApp','التسجيل عبر واتساب')}</a></>
  :<><button className="en-main" disabled={busy}>{busy?t('Please wait…','يرجى الانتظار…'):full?t('Join the waitlist','الانضمام لقائمة الانتظار'):b.price_sar?t('Pay ','ادفع ')+price:b.private_group?t('Join group','انضم للمجموعة'):t('Confirm free enrolment','تأكيد التسجيل المجاني')}</button>
   <p className="en-note">{full?t('All seats are taken. You pay nothing now. If a seat opens, you can enrol from this page.','جميع المقاعد محجوزة. لن تدفع شيئاً الآن. إذا توفر مقعد يمكنك التسجيل من هذه الصفحة.'):b.price_sar?<><LockKeyhole/>{mode==='demo'?t('Demo checkout. No money is charged.','دفع تجريبي. لن يتم خصم أي مبلغ.'):t('You pay on Moyasar’s secure page. We hold the seat for 15 minutes.','تدفع عبر صفحة ميسر الآمنة، ونحجز المقعد لمدة ١٥ دقيقة.')+(mode==='test'?t(' Test mode: no real money.',' وضع الاختبار: لا تُخصم أموال حقيقية.'):'')}</>:t('You can cancel before the first class.','يمكنك الإلغاء قبل أول حصة.')}</p></>}
 </form>}
 </Modal></div>,document.body)
}

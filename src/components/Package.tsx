import {useEffect,useState} from 'react'
import {ArrowRight,CalendarCheck,Check,Clock3,LockKeyhole,ReceiptText} from 'lucide-react'
import {useApp} from '../context/AppContext'
import {fetchApiTutors} from '../lib/api'
import {mapApiTutor} from '../lib/mapTutor'
import type {CurriculumId,Tutor} from '../data/tutors'
import type {Data} from './Workspace'
import {Calendar} from './Profile'
import {Receipt} from './Receipt'
import './payments.css'
type Order=Data['orders'][number]
export const lessonsLeft=(o:Order)=>o.status==='paid'&&!o.closed&&!o.held&&o.lesson_count?Math.max(0,o.lesson_count-o.used):0
// Shown wherever a parent may look after paying, until every lesson is booked.
export function LessonsToBook({data}:{data:Data}){
 const {language}=useApp(),ar=language==='ar'
 return <>{data.orders.filter(o=>o.environment===data.mode&&lessonsLeft(o)>0).map(o=><section key={o.id} className="pack-strip"><CalendarCheck/><div><b>{ar?o.name_ar:o.name_en}</b><p>{lessonsLeft(o)} {ar?'حصص جاهزة للحجز من أصل':'of'} {o.lesson_count} {!ar&&'lessons ready to book'}</p></div><a className="primary" href={'#dashboard/package/'+o.id}>{ar?'احجز الحصص':'Book lessons'} <ArrowRight/></a></section>)}</>
}
export function Package({data,id,busy,run}:{data:Data,id:string,busy:boolean,run:(path?:string,body?:unknown)=>Promise<void>}){
 const {language,currency,t:copy}=useApp()
 const ar=language==='ar',t=(en:string,a:string)=>ar?a:en
 const order=data.orders.find(o=>o.id===id)||(id?undefined:data.orders.find(o=>o.environment===data.mode&&lessonsLeft(o)>0))
 const [tutors,setTutors]=useState<{tutor:Tutor,next:string,open:number}[]>(),[failed,fail]=useState(false)
 const [chosen,choose]=useState(''),[filter,only]=useState(''),[receipt,openReceipt]=useState('')
 const left=order?lessonsLeft(order):0,booking=left>0
 useEffect(()=>{
  if(!booking)return
  let active=true
  void (async()=>{
   try{
    const [rows,response]=await Promise.all([fetchApiTutors(),fetch('/api/calendar')])
    if(!rows||!response.ok)throw Error()
    const slots=(await response.json()).slots as {slug:string,starts_at:string}[]
    const list=rows.map(mapApiTutor).filter(v=>!order?.offer_id||v.id===order.slug).map(tutor=>{
     const times=slots.filter(s=>s.slug===tutor.id).map(s=>s.starts_at).sort()
     return {tutor,next:times[0],open:times.length}
    }).filter(v=>v.open).sort((a,b)=>a.next.localeCompare(b.next))
    // Start with the tutor the student already knows. "Choose another tutor" shows the rest.
    const known=data.bookings.find(b=>b.paired&&b.strengths&&list.some(v=>v.tutor.id===b.teacher_slug))?.teacher_slug
    if(active){setTutors(list);fail(false);if(list.length===1)choose(list[0].tutor.id);else if(known)choose(c=>c||known)}
   }catch{if(active)fail(true)}
  })()
  return()=>{active=false}
 },[order?.id,booking,left])
 const when=(v:string)=>new Date(v).toLocaleString(ar?'ar-EG':'en-GB',{timeZone:currency==='AED'?'Asia/Dubai':'Asia/Riyadh',weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
 const zone=currency==='AED'?t('Dubai time','بتوقيت دبي'):t('Riyadh time','بتوقيت الرياض')
 const history=<a href="#dashboard/orders">{t('Payments and receipts','المدفوعات والإيصالات')}</a>
 if(!order)return <section><h2>{t('No lessons waiting to be booked','لا توجد حصص بانتظار الحجز')}</h2><p>{t('Choose a package to get lessons with a verified tutor.','اختر باقة للحصول على حصص مع معلم موثّق.')}</p><a className="primary" href="#dashboard/orders">{t('See packages','عرض الباقات')} <ArrowRight/></a></section>
 const name=ar?order.name_ar:order.name_en
 if(['creating','open'].includes(order.status))return <section role="status"><h2>{t('Confirming your payment','جارٍ تأكيد الدفع')}</h2><p>{t('This page updates by itself when Moyasar confirms. If you did not finish paying, you can continue.','تتحدث هذه الصفحة تلقائياً عند تأكيد ميسر. إن لم تكمل الدفع يمكنك المتابعة.')}</p>
 <div className="pack-links"><button disabled={busy} onClick={()=>run('verify',{id:order.id})}>{t('Check now','تحقق الآن')}</button>{order.checkout_url&&<a href={order.checkout_url}>{t('Continue to payment','متابعة الدفع')}</a>}{history}</div></section>
 if(order.status!=='paid'||order.closed)return <section><h2>{name}</h2><p>{order.status==='refunded'||order.closed?t('This package is closed. Its unused lessons were refunded.','هذه الباقة مغلقة وتم استرداد حصصها غير المستخدمة.'):t('This payment was not completed. You can start again from Payments.','لم يكتمل هذا الدفع. يمكنك البدء من جديد من المدفوعات.')}</p>{history}</section>
 const lessons=data.bookings.filter(b=>b.order_id===order.id&&b.status==='scheduled'&&b.intro_time).sort((a,b)=>a.intro_time!.localeCompare(b.intro_time!))
 const curricula=[...new Set(tutors?.flatMap(v=>v.tutor.curricula)||[])]
 const shown=tutors?.filter(v=>!filter||v.tutor.curricula.includes(filter as CurriculumId))
 return <>
 <section className="pack-top"><p className="pack-paid"><Check/>{t('Payment received','تم استلام الدفع')}{order.environment==='test'&&' · '+t('test payment','دفع تجريبي')}</p>
 <h1>{name}</h1>
 <div className="pack-count"><b>{left}</b><span>{t('of','من')} {order.lesson_count} {t('lessons left to book','حصص متبقية للحجز')}</span></div>
 <progress max={order.lesson_count} value={order.used} aria-label={order.used+' '+t('lessons booked','حصص محجوزة')}/>
 <ul>{[t(`${order.lesson_count} private online lessons, 60 minutes each`,`${order.lesson_count} حصص فردية عبر الإنترنت، مدة كل منها ٦٠ دقيقة`),
  order.offer_id?t('With the tutor you matched with','مع المعلم الذي اخترته'):t('With any verified tutor who has open times','مع أي معلم موثّق لديه مواعيد متاحة'),
  t('Move or cancel a lesson before it starts, and the lesson stays in your package','يمكنك تعديل الحصة أو إلغاؤها قبل بدئها وتبقى ضمن باقتك'),
  t('A written report from the tutor after each lesson','تقرير مكتوب من المعلم بعد كل حصة')].map(v=><li key={v}><Check/>{v}</li>)}</ul>
 <div className="pack-links">{order.document_id&&<button onClick={()=>openReceipt(order.document_id!)}><ReceiptText/>{t('Receipt','إيصال')}</button>}{left>0&&<a href="#dashboard/support">{t('Refund unbooked lessons','استرداد الحصص غير المحجوزة')}</a>}</div></section>
 {!!lessons.length&&<section><h2>{t('Your booked lessons','حصصك المحجوزة')}</h2>
 {lessons.map(b=><div className="pack-lesson" key={b.id}><Clock3/><b>{when(b.intro_time!)}</b><span>{b.teacher_name}</span></div>)}
 <p>{zone}</p><a className="primary" href="#dashboard/bookings">{t('Join, move or cancel','الدخول أو التعديل أو الإلغاء')} <ArrowRight/></a></section>}
 {order.held?<section><h2><LockKeyhole className="inline"/> {t('Refund request open','طلب استرداد مفتوح')}</h2><p>{t('Booking is paused until support answers your request.','الحجز متوقف حتى يرد الدعم على طلبك.')}</p><a href="#dashboard/support">{t('Open support','فتح الدعم')}</a></section>:
 !left?<section><h2>{t('All lessons are booked','تم حجز جميع الحصص')}</h2><p>{t('The tutor starts each lesson. Join it from the Lessons page.','المعلم يبدأ كل حصة. ادخل إليها من صفحة الحصص.')}</p></section>:
 <section><h2>{order.offer_id?t('Choose your lesson times','اختر مواعيد الحصص'):t('Choose a tutor and time','اختر المعلم والموعد')}</h2>
 {failed?<p role="alert">{t('Tutors could not be loaded. Refresh and try again.','تعذر تحميل المعلمين. حدّث الصفحة.')}</p>:!shown?<p>…</p>:!tutors!.length?<><p>{order.offer_id?t('Your tutor has no open times right now. Your lessons are safe in this package.','لا مواعيد متاحة لدى معلمك الآن. حصصك محفوظة في الباقة.'):t('No tutor has open times right now. Your lessons are safe in this package.','لا مواعيد متاحة لدى المعلمين الآن. حصصك محفوظة في الباقة.')}</p><a className="primary" href="#dashboard/support">{t('Ask support for a time','اطلب موعداً من الدعم')} <ArrowRight/></a></>:<>
 {!chosen&&curricula.length>1&&tutors!.length>3&&<label className="pack-filter">{t('Curriculum','المنهج')}<select value={filter} onChange={e=>{only(e.target.value);choose('')}}><option value="">{t('All','الكل')}</option>{curricula.map(c=><option key={c} value={c}>{copy.curricula[c]}</option>)}</select></label>}
 {chosen&&tutors!.length>1&&<div className="pack-links"><button onClick={()=>choose('')}>{t('Choose another tutor','اختر معلماً آخر')}</button></div>}
 <div className="pack-tutors">{shown.filter(v=>!chosen||v.tutor.id===chosen).map(({tutor,next,open})=><button key={tutor.id} aria-expanded={chosen===tutor.id} onClick={()=>choose(tutor.id)}><i style={{background:tutor.accent}} aria-hidden="true">{tutor.initials}</i><span><b>{tutor.name[language]}</b><small>{tutor.subjects.slice(0,3).map(s=>copy.subjects[s]).join(' · ')}</small><small>{t('Next','الأقرب')}: {when(next)}</small><small>{open} {t('open times','مواعيد متاحة')}</small></span></button>)}</div>
 {shown.filter(v=>v.tutor.id===chosen).map(v=><div key={v.tutor.id} className="pack-calendar"><h3>{t('Book with','احجز مع')} {v.tutor.name[language]}</h3><Calendar tutor={v.tutor} order={order.id} booked={()=>void run()}/></div>)}</>}</section>}
 {receipt&&<Receipt id={receipt} ar={ar} close={()=>openReceipt('')}/>}
 </>
}

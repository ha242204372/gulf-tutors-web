import {useEffect,useState} from 'react'
import {createPortal} from 'react-dom'
import {Bell} from 'lucide-react'
import {Modal} from './Modal'
type Alert={id:string,kind:string,ref?:string,seen_at:string|null,created_at:string}
const labels:Record<string,string[]>={
 reserved:['Paid lesson reserved','تم حجز حصة مدفوعة','dashboard/orders'],credited:['Lesson credited to your balance','أضيف رصيد الحصة','dashboard/orders'],
 match:['New request matches your subjects','طلب يناسب تخصصك','jobs'],interview:['15-minute interview invitation','دعوة لمقابلة لمدة ١٥ دقيقة','jobs'],
 paid:['Payment received. Your lessons are ready to book.','تم استلام الدفع. يمكنك حجز حصصك.','dashboard/package'],coursePaid:['Course payment received','تم استلام دفعة الدورة','academy'],refunded:['Refund sent. Your bank may take a few days to show it.','تم إرسال الاسترداد. قد يستغرق ظهوره في البنك بضعة أيام.','dashboard/orders'],
 payoutPaid:['Your withdrawal was paid','تم دفع مبلغ السحب','dashboard/orders'],payoutRejected:['Withdrawal returned to your balance. See the reason.','أعيد مبلغ السحب إلى رصيدك. اطلع على السبب.','dashboard/orders'],bankChanged:['Your bank details were changed. If this was not you, change your password and contact support.','تم تغيير بياناتك البنكية. إن لم تكن أنت فغيّر كلمة المرور وتواصل مع الدعم.','dashboard/orders'],
 payoutRequest:['A tutor asked for a withdrawal','طلب معلم سحب رصيده','dashboard/finance'],payoutFailed:['A tutor transfer failed','تعذر تحويل مبلغ لمعلم','dashboard/finance'],refundFailed:['A refund failed and needs you','تعذر استرداد ويحتاج إجراء','dashboard/finance'],dashboardRefund:['A refund was made in the Moyasar dashboard','تم استرداد من لوحة ميسر','dashboard/finance'],courseReview:['Course paid, but no seat was left','دفعت دورة دون مقعد متاح','dashboard/finance'],
 callAsked:['A parent asked for a call','طلب ولي أمر مكالمة','dashboard/calls'],callMissed:['We called and could not reach you. We will try again.','اتصلنا ولم نتمكن من الوصول إليك. سنحاول مجدداً.','dashboard/call'],advisorRequest:['Our advisor wrote your request. Take a look.','كتب مستشارنا طلبك. اطلع عليه.','jobs'],
 support:['Support ticket updated','تحديث تذكرة الدعم','dashboard/support'],
 awarded:['You were awarded a request. Accept within 36 hours.','تم اختيارك لطلب. اقبل خلال ٣٦ ساعة.','jobs'],accepted:['The tutor accepted the award. Lesson booked.','قبل المعلم الاختيار. تم الحجز.','dashboard/bookings'],declined:['The tutor declined the award.','رفض المعلم الاختيار.','jobs'],requestClosed:['The family closed a request you bid on.','أغلقت الأسرة طلباً قدمت عليه عرضاً.','jobs/bids'],notSelected:['Another tutor was chosen for this request.','تم اختيار معلم آخر لهذا الطلب.','jobs'],booked:['Lesson scheduled','تم حجز حصة','dashboard/bookings'],moved:['Lesson rescheduled','تم تغيير موعد الحصة','dashboard/bookings'],cancelled:['Booking cancelled','تم إلغاء الحجز','dashboard/bookings'],
 classStarted:['Your tutor started the class. Join now.','بدأ المعلم الحصة. ادخل الآن.','dashboard/bookings'],missed:['You missed a class. The tutor waited for you.','فاتتك حصة. كان المعلم بانتظارك.','dashboard/bookings'],noShow:['Someone did not come to a class','لم يحضر أحد الطرفين إلى حصة','dashboard/bookings'],
 soon:['Lesson starts within 30 minutes','تبدأ الحصة خلال ٣٠ دقيقة','dashboard/bookings'],proposal:['New bid on your request','عرض تدريس جديد','jobs'],weekly:['Your weekly report is ready','تقريرك الأسبوعي جاهز','dashboard/reports'],report:['Lesson report available','تقرير الحصة متاح','dashboard/reports'],homework:['New homework','واجب جديد','dashboard/reports'],submitted:['Homework ready to grade','واجب جاهز للتصحيح','dashboard/reports'],graded:['Your feedback is ready','تم تصحيح الواجب','dashboard/reports'],documents:['A tutor sent all documents for review','أرسل معلم كل مستنداته للمراجعة','dashboard/applications'],documentReturned:['A document needs a new file. See the reason.','مستند يحتاج إلى ملف جديد. اطلع على السبب.','dashboard/applications'],documentsVerified:['Your documents are verified. The demo lesson is next.','تم التحقق من مستنداتك. التالي هو الحصة التجريبية.','dashboard/applications'],tutorApproved:['You passed the demo lesson and are approved','اجتزت الحصة التجريبية وتمت الموافقة عليك','dashboard/applications'],
 application:['Tutor application for review','طلب تدريس للمراجعة','dashboard/applications']
}
export function Alerts({ar}:{ar:boolean}){
 const [open,show]=useState(false),[items,set]=useState<Alert[]>([]),[unread,count]=useState(0),[error,fail]=useState(false)
 const title=ar?'الإشعارات':'Notifications'
 async function refresh(){
  try{
   const r=await fetch('/api/alerts')
   if(!r.ok)throw Error()
   const data=await r.json();set(data.items);count(data.unread);fail(false)
  }catch{fail(true)}
 }
 useEffect(()=>{void refresh();const timer=setInterval(()=>{if(!document.hidden)void refresh()},10000);return()=>clearInterval(timer)},[open])
 async function mark(id:string,route?:string){
  try{
   const r=await fetch('/api/alerts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id})})
   if(!r.ok)throw Error()
   await refresh()
   if(route){show(false);location.hash=route;window.dispatchEvent(new Event('session-change'))}
  }catch{fail(true)}
 }
 return <><button aria-label={title} onClick={()=>show(true)}><Bell/>{unread>0&&<b className="rounded-full bg-[var(--vz-pop)] px-2 text-[var(--vz-pop-text)]">{unread}</b>}</button>
 {createPortal(<Modal open={open} title={title} onClose={()=>show(false)}><div className="text-[var(--vz-text)]">
 {error?<p role="alert">{ar?'تعذر التحديث':'Cannot refresh alerts'}</p>:!items.length?<p>{ar?'لا إشعارات':'No notifications yet'}</p>:null}
 {unread>0&&<button className="mb-3 text-[var(--vz-accent-2)] font-bold" onClick={()=>mark('all')}>{ar?'تحديد الكل كمقروء':'Mark all as read'}</button>}
 {items.map(a=>{const [en,arabic,route]=labels[a.kind]??["Update","تحديث","jobs"];return <button key={a.id} onClick={()=>mark(a.id,['match','interview','awarded','declined','notSelected','requestClosed','advisorRequest'].includes(a.kind)&&a.ref?'jobs/'+a.ref:route)} className={'block w-full text-start rounded-xl mb-2 p-4 '+(!a.seen_at?'bg-teal-50 font-bold':'bg-slate-50')}><span>{!a.seen_at?'● ':''}{ar?arabic:en}</span><small className="block font-normal text-slate-600">{new Date(a.created_at).toLocaleString(ar?'ar-EG':'en-GB')}</small></button>})}
 </div></Modal>,document.body)}</>
}

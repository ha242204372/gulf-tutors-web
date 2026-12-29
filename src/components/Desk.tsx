import {HubSummary} from './HubSummary'
import {Business,Support} from './Business'
import {Alerts} from './Alerts'
import {AdminUsers} from './AdminUsers'
import {Celestial} from './Celestial'
import {Earnings} from './Earnings'
import {Finance} from './Finance'
import {Receipt} from './Receipt'
import {useEffect,useState} from 'react'
import {ChartColumn,LifeBuoy,Settings,ShieldCheck,ArrowRight,ReceiptText,BookOpen,CalendarCheck,Wallet,LayoutDashboard,CalendarDays,Users,GraduationCap,Globe2,Pause,Play,LogOut,RefreshCw,ChevronRight,ClipboardList,ArrowUpRight,Check,LockKeyhole} from 'lucide-react'
import {useApp} from '../context/AppContext'
import type {Data} from './Workspace'
import './desk.css'
type Props={data?:Data,go:(s:string)=>void,tab:string,children:React.ReactNode,run:(path?:string,body?:unknown)=>Promise<void>,busy:boolean,login:()=>void}
const demoPackages=[['Steady Progress','التقدم المستمر',819,799,8],['Exam Intensive','تكثيف الاختبارات',1539,1499,16],['Mock Bootcamp','معسكر الاختبارات',1949,1899,0]].map(([name_en,name_ar,price_sar,price_aed,sessions_per_month],i)=>({id:String(i),name_en:String(name_en),name_ar:String(name_ar),price_sar:String(price_sar),price_aed:String(price_aed),sessions_per_month:Number(sessions_per_month)}))
export function Desk({data,tab,go,children,run,busy,login}:Props){
 const {language,setLanguage,currency,setCurrency}=useApp()
 const ar=language==='ar',t=(en:string,a:string)=>ar?a:en
 const demo=!data?.user
 const [role,choose]=useState('parent'),[selected,pick]=useState(''),[day,selectDay]=useState(0)
 const current=data?.user?.role||role,parent=current==='parent',admin=current==='admin',teacher=current==='tutor'
 const name=parent?t('Family','الأسرة'):admin?t('Admin','الإدارة'):t('Tutor','المعلم')
 const nav=[['home',t('Overview','الرئيسية'),LayoutDashboard],['bookings',t('Assessments','التقييمات'),CalendarCheck],['reports',t('Progress reports','تقارير التقدم'),ClipboardList],...(parent?[['family',t('Students','الطلاب'),Users]]:[]),...(!parent?[['applications',t('Applications','طلبات التدريس'),Users]]:[]),...(teacher?[['slots',t('Availability','المواعيد'),CalendarDays],['orders',t('Earnings','الأرباح'),Wallet]]:[['orders',t('Payments','المدفوعات'),Wallet]])] as [string,string,typeof Wallet][]
 if(admin&&!demo)nav.push(['finance',t('Finance','المالية'),ReceiptText])
 if(admin&&!demo)nav.push(['business',t('Insights','التحليلات'),ChartColumn])
 if(admin&&!demo)nav.push(['users',t('Users','المستخدمون'),Users])
 if(!demo)nav.push(['support',t('Support','الدعم'),LifeBuoy])
 if(!demo)nav.push(['settings',t('Settings','الإعدادات'),Settings])
 const bookings=data?.bookings||[],upcoming=bookings.filter(b=>b.status==='scheduled'&&b.intro_time&&Date.parse(b.intro_time)>Date.now()).sort((a,b)=>a.intro_time!.localeCompare(b.intro_time!))
 const packs=data?.packages||demoPackages,pack=packs.find(v=>v.id===selected),money=(p:typeof packs[number])=>currency+' '+Number(currency==='SAR'?p.price_sar:p.price_aed).toLocaleString('en-US')
 const date=(v:Date,opts:Intl.DateTimeFormatOptions)=>v.toLocaleString(ar?'ar-EG':'en-GB',{...opts,timeZone:currency==='SAR'?'Asia/Riyadh':'Asia/Dubai'})
 const days=Array.from({length:7},(_,i)=>new Date(Date.now()+86400000*i))
 const today=upcoming.filter(b=>date(new Date(b.intro_time!),{dateStyle:'short'})===date(days[day],{dateStyle:'short'}))
 const title=nav.find(v=>v[0]===tab)?.[1]||nav[0][1]
 const stats=[[t('Upcoming','القادمة'),demo?3:upcoming.length,CalendarDays,'bookings'],[t('Reports','التقارير'),demo?2:bookings.filter(b=>b.strengths).length,ClipboardList,'reports'],[parent?t('Orders','الطلبات'):t('Applications','طلبات التدريس'),demo?1:parent?data.orders.length:data.applications.length,parent?ReceiptText:Users,parent?'orders':'applications']] as [string,number,typeof Wallet,string][]
 const order=data?.orders.find(v=>v.package_id===selected&&v.currency===currency&&['creating','open'].includes(v.status))
 const canPay=data?.enabled&&data.currencies.includes(currency)&&!!pack?.sessions_per_month
 const action=parent?t('Find a tutor','ابحث عن معلم'):teacher?t('Explore requests','تصفح الطلبات'):t('Review requests','مراجعة الطلبات')

 const [still,stop]=useState(false),[receipt,openReceipt]=useState(''),[confirmed,confirmPaid]=useState(false)
 const orderStates:Record<string,string>={creating:t('Starting','قيد الإنشاء'),open:t('Waiting for payment','بانتظار الدفع'),paid:t('Paid','مدفوع'),expired:t('Expired','منتهي'),canceled:t('Cancelled','ملغى'),failed:t('Not completed','لم يكتمل'),refunded:t('Refunded','مسترد')}
 // Back from Moyasar: check waiting orders a few times, so the parent does not have to press Verify.
 const waiting=parent&&!demo&&tab==='orders'?data.orders.filter(v=>v.status==='open'&&v.environment===data.mode).map(v=>v.id).join():''
 useEffect(()=>{
  if(!waiting||!data?.enabled)return
  let tries=0,active=true
  const look=async()=>{
   const found=await Promise.all(waiting.split(',').map(id=>fetch('/api/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id})}).then(r=>r.ok?r.json():null).catch(()=>null)))
   if(!active)return
   if(found.some(v=>v?.status==='paid'))confirmPaid(true)
   if(found.some(v=>v&&v.status!=='open'))void run()
   else if(++tries<5)timer=setTimeout(look,6000)
  }
  let timer=setTimeout(look,300)
  return()=>{active=false;clearTimeout(timer)}
 },[waiting,data?.enabled])
 return <div className={'desk glass '+(still?'still':'')}>
 <div className="sky" aria-hidden="true"><i/><i/><i/></div>
 <header className="sitebar"><div>
 <a className="wordmark" href="#top"><GraduationCap/>{t('Vizprolms','فيزبرولمز')}</a>
 <div className="sitelinks"><a href="#tutors">{t('Find a tutor','المعلمون')}</a><a href="#jobs">{t('Marketplace Hub','مركز السوق')}</a><a href="#packages">{t('Packages','الباقات')}</a><a href="#safety">{t('Trust & safety','الأمان')}</a></div>
 <div className="toolbar">{!demo&&<Alerts key={data.user?.email} ar={ar}/>}<button onClick={()=>setCurrency(currency==='SAR'?'AED':'SAR')}>{currency}</button><button onClick={()=>setLanguage(ar?'en':'ar')}><Globe2/>{ar?'EN':'العربية'}</button>
 <button onClick={()=>demo?login():run('logout',{})}>{!demo&&<LogOut/>}{demo?t('Sign in','دخول'):t('Sign out','خروج')}</button></div></div></header>
 <main>
 <div className="dashline"><nav>{nav.map(([key,label,Icon])=><button key={key} aria-current={tab===key?'page':undefined} onClick={()=>{pick('');go(key)}}><Icon/>{label}</button>)}</nav>
 {demo?<div className="switch"><span>{t('Preview','معاينة')}</span>{['parent','tutor','admin'].map((v,i)=><button key={v} aria-pressed={v===role} onClick={()=>{choose(v);pick('');go('home')}}>{[t('Parent','ولي الأمر'),t('Tutor','معلم'),t('Admin','مشرف')][i]}</button>)}</div>:<button className="reload" disabled={busy} onClick={()=>run()}><RefreshCw/>{data?.user?.avatar&&<img className="size-7 rounded-full" alt="" src={data.user.avatar}/>}{data?.user?.display_name||data?.user?.email}</button>}</div>
 {!demo&&tab==='bookings'&&<HubSummary key={data.user?.email} role={current} tr={t}/>}
 {tab!=='home'&&<h1 className="pageheading">{title}</h1>}
  {tab==='home'&&<>
 <section className="banner"><div><small>{name} · {date(days[0],{month:'long',year:'numeric'})}</small>
 <h2>{parent?<>{t('Your learning','أسبوعك')} <em>{t('week.','الدراسي')}</em></>:teacher?t('Your teaching week','أسبوع التدريس'):t('Marketplace operations','إدارة المنصة')}</h2>
 <p>{parent?t('Track assessments and see what to practise next.','تابع التقييمات وخطوات التعلم القادمة.'):teacher?t('Manage your calendar and support your learners.','نظّم مواعيدك وتابع الطلاب.'):t('Review tutor credentials, bookings and payments.','راجع المؤهلات والحجوزات والمدفوعات.')}</p>
 <a href={parent?'#tutors':'#jobs'}>{action} <ArrowRight/></a></div><Celestial/><button className="motion" aria-label={still?'Play animation':'Pause animation'} onClick={()=>stop(!still)}>{still?<Play/>:<Pause/>}</button></section>
 {!demo&&<HubSummary key={data.user?.email} role={current} tr={t}/>}
 <div className="metrics">{stats.map(([label,count,Icon,key])=><button key={label} onClick={()=>go(key)}><Icon/><span>{label}<b>{count}</b></span><ChevronRight/></button>)}</div>
 <div className="deskgrid"><section><div className="between"><h2>{t('Your schedule','جدولك')}</h2><small>{currency==='SAR'?t('Riyadh','الرياض'):t('Dubai','دبي')}</small></div>
 <div className="week">{days.map((d,i)=><button key={i} onClick={()=>selectDay(i)} aria-pressed={i===day}>{date(d,{weekday:'short'})}<b>{date(d,{day:'numeric'})}</b></button>)}</div>
 {demo&&[0,2,4].includes(day)?<button className="appointment" onClick={()=>go('bookings')}><span>18:00</span><strong>{t('IGCSE Mathematics','رياضيات IGCSE')}<small>{t('Online assessment · 60 min','تقييم عبر الإنترنت · ٦٠ دقيقة')}</small></strong><ChevronRight/></button>:today.length?today.map(b=><button className="appointment" key={b.id} onClick={()=>go('bookings')}><span>{date(new Date(b.intro_time!),{timeStyle:'short'})}</span>{b.curriculum_slug} · {b.teacher_name}</button>):<p>{t('No assessments scheduled for this date.','لا توجد تقييمات لهذا اليوم.')}</p>}</section>
 <section><h2>{t('Quick actions','اختصارات')}</h2>
 <a className="shortcut" href="#jobs"><BookOpen/>{parent?t('Request a tutor','طلب معلم'):t('Learning requests','طلبات التعلم')}<ArrowUpRight/></a>
 <button className="shortcut" onClick={()=>go(teacher?'slots':'orders')}><Wallet/>{teacher?t('Set availability','إضافة موعد'):t('Payments & receipts','المدفوعات والإيصالات')}<ChevronRight/></button>
 <button className="shortcut" onClick={()=>go(parent?'reports':'applications')}><ShieldCheck/>{parent?t('Review progress','متابعة التقدم'):t('Check applications','مراجعة الطلبات')}<ChevronRight/></button></section></div></>}
 {confirmed&&tab==='orders'&&<section role="status"><h2><Check className="inline"/> {t('Payment received','تم استلام الدفع')}</h2><p>{t('Your lessons are ready. Choose a tutor and a time to book them.','حصصك جاهزة. اختر المعلم والموعد للحجز.')}</p><a className="primary" href="#tutors">{t('Book lessons','احجز الحصص')} <ArrowRight/></a></section>}
 {receipt&&<Receipt id={receipt} ar={ar} close={()=>openReceipt('')}/>}
 {tab==='orders'&&!teacher&&<>
 {parent&&!demo&&data.agreements?.slice().sort((a,b)=>Number(location.hash.endsWith(b.id))-Number(location.hash.endsWith(a.id))).map(m=>{
 const existing=data.orders.find(x=>x.offer_id===m.id&&x.environment===data.mode&&['open','creating','paid'].includes(x.status))
 const available=m.ready&&data.enabled&&data.currencies.includes(m.currency)
 return <section key={m.id}><small>{t('Your matched tutor','معلمك المختار')} · {m.curriculum.toUpperCase()} · {m.grade} · {m.subject}</small>
 <h2>{m.full_name}</h2><p className="break-words">{m.plan}</p>
 <div className="checkout"><LockKeyhole/><div><b>{m.sessions} {t('lessons','حصص')} · {m.currency} {m.amount}</b>
 <p>{existing?orderStates[existing.status]:!m.ready?t('Tutor publication pending','بانتظار نشر الملف'):!available?t('Payment setup pending. No charge.','الدفع غير مفعّل'):data.mode==='test'?t('Test payments only','دفع تجريبي'):t('Valid only with this tutor','لهذا المعلم فقط')}</p></div>
 {existing?existing.status==='open'&&existing.checkout_url&&<a href={existing.checkout_url}>{t('Resume','متابعة')}</a>:<button className="primary" disabled={busy||!available} onClick={()=>run('checkout',{offerId:m.id,currency:m.currency})}>{t('Pay for this plan','ادفع لهذه الخطة')}</button>}</div></section>})}
 {parent&&<section className="payment"><h2>{t('Choose a learning package','اختر باقة تعلم')}</h2><div className="plans">{packs.map(v=><button key={v.id} aria-pressed={selected===v.id} onClick={()=>pick(v.id)}><span>{ar?v.name_ar:v.name_en}</span><b>{money(v)}</b><small>{v.sessions_per_month?v.sessions_per_month+' '+t('sessions / month','حصص شهرياً'):t('Exam season','موسم الاختبار')}</small>{selected===v.id&&<Check/>}</button>)}</div>
 {pack&&<div className="checkout"><LockKeyhole/><div><b>{t('Moyasar hosted checkout','الدفع عبر ميسر')} · {money(pack)}</b><p>{!pack.sessions_per_month?t('Ask support to confirm the exam schedule before payment.','تواصل مع الدعم لتأكيد الجدول.'):!canPay?t('Merchant setup pending for this currency. No charge.','الدفع غير مفعّل لهذه العملة. لا توجد رسوم.'):data.mode==='test'?t('Sandbox · Use test payment details only.','اختبار فقط'):t('Choose an available payment method on Moyasar.','اختر وسيلة الدفع المتاحة لدى ميسر.')}</p></div>
 {order?<a href={order.checkout_url||'#history'}>{t('Existing order','طلب قائم')}</a>:<button className="primary" disabled={busy||!canPay} onClick={()=>run('checkout',{id:selected,currency})}>{t('Continue to payment','متابعة الدفع')}</button>}</div>}
 </section>}
 <section id="history"><h2>{t('Payment history','سجل المدفوعات')}</h2>
 {demo?<p>{t('Preview only · Sign in to view your orders.','معاينة فقط · سجل الدخول لعرض طلباتك.')}</p>:!data.orders.length?<p>{t('No orders yet.','لا توجد طلبات بعد.')}</p>:data.orders.map(v=><article key={v.id} className="paymentrow"><div><b>{ar?v.name_ar:v.name_en}</b><small>{date(new Date(v.created_at),{dateStyle:'medium'})} · {v.environment} · {v.id.slice(0,8)} {!!v.refunded&&v.status==='paid'&&t(' · Refunded ',' · المسترد ')+v.currency+' '+(v.refunded/100).toFixed(2)}{v.held?t(' · Refund requested',' · طلب استرداد'):v.status==='paid'&&!v.closed&&v.lesson_count&&' · '+(v.lesson_count-v.used)+' '+t('lessons left','حصص متبقية')}</small></div><b>{v.currency} {(v.amount_minor/100).toFixed(2)}</b><span>{orderStates[v.status]||v.status}</span>{v.status==='open'&&<>{v.checkout_url&&<a href={v.checkout_url}>{t('Resume','متابعة')}</a>}<button disabled={busy} onClick={()=>run('verify',{id:v.id})}>{t('Check payment','تحقق من الدفع')}</button>{parent&&<button disabled={busy} onClick={()=>run('checkout/cancel',{id:v.id})}>{t('Cancel order','إلغاء الطلب')}</button>}</>}{v.document_id&&<button onClick={()=>openReceipt(v.document_id!)}><ReceiptText/>{t('Receipt','إيصال')}</button>}{v.refund_documents?.map((id,i)=><button key={id} onClick={()=>openReceipt(id)}><ReceiptText/>{t('Refund note','إشعار الاسترداد')}{i>0&&' '+(i+1)}</button>)}{parent&&v.status==='paid'&&!v.closed&&!v.held&&v.lesson_count>v.used&&<button onClick={()=>go('support')}>{t('Request refund','طلب استرداد')}</button>}</article>)}</section></>}
 {demo&&!['home','orders'].includes(tab)&&<section><h2>{title}</h2><p>{tab==='reports'?t('Sample · Algebra is improving. Practise two timed questions on quadratic graphs.','مثال · تحسن الجبر. تدرب على الرسوم البيانية.'):tab==='bookings'?t('Sample · IGCSE Mathematics, 18:00 today.','مثال · رياضيات اليوم ١٨:٠٠'):t('Sign in to manage this area.','سجل الدخول للإدارة.')}</p><button className="primary" onClick={login}>{t('Sign in','تسجيل الدخول')}</button></section>}
 {tab==='orders'&&!demo&&<Earnings role={current} ar={ar}/>}
 {tab==='orders'&&teacher&&demo&&<section>{t('Sign in to view your payout requests.','سجل الدخول لعرض السحوبات.')}</section>}
 {admin&&!demo&&tab==='finance'&&<Finance ar={ar} initial={data.mode}/>}
 {admin&&!demo&&tab==='business'&&<Business ar={ar} currency={currency} initial={data.mode}/>}
 {admin&&!demo&&tab==='users'&&<AdminUsers ar={ar} currentId={data?.user?.id}/>}
 {!demo&&tab==='support'&&<Support admin={admin} ar={ar} parent={parent}/>}
 {children}<footer><a href="#top">Vizprolms ↗</a><span>{demo?t('Interactive preview · Sample data','عرض تفاعلي · بيانات تجريبية'):name}</span><a href="#apply">{t('Teach with us','درّس معنا')}</a></footer></main></div>
}

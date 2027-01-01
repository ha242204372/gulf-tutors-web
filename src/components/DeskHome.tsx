import {useEffect, useState} from 'react'
import {BadgeCheck, BookOpenCheck, CalendarCheck, CalendarClock, ClipboardPen, Gavel, Hourglass, Inbox, Megaphone, Phone, Star, type LucideIcon} from 'lucide-react'
import {useApp} from '../context/AppContext'
import type {Data} from './Workspace'
import type {Role} from '../lib/classFlow'
import type {RequestRow} from './Market'
import {bookedBid, isOver, liveAward, stage} from '../lib/bidFlow'
import {averageMark, boardColumns, coming, unreported, weekDays, dayKey, type WeekItem} from '../lib/home'
import {CallOffer, useCalls} from './Calls'
import {Classes} from './Classes'
import {useOnboarding} from '../lib/onboarding'
import {HowBidding, RequestCard, useTr} from './BidFlow'
import {TutorNextStep} from './Onboarding'
import {HomeworkBoard} from './HomeworkBoard'
import {LessonsToBook, lessonsLeft} from './Package'
import {WeekStrip} from './WeekStrip'
import type {Session} from './Group'
import './home.css'

type Market = {role: string | null; remaining: number | null; requests: RequestRow[]; learners: {id: string; nickname: string}[]}

type Tile = {icon: LucideIcon; value: string | number; label: string; href: string; act?: boolean}

/** Real counts only. Each tile opens the page where the work is done. */
function Tiles({rows, name}: {rows: Tile[]; name: string}) {
 return <div role="group" className="dh-tiles" aria-label={name} data-count={rows.length}>{rows.map(({icon: Icon, value, label, href, act}) => <a key={label} href={href} className={act ? 'act' : ''}><Icon aria-hidden="true"/><b>{value}</b><span>{label}</span></a>)}</div>
}

/** The dashboard home: the next class, the week, the homework and what needs you now. */
export function DeskHome({data, busy, run}: {data: Data; busy: boolean; run: (path?: string, body?: unknown) => Promise<void>}) {
 const tr = useTr(), {language, currency, t} = useApp()
 const zone = currency === 'AED' ? 'Dubai' : 'Riyadh'
 const role = data.user!.role
 const [market, set] = useState<Market>(), [failed, fail] = useState(false)
 useEffect(() => {
  const controller = new AbortController()
  const load = async () => {
   if (document.hidden) return
   try {
    const r = await fetch('/api/market', {signal: controller.signal})
    if (!r.ok) throw Error()
    set(await r.json()); fail(false)
   } catch { if (!controller.signal.aborted) fail(true) }
  }
  void load()
  const timer = setInterval(load, 10000)
  return () => { controller.abort(); clearInterval(timer) }
 }, [role])
 // Group classes of the week. One-to-one lessons are already in `data`.
 const [groups, setGroups] = useState<Session[]>([]), [groupsFailed, groupsFail] = useState(false)
 useEffect(() => {
  if (role === 'admin') return
  let active = true
  void fetch('/api/groups').then((r) => { if (!r.ok) throw Error(); return r.json() }).then((v) => { if (active) { setGroups(v.sessions); groupsFail(false) } }).catch(() => { if (active) groupsFail(true) })
  return () => { active = false }
 }, [role, data])

 const {rows: checks, failed: checksFailed} = useOnboarding(role === 'tutor', data)
 const {lists: calls} = useCalls(role !== 'tutor')

 const rows = market?.requests || []
 const name = data.user!.display_name
 const hello = name ? tr('Hello, ', 'مرحباً ') + name : tr('Hello', 'مرحباً')
 const date = new Date().toLocaleDateString(language === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB', {timeZone: 'Asia/' + zone, weekday: 'long', day: 'numeric', month: 'long'})
 const student = (r: RequestRow) => market?.learners.find((l) => l.id === r.learner_id)?.nickname
 const card = (r: RequestRow) => <RequestCard key={r.id} row={r} role={role} zone={zone} student={student(r)}/>
 const waiting = <p role="status" className="bf-mute">{failed ? tr('Could not load your requests. Trying again.', 'تعذر تحميل الطلبات. نحاول مجدداً.') : tr('Loading…', 'جارٍ التحميل…')}</p>

 if (role === 'admin') {
  const count = (n: number, icon: LucideIcon, label: string, href: string): Tile => ({value: n, icon, label, href, act: n > 0})
  const queue = [
   count(calls?.calls.length || 0, Phone, tr('parents waiting for a call', 'أولياء أمور بانتظار مكالمة'), '#dashboard/calls'),
   count(rows.filter((r) => r.state === 'pending').length, Megaphone, tr('requests to check and publish', 'طلبات للمراجعة والنشر'), '#jobs'),
   count(data.applications.filter((a) => ['pending', 'reviewing'].includes(a.status)).length, BadgeCheck, tr('tutor applications to review', 'طلبات معلمين للمراجعة'), '#dashboard/applications'),
   count(data.bookings.filter((b) => b.status === 'pending').length, CalendarClock, tr('free assessments to give a tutor and time', 'تقييمات مجانية تحتاج إلى معلم وموعد'), '#dashboard/bookings'),
   count(rows.filter((r) => r.state === 'open' && !r.offers.length && Date.parse(r.first_slot) > Date.now()).length, Gavel, tr('live requests with no bid yet', 'طلبات منشورة دون عروض'), '#jobs'),
   count(rows.filter((r) => liveAward(r)).length, Hourglass, tr('tutors chosen, waiting for their answer', 'معلمون تم اختيارهم وبانتظار ردهم'), '#jobs'),
  ]
  return <div className="bf dh"><div className="bf-head"><div><h1>{hello}</h1><p className="bf-mute">{date}</p></div></div>
   {market ? <Tiles rows={queue} name={tr('What needs you today', 'ما يحتاج إليك اليوم')}/> : waiting}
   <Classes role="admin" busy={busy} run={run} home={null}/></div>
 }

 const teacher = role === 'tutor'
 const booked = coming(data.bookings), later = booked.find((b) => Date.parse(b.intro_time!) > Date.now() + 86400000)
 const nameOf = (b: Data['bookings'][number]) => [teacher ? t.grades[b.student_grade as keyof typeof t.grades] : data.learners.find((l) => l.id === b.learner_id)?.nickname, !teacher && b.teacher_name, t.curricula[b.curriculum_slug as keyof typeof t.curricula]].filter(Boolean).join(' · ')
 const week: WeekItem[] = [
  ...booked.map((b) => ({id: b.id, at: b.intro_time!, title: b.order_id ? tr('One-to-one lesson', 'حصة فردية') : tr('Free assessment', 'تقييم مجاني'), note: nameOf(b)})),
  ...groups.filter((s) => !s.ended && Date.parse(s.starts_at) + 3600000 > Date.now()).map((s) => ({id: s.id + (s.learner_id || ''), at: s.starts_at, title: s.title, note: [tr('Group class', 'حصة جماعية'), data.learners.find((l) => l.id === s.learner_id)?.nickname].filter(Boolean).join(' · ')})),
 ].filter((v) => weekDays(zone).includes(dayKey(v.at, zone))).sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
 // Shown in place of the class card when no class is within 24 hours.
 const quiet = (action: {text: string; label: string; href: string}) => <div className="cl-quiet"><h2>{later ? tr('Your next class', 'حصتك القادمة') : tr('No class booked yet', 'لا توجد حصص محجوزة بعد')}</h2>
  {later ? <><p className="cl-count">{new Date(later.intro_time!).toLocaleString(language === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB', {timeZone: 'Asia/' + zone, weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'})}</p><p>{nameOf(later)}</p><a className="bf-btn quiet" href="#dashboard/bookings">{tr('See my lessons', 'عرض حصصي')}</a></>
   : <><p>{action.text}</p><a className="bf-btn" href={action.href}>{action.label}</a></>}</div>
 const board = boardColumns(data.bookings, teacher), size = (key: string) => board.find((c) => c.key === key)?.rows.length || 0
 const homework = board.some((c) => c.rows.length) && <HomeworkBoard rows={data.bookings} teacher={teacher} students={data.learners} busy={busy} run={run}/>
 const top = (action: {text: string; label: string; href: string}) => <div className="dh-top"><Classes role={role as Role} busy={busy} run={run} home={quiet(action)}/><WeekStrip items={week} zone={zone} failed={groupsFailed}/></div>
 const lessonsTile: Tile = {icon: CalendarCheck, value: week.length, label: tr('classes in the next 7 days', 'حصص في الأيام السبعة القادمة'), href: '#dashboard/bookings'}

 if (teacher) {
  const approved = data.applications.some((a) => a.status === 'accepted')
  const bids = rows.filter((r) => r.offers.some((b) => b.mine) && !isOver(r) && !r.offers.some((b) => b.mine && (b.notSelected || b.declined)))
  const answer = bids.filter((r) => liveAward(r)?.mine), rest = bids.filter((r) => !liveAward(r)?.mine)
  const jobs = rows.filter((r) => r.state === 'open' && !r.offers.some((b) => b.mine))
  const reports = unreported(data.bookings)
  return <div className="bf dh"><div className="bf-head"><div><h1>{hello}</h1><p className="bf-mute">{date}</p></div>{approved && <div className="bf-line"><a className="bf-link" href="#dashboard/slots">{tr('My open times', 'مواعيدي المتاحة')}</a><a className="bf-btn" href="#jobs">{tr('Find jobs', 'ابحث عن طلبات')}</a></div>}</div>
   {checks ? <TutorNextStep rows={checks}/> : checksFailed && <p role="alert" className="bf-mute">{tr('Your verification could not be loaded.', 'تعذر تحميل حالة التحقق.')} <a className="bf-link" href="#dashboard/applications">{tr('My application', 'طلب التدريس')}</a></p>}
   {answer.length > 0 && <div className="bf-group"><div className="bf-line"><h2>{tr('A family chose you', 'اختارتك أسرة')}</h2></div>{answer.map(card)}</div>}
   {approved && <>{top({text: tr('Add more open times so families can book you.', 'أضف مواعيد متاحة لتتمكن الأسر من الحجز معك.'), label: tr('Add open times', 'أضف مواعيد'), href: '#dashboard/slots'})}
    <Tiles name={tr('Your work', 'عملك')} rows={[lessonsTile,
     {icon: ClipboardPen, value: reports.length, label: tr('reports to write', 'تقارير للكتابة'), href: '#dashboard/bookings' + (reports[0] ? '/' + reports[0].id : ''), act: reports.length > 0},
     {icon: Inbox, value: size('mark'), label: tr('homework to mark', 'واجبات للتصحيح'), href: '#dashboard/reports', act: size('mark') > 0},
     {icon: Gavel, value: market ? market.remaining + ' / 10' : '–', label: tr('bids left this month', 'عروض متبقية هذا الشهر'), href: '#jobs/bids'}]}/></>}
   {homework}
   {!market ? waiting : <>
    {rest.length > 0 && <div className="bf-group"><div className="bf-line"><h2>{tr('My bids', 'عروضي')}</h2><a className="bf-link" href="#jobs/bids">{tr('All my bids', 'كل عروضي')}</a></div><div className="dh-pair">{rest.slice(0, 2).map(card)}</div></div>}
    {approved && <div className="bf-group"><div className="bf-line"><h2>{tr('New jobs for you', 'طلبات جديدة لك')}</h2>{jobs.length > 2 && <a className="bf-link" href="#jobs">{tr('All', 'الكل')} {jobs.length}</a>}</div>{jobs.length ? <div className="dh-pair">{jobs.slice(0, 2).map(card)}</div> : <p className="bf-mute">{tr('No open request matches your subjects now. We will notify you when one does.', 'لا يوجد طلب يناسب تخصصك الآن. سنخبرك عند توفره.')}</p>}</div>}
   </>}</div>
 }

 // After a free assessment the next step is a package, until one is paid. Assessments that came from a bid show this on the request.
 const assessed = data.bookings.find((b) => b.paired && !b.order_id && !b.bid && b.strengths && Date.now() - Date.parse(b.intro_time!) < 30 * 86400000 && !data.orders.some((o) => o.status === 'paid' && Date.parse(o.created_at) > Date.parse(b.intro_time!)))
 const active = rows.filter((r) => !isOver(r)).sort((a, b) => Number(!!bookedBid(a)?.paid) - Number(!!bookedBid(b)?.paid) || stage(b) - stage(a))
 const left = data.orders.filter((o) => o.environment === data.mode).reduce((n, o) => n + lessonsLeft(o), 0), mark = averageMark(data.bookings)
 return <div className="bf dh"><div className="bf-head"><div><h1>{hello}</h1><p className="bf-mute">{date}</p></div><div className="bf-line"><a className="bf-link" href="#jobs/new">{tr('Post a request', 'أضف طلباً')}</a><a className="bf-btn" href="#dashboard/tutors">{tr('Book a free assessment', 'احجز تقييماً مجانياً')}</a></div></div>
  {data.learners.length > 0 && top({text: tr('Choose a tutor and a time. The first meeting is free.', 'اختر المعلم والموعد. اللقاء الأول مجاني.'), label: tr('Book a free assessment', 'احجز تقييماً مجانياً'), href: '#dashboard/tutors'})}
  <LessonsToBook data={data}/>
  {assessed && <div className="bf-card act"><h3>{tr('Free assessment done with ', 'انتهى التقييم المجاني مع ') + assessed.teacher_name}</h3><div className="bf-next"><span>{tr('Read the report. To go on, pay for a package and book the lesson times.', 'اقرأ التقرير. وللمتابعة ادفع قيمة الباقة واحجز مواعيد الحصص.')}</span><div className="bf-line"><a className="bf-btn quiet" href="#dashboard/reports">{tr('Read the report', 'اقرأ التقرير')}</a><a className="bf-btn" href="#dashboard/orders">{tr('Choose a package', 'اختر باقة')}</a></div></div></div>}
  {!data.learners.length && <div className="bf-card act"><h3>{tr('Who will be learning?', 'من سيتعلم؟')}</h3><div className="bf-next"><span>{tr('Add the student once, and your requests are filled in for you.', 'أضف الطالب مرة واحدة لتُملأ طلباتك تلقائياً.')}</span><a className="bf-btn" href="#dashboard/family">{tr('Add a student', 'أضف طالباً')}</a></div></div>}
  {data.bookings.some((b) => b.paired) && <Tiles name={tr('At a glance', 'نظرة سريعة')} rows={[lessonsTile,
   {icon: ClipboardPen, value: size('todo'), label: tr('homework to do', 'واجبات مطلوب حلها'), href: '#dashboard/reports', act: size('todo') > 0},
   {icon: BookOpenCheck, value: left, label: tr('lessons left to book', 'حصص متبقية للحجز'), href: left ? '#dashboard/package' : '#dashboard/orders', act: left > 0},
   {icon: Star, value: mark === undefined ? '–' : mark + '%', label: tr('average homework mark, 30 days', 'متوسط درجات الواجبات، ٣٠ يوماً'), href: '#dashboard/reports'}]}/>}
  {homework}
  {!market ? waiting : <div className="bf-group">{active.length > 0 ? <><div className="bf-line"><h2>{tr('My requests', 'طلباتي')}</h2>{rows.length > 3 && <a className="bf-link" href="#jobs">{tr('All', 'الكل')} {rows.length}</a>}</div>{active.slice(0, 3).map(card)}</> : <><h2>{tr('Want to compare prices? Let tutors bid.', 'تريد مقارنة الأسعار؟ دع المعلمين يقدمون عروضهم.')}</h2><HowBidding/></>}</div>}
  {calls && (calls.calls.length > 0 || market && !active.length) && <CallOffer call={calls.calls[0]}/>}</div>
}

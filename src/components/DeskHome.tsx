import {useEffect, useState} from 'react'
import {ChevronRight} from 'lucide-react'
import {useApp} from '../context/AppContext'
import type {Data} from './Workspace'
import type {RequestRow} from './Market'
import {bookedBid, isOver, liveAward, stage, when} from '../lib/bidFlow'
import {CallOffer, useCalls} from './Calls'
import {HowBidding, RequestCard, useTr} from './BidFlow'

type Market = {role: string | null; remaining: number | null; requests: RequestRow[]; learners: {id: string; nickname: string}[]}

/** The dashboard home: what needs you now, your requests or bids, and your next lessons. */
export function DeskHome({data}: {data: Data}) {
 const tr = useTr(), {language, currency} = useApp()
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

 const {lists: calls} = useCalls(role !== 'tutor')

 const rows = market?.requests || []
 const lessons = data.bookings.filter((b) => b.status === 'scheduled' && b.intro_time && Date.parse(b.intro_time) + 3600000 > Date.now()).sort((a, b) => Date.parse(a.intro_time!) - Date.parse(b.intro_time!)).slice(0, 3)
 const name = data.user!.display_name
 const hello = name ? tr('Hello, ', 'مرحباً ') + name : tr('Hello', 'مرحباً')
 const student = (r: RequestRow) => market?.learners.find((l) => l.id === r.learner_id)?.nickname
 const card = (r: RequestRow) => <RequestCard key={r.id} row={r} role={role} zone={zone} student={student(r)}/>
 const nextLessons = lessons.length > 0 && <div className="bf-group"><div className="bf-line"><h2>{tr('Next lessons', 'الحصص القادمة')}</h2><a className="bf-link" href="#dashboard/bookings">{tr('All lessons', 'كل الحصص')}</a></div>
  <div className="bf-rows">{lessons.map((b) => <a key={b.id} href="#dashboard/bookings"><span className="bf-when">{when(b.intro_time!, language, zone)}</span><span>{[role === 'parent' ? b.teacher_name : data.learners.find((l) => l.id === b.learner_id)?.nickname, b.curriculum_slug?.toUpperCase(), b.order_id ? tr('Lesson', 'حصة') : tr('Free assessment', 'تقييم مجاني')].filter(Boolean).join(' · ')}</span><ChevronRight/></a>)}</div></div>
 const waiting = <p role="status" className="bf-mute">{failed ? tr('Could not load your requests. Trying again.', 'تعذر تحميل الطلبات. نحاول مجدداً.') : tr('Loading…', 'جارٍ التحميل…')}</p>

 if (role === 'admin') {
  const queue = [
   [calls?.calls.length || 0, tr('parents waiting for a call', 'أولياء أمور بانتظار مكالمة'), '#dashboard/calls'],
   [rows.filter((r) => r.state === 'pending').length, tr('requests to check and publish', 'طلبات للمراجعة والنشر'), '#jobs'],
   [data.applications.filter((a) => ['pending', 'reviewing'].includes(a.status)).length, tr('tutor applications to review', 'طلبات معلمين للمراجعة'), '#dashboard/applications'],
   [data.bookings.filter((b) => b.status === 'pending').length, tr('assessment bookings without a time', 'حجوزات تقييم دون موعد'), '#dashboard/bookings'],
   [rows.filter((r) => r.state === 'open' && !r.offers.length && Date.parse(r.first_slot) > Date.now()).length, tr('live requests with no bid yet', 'طلبات منشورة دون عروض'), '#jobs'],
   [rows.filter((r) => liveAward(r)).length, tr('tutors chosen, waiting for their answer', 'معلمون تم اختيارهم وبانتظار ردهم'), '#jobs'],
  ] as [number, string, string][]
  return <div className="bf"><div className="bf-head"><div><h1>{hello}</h1><p className="bf-mute">{tr('What needs you today.', 'ما يحتاج إليك اليوم.')}</p></div></div>
   {market ? <div className="bf-group"><div className="bf-rows">{queue.map(([n, label, href]) => <a key={label} href={href} className={n ? '' : 'zero'}><b>{n}</b><span>{label}</span><ChevronRight/></a>)}</div></div> : waiting}{nextLessons}</div>
 }

 if (role === 'tutor') {
  const approved = data.applications.some((a) => a.status === 'accepted'), applied = data.applications.length > 0
  const bids = rows.filter((r) => r.offers.some((b) => b.mine) && !isOver(r) && !r.offers.some((b) => b.mine && (b.notSelected || b.declined)))
  const answer = bids.filter((r) => liveAward(r)?.mine), rest = bids.filter((r) => !liveAward(r)?.mine)
  const jobs = rows.filter((r) => r.state === 'open' && !r.offers.some((b) => b.mine))
  return <div className="bf"><div className="bf-head"><div><h1>{hello}</h1>{approved && market && <p className="bf-mute">{market.remaining} / 10 {tr('bids left this month', 'عروض متبقية هذا الشهر')}</p>}</div>{approved && <a className="bf-btn" href="#jobs">{tr('Find jobs', 'ابحث عن طلبات')}</a>}</div>
   {!approved && <div className="bf-card act"><h3>{applied ? tr('We are reviewing your application', 'نراجع طلبك للتدريس') : tr('Apply to teach first', 'قدّم طلب التدريس أولاً')}</h3><div className="bf-next"><span>{tr('You can bid on requests once you are approved.', 'يمكنك تقديم العروض بعد الموافقة.')}</span><a className="bf-btn" href={applied ? '#dashboard/applications' : '#apply'}>{applied ? tr('See my application', 'عرض طلبي') : tr('Apply now', 'قدّم الآن')}</a></div></div>}
   {!market ? waiting : <>
    {answer.length > 0 && <div className="bf-group"><div className="bf-line"><h2>{tr('A family chose you', 'اختارتك أسرة')}</h2></div>{answer.map(card)}</div>}
    {nextLessons}
    {rest.length > 0 && <div className="bf-group"><div className="bf-line"><h2>{tr('My bids', 'عروضي')}</h2><a className="bf-link" href="#jobs/bids">{tr('All my bids', 'كل عروضي')}</a></div>{rest.slice(0, 3).map(card)}</div>}
    {approved && <div className="bf-group"><div className="bf-line"><h2>{tr('New jobs for you', 'طلبات جديدة لك')}</h2>{jobs.length > 3 && <a className="bf-link" href="#jobs">{tr('All', 'الكل')} {jobs.length}</a>}</div>{jobs.length ? jobs.slice(0, 3).map(card) : <p className="bf-mute">{tr('No open request matches your subjects now. We will notify you when one does.', 'لا يوجد طلب يناسب تخصصك الآن. سنخبرك عند توفره.')}</p>}</div>}
   </>}</div>
 }

 const active = rows.filter((r) => !isOver(r)).sort((a, b) => Number(!!bookedBid(a)?.paid) - Number(!!bookedBid(b)?.paid) || stage(b) - stage(a))
 return <div className="bf"><div className="bf-head"><h1>{hello}</h1><div className="bf-line"><a className="bf-link" href="#jobs/new">{tr('Post a request', 'أضف طلباً')}</a><a className="bf-btn" href="#dashboard/tutors">{tr('Book a free assessment', 'احجز تقييماً مجانياً')}</a></div></div>
  {!data.learners.length && <div className="bf-card act"><h3>{tr('Who will be learning?', 'من سيتعلم؟')}</h3><div className="bf-next"><span>{tr('Add the student once, and your requests are filled in for you.', 'أضف الطالب مرة واحدة لتُملأ طلباتك تلقائياً.')}</span><a className="bf-btn" href="#dashboard/family">{tr('Add a student', 'أضف طالباً')}</a></div></div>}
  {!market ? waiting : <div className="bf-group">{active.length > 0 ? <><div className="bf-line"><h2>{tr('My requests', 'طلباتي')}</h2>{rows.length > 3 && <a className="bf-link" href="#jobs">{tr('All', 'الكل')} {rows.length}</a>}</div>{active.slice(0, 3).map(card)}</> : <><h2>{tr('Want to compare prices? Let tutors bid.', 'تريد مقارنة الأسعار؟ دع المعلمين يقدمون عروضهم.')}</h2><HowBidding/></>}</div>}
  {calls && (calls.calls.length > 0 || market && !active.length) && <CallOffer call={calls.calls[0]}/>}
  {nextLessons}</div>
}

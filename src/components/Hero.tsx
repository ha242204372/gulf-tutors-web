import {useEffect, useRef, useState, type ReactNode} from 'react'
import {CalendarCheck, ChevronLeft, ChevronRight, Clock, Mic, Pause, PhoneCall, Play, Users, Video} from 'lucide-react'
import {useApp} from '../context/AppContext'
import './hero.css'

const AUTOPLAY_MS = 8000
/** Slides move by themselves only where a mouse can pause them, and never for people who asked for less motion. */
const canAutoplay = () => matchMedia('(min-width: 861px) and (hover: hover) and (prefers-reduced-motion: no-preference)').matches

type Tr = (en: string, ar: string) => string
type Link = [label: string, href: string]
type Slide = {tab: string; title: [string, string]; text: string; links: [Link, Link]; more?: ReactNode; scene: ReactNode}

/** The home page slider. It opens on bidding; the pictures are examples and are labelled as such. */
export function Hero() {
 const {language} = useApp()
 const ar = language === 'ar'
 const tr: Tr = (en, arabic) => (ar ? arabic : en)
 const slides: Slide[] = [
  {
   tab: tr('Compare bids', 'قارن العروض'),
   title: [tr('Tutors bid.', 'العروض تصلك.'), tr('You choose.', 'وأنت تختار.')],
   text: tr('Post what your child needs. Approved tutors send a price and a plan. The first assessment is free.', 'اكتب ما يحتاجه طفلك. يرسل معلمون معتمدون السعر والخطة. التقييم الأول مجاني.'),
   links: [[tr('Post a request', 'أضف طلباً'), '#jobs/new'], [tr('Browse tutors', 'تصفح المعلمين'), '#tutors']],
   more: <>
    <p className="hero-tutor">{tr('Prefer to talk?', 'تفضل التحدث معنا؟')} <a href="#dashboard/call">{tr('Ask our advisor to call you', 'اطلب اتصالاً من مستشارنا')}</a></p>
    <p className="hero-tutor hero-next">{tr('Are you a tutor?', 'هل أنت معلم؟')} <a href="#apply">{tr('Bid on family requests', 'قدّم عروضك على طلبات الأسر')}</a></p>
   </>,
   scene: <Bids tr={tr} />,
  },
  {
   tab: tr('Free assessment', 'تقييم مجاني'),
   title: [tr('Meet first.', 'قابل المعلم أولاً.'), tr('Pay later.', 'وادفع لاحقاً.')],
   text: tr('Start with a free assessment online, one to one. Pay for the plan only if you want to go on.', 'ابدأ بتقييم مجاني عبر الإنترنت، معلم لطالب واحد. ادفع للخطة فقط إذا رغبت بالمتابعة.'),
   links: [[tr('Choose a tutor', 'اختر معلماً'), '#tutors'], [tr('How it works', 'كيف يعمل'), '#how']],
   scene: <LessonScene tr={tr} />,
  },
  {
   tab: tr('Live courses', 'دورات مباشرة'),
   title: [tr('Exam coming?', 'الاختبار قريب؟'), tr('Team up.', 'لا تذاكر وحدك.')],
   text: tr('Join a live course: one class every week with a tutor and a small number of seats. See the dates and the price before you enrol.', 'انضم إلى دورة مباشرة: حصة كل أسبوع مع معلم وعدد محدود من المقاعد. تعرّف على المواعيد والسعر قبل التسجيل.'),
   links: [[tr('See live courses', 'شاهد الدورات'), '#academy'], [tr('See packages', 'شاهد الباقات'), '#packages']],
   scene: <CourseScene tr={tr} />,
  },
  {
   tab: tr('Talk to an advisor', 'تحدث مع مستشار'),
   title: [tr('You talk.', 'أنت تتكلم.'), tr('We write.', 'ونحن نكتب.')],
   text: tr('Our advisor calls you, listens and writes the request for you. You still choose the tutor.', 'يتصل بك مستشارنا ويستمع إليك ويكتب الطلب عنك. ويبقى اختيار المعلم لك.'),
   links: [[tr('Ask for a call', 'اطلب اتصالاً'), '#dashboard/call'], [tr('Write it myself', 'أكتب الطلب بنفسي'), '#jobs/new']],
   scene: <CallScene tr={tr} />,
  },
 ]
 const count = slides.length
 const track = useRef<HTMLDivElement>(null)
 const settle = useRef(0)
 const moving = useRef(false)
 const [index, setIndex] = useState(0)
 const [playing, setPlaying] = useState(canAutoplay)
 const [held, hold] = useState(false)

 function show(i: number, smooth = true) {
  const el = track.current
  if (!el) return
  const next = (i + count) % count
  setIndex(next)
  moving.current = true
  settled()
  const still = !smooth || matchMedia('(prefers-reduced-motion: reduce)').matches
  // In Arabic the row runs right to left, so its scroll position is negative.
  el.scrollTo({left: (ar ? -1 : 1) * next * el.clientWidth, behavior: still ? 'instant' : 'smooth'})
 }
 /** Once a visitor moves the slides, they stay where the visitor put them. */
 function pick(i: number) {
  setPlaying(false)
  show(i)
 }
 function readIndex() {
  const el = track.current
  if (el) setIndex(Math.round(Math.abs(el.scrollLeft) / el.clientWidth))
 }
 function settled() {
  clearTimeout(settle.current)
  settle.current = window.setTimeout(() => { moving.current = false; readIndex() }, 150)
 }
 function scrolled() {
  // A swipe changes the colours half way. A button has already set the slide it is heading for.
  if (!moving.current) readIndex()
  settled()
 }

 useEffect(() => {
  if (!playing || held) return
  const id = setTimeout(() => show(index + 1), AUTOPLAY_MS)
  return () => clearTimeout(id)
 })
 useEffect(() => {
  // The page direction changes just after this runs, so wait one frame.
  const id = requestAnimationFrame(() => show(index, false))
  return () => { cancelAnimationFrame(id); clearTimeout(settle.current) }
 }, [ar])

 return <section id="top" className="hero-band" data-slide={index + 1} aria-roledescription="carousel" aria-label={tr('What you can do here', 'ما يمكنك فعله هنا')}
  onMouseEnter={() => hold(true)} onMouseLeave={() => hold(false)}
  onFocus={(e) => { if (e.target.matches(':focus-visible')) hold(true) }} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) hold(false) }}>
  <div className="hero-track" ref={track} onScroll={scrolled} onTouchStart={() => setPlaying(false)} onWheel={(e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) setPlaying(false) }} aria-live={playing ? 'off' : 'polite'}>
   {slides.map((s, i) => {
    const Title = i ? 'h2' : 'h1'
    return <div key={i} className="hero" role="group" aria-roledescription="slide" aria-label={`${i + 1} / ${count}`} inert={i !== index}>
     <div>
      <Title className="hero-title">{s.title[0]} <span>{s.title[1]}</span></Title>
      <p className="hero-text">{s.text}</p>
      <div className="hero-cta">{s.links.map(([label, href]) => <a key={href} href={href}>{label}</a>)}</div>
      {s.more}
     </div>
     {s.scene}
    </div>
   })}
  </div>
  <div className="hero-bar">
   <div className="hero-tabs">
    {slides.map((s, i) => <button key={i} type="button" aria-label={s.tab} aria-current={i === index ? 'true' : undefined} onClick={() => pick(i)}><span>{s.tab}</span></button>)}
   </div>
   <div className="hero-moves">
    <button type="button" className="hero-play" onClick={() => setPlaying(!playing)} aria-label={playing ? tr('Pause slides', 'إيقاف الشرائح') : tr('Play slides', 'تشغيل الشرائح')}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
    <button type="button" onClick={() => pick(index - 1)} aria-label={tr('Previous slide', 'الشريحة السابقة')}><ChevronLeft size={20} className="rtl:rotate-180" /></button>
    <button type="button" onClick={() => pick(index + 1)} aria-label={tr('Next slide', 'الشريحة التالية')}><ChevronRight size={20} className="rtl:rotate-180" /></button>
   </div>
  </div>
 </section>
}

function Bids({tr}: {tr: Tr}) {
 const bids = [
  [tr('Tutor A', 'المعلم أ'), tr('9 years teaching', '٩ سنوات خبرة'), '640'],
  [tr('Tutor B', 'المعلم ب'), tr('6 years teaching', '٦ سنوات خبرة'), '580'],
  [tr('Tutor C', 'المعلم ج'), tr('12 years teaching', '١٢ سنة خبرة'), '720'],
 ]
 return <div className="hero-bids">
  <p>{tr('Maths, Grade 10', 'رياضيات، الصف العاشر')}</p>
  <small>{tr('Example: three bids for 8 lessons', 'مثال: ثلاثة عروض لثماني حصص')}</small>
  <ul>{bids.map(([name, note, price]) => <li key={price}><div><strong>{name}</strong><small>{note}</small></div><b dir="ltr">SAR {price}</b></li>)}</ul>
 </div>
}

/** Head and shoulders of a woman in a headscarf, drawn around x = 0 with the chin near y = 0. */
function Woman({headset = false}: {headset?: boolean}) {
 return <g>
  <path className="art-robe" d="M-92 120c0-58 34-88 92-88s92 30 92 88z" />
  <path className="art-scarf" d="M0-104c-42 0-62 32-62 70 0 34-10 52-18 70 26 22 134 22 160 0-8-18-18-36-18-70 0-38-20-70-62-70z" />
  <path className="art-skin" d="M-37-38c0-28 14-42 37-42s37 14 37 42c0 30-16 50-37 50s-37-20-37-50z" />
  <path className="art-line" d="M-21-48q7-5 14 0M7-48q7-5 14 0M-11-12q11 9 22 0" />
  <circle className="art-ink" cx="-14" cy="-36" r="3.6" /><circle className="art-ink" cx="14" cy="-36" r="3.6" />
  <path className="art-fold" d="M-46 22c26 20 62 20 92-4" />
  {headset && <><path className="art-band" d="M-60-40c0-88 120-88 120 0" /><rect className="art-aqua" x="-70" y="-46" width="18" height="36" rx="9" /><rect className="art-aqua" x="52" y="-46" width="18" height="36" rx="9" /><path className="art-mic" d="M-61-12c2 18 14 24 34 24" /><circle className="art-aqua" cx="-26" cy="12" r="6" /></>}
 </g>
}

function LessonScene({tr}: {tr: Tr}) {
 return <div className="hero-panel" role="img" aria-label={tr('Example of an online lesson with a tutor', 'مثال على حصة عبر الإنترنت مع معلمة')}>
  <div className="hero-screen">
   <svg viewBox="0 0 440 250" aria-hidden="true">
    <rect className="art-wall" width="440" height="250" />
    <rect className="art-board" x="26" y="26" width="172" height="120" rx="10" />
    <g className="art-chalk"><path d="M52 126V46M42 116h140" /><path className="art-curve" d="M62 58q44 104 96 0" /></g>
    <g transform="translate(306 138)"><Woman /></g>
   </svg>
   <div className="hero-self"><svg viewBox="0 0 120 90" aria-hidden="true">
    <rect className="art-tint" width="120" height="90" />
    <path className="art-shirt" d="M22 92c0-22 14-32 38-32s38 10 38 32z" /><rect className="art-skin" x="52" y="50" width="16" height="16" rx="7" />
    <circle className="art-skin" cx="60" cy="38" r="19" /><path className="art-ink" d="M40 37c-3-20 9-27 21-27 13 0 22 9 19 27-4-9-9-12-15-13-8 3-18 2-21 4-2 2-3 5-4 9z" />
    <circle className="art-ink" cx="53" cy="40" r="2" /><circle className="art-ink" cx="67" cy="40" r="2" /><path className="art-line" d="M55 47q5 4 10 0" />
   </svg></div>
  </div>
  <div className="hero-call" aria-hidden="true"><span><b>{tr('Free assessment', 'تقييم مجاني')}</b><small>{tr('Example: Maths, Grade 7', 'مثال: رياضيات، الصف السابع')}</small></span><i><Mic size={18} /></i><i><Video size={18} /></i></div>
 </div>
}

function CourseScene({tr}: {tr: Tr}) {
 const weeks = [tr('Algebra', 'الجبر'), tr('Geometry', 'الهندسة'), tr('Statistics', 'الإحصاء'), tr('Practice exam', 'اختبار تجريبي')]
 return <div className="hero-bids">
  <p>{tr('Qudurat maths', 'القدرات: القسم الكمي')}</p>
  <small>{tr('Example: a four-week live course', 'مثال: دورة مباشرة من أربعة أسابيع')}</small>
  <div className="hero-course">
   <div className="hero-facts"><span><CalendarCheck size={18} />{tr('Every week', 'كل أسبوع')}</span><span><Clock size={18} />{tr('60 minutes', '٦٠ دقيقة')}</span><span><Users size={18} />{tr('Small group', 'مجموعة صغيرة')}</span></div>
   <ol>{weeks.map((w, i) => <li key={w}><b>{tr(String(i + 1), '١٢٣٤'[i])}</b>{w}</li>)}</ol>
  </div>
 </div>
}

function CallScene({tr}: {tr: Tr}) {
 return <div className="hero-panel" role="img" aria-label={tr('An advisor with a headset', 'مستشارة ترتدي سماعة')}>
  <div className="hero-screen">
   <svg viewBox="0 0 440 250" aria-hidden="true">
    <rect className="art-wall" width="440" height="250" />
    <rect className="art-tint" x="34" y="40" width="120" height="86" rx="12" /><path className="art-rule" d="M52 66h84M52 84h84M52 102h50" />
    <path className="art-tint" d="M346 60h58a12 12 0 0 1 12 12v34a12 12 0 0 1-12 12h-36l-16 14v-14h-6a12 12 0 0 1-12-12V72a12 12 0 0 1 12-12z" />
    <g className="art-aqua"><circle cx="358" cy="89" r="5" /><circle cx="375" cy="89" r="5" /><circle cx="392" cy="89" r="5" /></g>
    <g transform="translate(236 138)"><Woman headset /></g>
   </svg>
  </div>
  <div className="hero-call" aria-hidden="true"><span><b>{tr('Your advisor', 'مستشارتك')}</b><small>{tr('Writes the request with you', 'تكتب الطلب معك')}</small></span><i className="on"><PhoneCall size={18} /></i></div>
 </div>
}

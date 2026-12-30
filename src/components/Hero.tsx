import {useEffect, useRef, useState, type ReactNode} from 'react'
import {CalendarCheck, Check, ChevronLeft, ChevronRight, Clock, Pause, Play, Users, Video} from 'lucide-react'
import {useApp} from '../context/AppContext'
import {formatMoney} from '../lib/format'
import call from '../assets/hero/call.webp'
import exam from '../assets/hero/exam.webp'
import family from '../assets/hero/family.webp'
import student from '../assets/hero/student.webp'
import tutor from '../assets/hero/tutor.webp'
import './hero.css'

const AUTOPLAY_MS = 8000
/** Slides move by themselves only where a mouse can pause them, and never for people who asked for less motion. */
const canAutoplay = () => matchMedia('(min-width: 861px) and (hover: hover) and (prefers-reduced-motion: no-preference)').matches

type Tr = (en: string, ar: string) => string
type Link = [label: string, href: string]
type Slide = {tab: string; title: [string, string]; text: string; links: [Link, Link]; more?: ReactNode; photo: string; alt: string; card: ReactNode; badge?: ReactNode}

/** The home page slider. Photos are stock pictures (src/assets/hero/README.md), so no one in them is named as our tutor or client. */
export function Hero() {
 const {language, currency} = useApp()
 const ar = language === 'ar'
 const tr: Tr = (en, arabic) => (ar ? arabic : en)
 // Example amounts for each currency, not converted live.
 const amounts = currency === 'AED' ? [630, 570, 710] : [640, 580, 720]
 const bids = [
  [tr('Tutor A', 'المعلم أ'), tr('9 years', '٩ سنوات خبرة')],
  [tr('Tutor B', 'المعلم ب'), tr('6 years', '٦ سنوات خبرة')],
  [tr('Tutor C', 'المعلم ج'), tr('12 years', '١٢ سنة خبرة')],
 ]
 const slides: Slide[] = [
  {
   tab: tr('Vetted tutors', 'معلمون معتمدون'),
   title: [tr('Vetted exam tutors', 'معلمون معتمدون'), tr('for Gulf families.', 'لاختبارات أبنائك.')],
   text: tr('Start with a free assessment. Then follow your child’s progress in a parent report every week.', 'ابدأ بتقييم مجاني، ثم تابع تقدّم طفلك في تقرير أسبوعي للوالدين.'),
   links: [[tr('Get a free assessment', 'احصل على تقييم مجاني'), '#tutors'], [tr('How it works', 'كيف يعمل'), '#how']],
   more: <>
    <p className="hero-tutor">{tr('Prefer to talk?', 'تفضل التحدث معنا؟')} <a href="#dashboard/call">{tr('Ask our advisor to call you', 'اطلب اتصالاً من مستشارنا')}</a></p>
    <p className="hero-tutor hero-next">{tr('Are you a tutor?', 'هل أنت معلم؟')} <a href="#apply">{tr('Bid on family requests', 'قدّم عروضك على طلبات الأسر')}</a></p>
   </>,
   photo: student, alt: tr('A girl with a headset laughing during an online lesson', 'طالبة ترتدي سماعة وتضحك أثناء حصة عبر الإنترنت'),
   card: <Ticks name={tr('Weekly parent report', 'تقرير أسبوعي للوالدين')} note={tr('Example', 'مثال')} items={[tr('2 of 2 lessons attended', 'حضور حصتين من حصتين'), tr('Homework handed in', 'تم تسليم الواجب'), tr('Next week: fractions', 'الأسبوع القادم: الكسور')]} />,
   badge: <div className="hero-verified glass-panel"><i aria-hidden="true"><Check /></i><span><b>{tr('Verified Tutor', 'معلم موثّق')} <small>{tr('Example', 'مثال')}</small></b><span>{tr('ID · Degree · Demo lesson', 'الهوية · الشهادة · حصة تجريبية')}</span></span></div>,
  },
  {
   tab: tr('Compare bids', 'قارن العروض'),
   title: [tr('Tutors bid.', 'العروض تصلك.'), tr('You choose.', 'وأنت تختار.')],
   text: tr('Post what your child needs. Approved tutors send a price and a plan, and you pick the one that fits.', 'اكتب ما يحتاجه طفلك. يرسل معلمون معتمدون السعر والخطة، وتختار الأنسب لك.'),
   links: [[tr('Post a request', 'أضف طلباً'), '#jobs/new'], [tr('Browse tutors', 'تصفح المعلمين'), '#tutors']],
   photo: family, alt: tr('A mother and son looking at a laptop together at home', 'أم وابنها ينظران إلى حاسوب محمول في المنزل'),
   card: <div className="hero-card hero-bids"><b>{tr('Maths, Grade 10', 'رياضيات، الصف العاشر')}</b><small>{tr('Example: bids for 8 lessons', 'مثال: عروض لثماني حصص')}</small>
    <ul>{bids.map(([name, note], i) => <li key={name}><span>{name}<small>{note}</small></span><strong>{formatMoney(amounts[i], currency, language)}</strong></li>)}</ul></div>,
  },
  {
   tab: tr('Free assessment', 'تقييم مجاني'),
   title: [tr('Meet first.', 'قابل المعلم أولاً.'), tr('Pay later.', 'وادفع لاحقاً.')],
   text: tr('Start with a free assessment online, one to one. Pay for the plan only if you want to go on.', 'ابدأ بتقييم مجاني عبر الإنترنت، معلم لطالب واحد. ادفع للخطة فقط إذا رغبت بالمتابعة.'),
   links: [[tr('Choose a tutor', 'اختر معلماً'), '#tutors'], [tr('How it works', 'كيف يعمل'), '#how']],
   photo: tutor, alt: tr('A teacher in a headscarf waving during an online maths lesson', 'معلمة محجبة تلوّح أثناء حصة رياضيات عبر الإنترنت'),
   card: <div className="hero-card hero-line"><Video size={20} /><span><b>{tr('Free assessment', 'تقييم مجاني')}</b><small>{tr('Online, one to one', 'عبر الإنترنت، معلم لطالب واحد')}</small></span></div>,
  },
  {
   tab: tr('Live courses', 'دورات مباشرة'),
   title: [tr('Exam coming?', 'الاختبار قريب؟'), tr('Team up.', 'لا تذاكر وحدك.')],
   text: tr('Join a live course: one class every week with a tutor and a small number of seats. See the dates and the price before you enrol.', 'انضم إلى دورة مباشرة: حصة كل أسبوع مع معلم وعدد محدود من المقاعد. تعرّف على المواعيد والسعر قبل التسجيل.'),
   links: [[tr('See live courses', 'شاهد الدورات'), '#academy'], [tr('See packages', 'شاهد الباقات'), '#packages']],
   photo: exam, alt: tr('A teenager with headphones studying with a book and a laptop', 'طالب يرتدي سماعات ويذاكر من كتاب وحاسوب محمول'),
   card: <div className="hero-card"><b>{tr('Qudurat maths', 'القدرات: القسم الكمي')}</b><small>{tr('Example course', 'مثال على دورة')}</small>
    <ul className="hero-ticks"><li><CalendarCheck size={18} />{tr('Every week', 'كل أسبوع')}</li><li><Clock size={18} />{tr('60 minutes', '٦٠ دقيقة')}</li><li><Users size={18} />{tr('Small group', 'مجموعة صغيرة')}</li></ul></div>,
  },
  {
   tab: tr('Talk to an advisor', 'تحدث مع مستشار'),
   title: [tr('You talk.', 'أنت تتكلم.'), tr('We write.', 'ونحن نكتب.')],
   text: tr('Our advisor calls you, listens and writes the request for you. You still choose the tutor.', 'يتصل بك مستشارنا ويستمع إليك ويكتب الطلب عنك. ويبقى اختيار المعلم لك.'),
   links: [[tr('Ask for a call', 'اطلب اتصالاً'), '#dashboard/call'], [tr('Write it myself', 'أكتب الطلب بنفسي'), '#jobs/new']],
   photo: call, alt: tr('A woman in a headscarf on the phone at home with a laptop', 'سيدة محجبة تتحدث بالهاتف في المنزل ومعها حاسوب محمول'),
   card: <Ticks name={tr('One phone call', 'مكالمة واحدة')} items={[tr('We write your request', 'نكتب طلبك'), tr('Tutors send bids', 'يرسل المعلمون عروضهم'), tr('You choose', 'أنت تختار')]} />,
  },
 ]
 const count = slides.length
 const track = useRef<HTMLDivElement>(null)
 const settle = useRef(0)
 const moving = useRef(false)
 const [index, setIndex] = useState(0)
 const [playing, setPlaying] = useState(canAutoplay)
 const [held, hold] = useState(false)
 // The drifting background and the floating cards rest while the slider is off the screen, and when the visitor presses pause.
 const band = useRef<HTMLElement>(null)
 const [away, leave] = useState(false), [paused, pause] = useState(false)
 useEffect(() => {
  const seen = new IntersectionObserver(([entry]) => leave(!entry.isIntersecting))
  if (band.current) seen.observe(band.current)
  return () => seen.disconnect()
 }, [])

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

 return <section id="top" ref={band} data-spotlight data-rest={away || paused || undefined} className="hero-band" data-slide={index + 1} aria-roledescription="carousel" aria-label={tr('What you can do here', 'ما يمكنك فعله هنا')}
  onMouseEnter={() => hold(true)} onMouseLeave={() => hold(false)}
  onFocus={(e) => { if (e.target.matches(':focus-visible')) hold(true) }} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) hold(false) }}>
  <div className="hero-mesh" aria-hidden="true" />
  <div className="hero-track" ref={track} onScroll={scrolled} onTouchStart={() => setPlaying(false)} onWheel={(e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) setPlaying(false) }} aria-live={playing ? 'off' : 'polite'}>
   {slides.map((s, i) => {
    const Title = i ? 'h2' : 'h1'
    return <div key={i} className="hero" role="group" aria-roledescription="slide" aria-label={`${i + 1} / ${count}`} inert={i !== index}>
     <div>
      <Title className="hero-title">{s.title[0]} <span>{s.title[1]}</span></Title>
      <p className="hero-text">{s.text}</p>
      <div className="hero-cta">{s.links.map(([label, href], n) => <a key={href} href={href} data-magnetic={n ? undefined : true}>{label}</a>)}</div>
      {s.more}
     </div>
     <div className="hero-photo" data-tilt><img src={s.photo} alt={s.alt} width={1280} height={1024} loading={i ? 'lazy' : 'eager'} fetchPriority={i ? 'auto' : 'high'} decoding="async" />{s.badge}{s.card}</div>
    </div>
   })}
  </div>
  <div className="hero-bar">
   <div className="hero-tabs">
    {slides.map((s, i) => <button key={i} type="button" aria-label={s.tab} aria-current={i === index ? 'true' : undefined} onClick={() => pick(i)}><span>{s.tab}</span></button>)}
   </div>
   <div className="hero-moves">
    <button type="button" className="hero-play" onClick={() => { setPlaying(!playing); pause(playing) }} aria-label={playing ? tr('Pause slides', 'إيقاف الشرائح') : tr('Play slides', 'تشغيل الشرائح')}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
    <button type="button" onClick={() => pick(index - 1)} aria-label={tr('Previous slide', 'الشريحة السابقة')}><ChevronLeft size={20} className="rtl:rotate-180" /></button>
    <button type="button" onClick={() => pick(index + 1)} aria-label={tr('Next slide', 'الشريحة التالية')}><ChevronRight size={20} className="rtl:rotate-180" /></button>
   </div>
  </div>
 </section>
}

function Ticks({name, note, items}: {name: string; note?: string; items: string[]}) {
 return <div className="hero-card"><b>{name}</b>{note && <small>{note}</small>}<ul className="hero-ticks">{items.map((x) => <li key={x}><Check size={18} />{x}</li>)}</ul></div>
}

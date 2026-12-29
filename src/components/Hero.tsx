import {useEffect, useState} from 'react'
import {ChevronLeft, ChevronRight, Pause, Play} from 'lucide-react'
import {useApp} from '../context/AppContext'
import {TutorFinder} from './TutorFinder'
import './integrated.css'

// Four audience slides, in order: parents first (main buyers), then students, adult learners and tutors.
const AUTOPLAY_MS = 7000

// Decorative education motifs behind every slide. Drawn as SVG so they follow the theme and need no image files.
function EducationArt() {
 return (
  <svg className="hero-art" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
   <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <g className="hero-float hero-float-a" transform="translate(90 120) rotate(-18)">
     <rect x="0" y="0" width="16" height="120" rx="3" />
     <path d="M0 120 L8 140 L16 120" />
    </g>
    <g className="hero-float hero-float-b" transform="translate(1040 90)">
     <path d="M0 30 Q40 10 80 30 V110 Q40 90 0 110 Z" />
     <path d="M80 30 Q120 10 160 30 V110 Q120 90 80 110" />
    </g>
    <g className="hero-float hero-float-c" transform="translate(980 500)">
     <path d="M0 30 L70 0 L140 30 L70 60 Z" />
     <path d="M32 46 V80 Q70 96 108 80 V46" />
     <path d="M140 30 V64" />
    </g>
    <g className="hero-float hero-float-a" transform="translate(180 520)">
     <ellipse cx="0" cy="0" rx="60" ry="22" />
     <ellipse cx="0" cy="0" rx="60" ry="22" transform="rotate(60)" />
     <ellipse cx="0" cy="0" rx="60" ry="22" transform="rotate(-60)" />
     <circle cx="0" cy="0" r="7" />
    </g>
    <g className="hero-float hero-float-b" transform="translate(560 80)">
     <text x="0" y="0" fontSize="54" fontFamily="serif" stroke="none" fill="currentColor">π</text>
    </g>
    <g className="hero-float hero-float-c" transform="translate(620 600)">
     <circle cx="0" cy="0" r="46" />
     <path d="M-46 0 H46 M0 -46 Q24 0 0 46 Q-24 0 0 -46" />
    </g>
    <g className="hero-float hero-float-a" transform="translate(420 300)">
     <path d="M0 0 L40 -10 L80 0 V60 L40 50 L0 60 Z M40 -10 V50" />
    </g>
   </g>
  </svg>
 )
}

export function Hero() {
 const {language} = useApp()
 const ar = language === 'ar'
 const tr = (en: string, arabic: string) => (ar ? arabic : en)
 const slides = [
  {
   scene: 'parents' as const,
   who: tr('Parents · IGCSE and IB', 'الوالدان · IGCSE وIB'),
   headline: tr('From D to A*: tutors who know your child\'s exam board', 'من D إلى A*: معلمون يعرفون منهج ابنك'),
   cta: [tr('Find a tutor', 'ابحث عن معلم'), '#tutors'],
   second: [tr('Post a need', 'اطلب معلماً'), '#jobs/new'],
  },
  {
   scene: 'students' as const,
   who: tr('Students · Qudurat and Tahsili', 'الطلاب · القدرات والتحصيلي'),
   headline: tr('Raise your Qudurat score with a verified tutor', 'ارفع درجتك في القدرات مع معلم موثّق'),
   cta: [tr('Book a trial', 'احجز تجربة'), '#tutors'],
   second: [tr('See results', 'شاهد النتائج'), '#academy'],
  },
  {
   scene: 'adults' as const,
   who: tr('Adult learners', 'المتعلمون الكبار'),
   headline: tr('Learn on your schedule, one-to-one', 'تعلّم على جدولك، معلم لك وحدك'),
   cta: [tr('Start learning', 'ابدأ التعلم'), '#tutors'],
   second: [tr('Browse subjects', 'تصفح المواد'), '#packages'],
  },
  {
   scene: 'tutors' as const,
   who: tr('Tutors', 'المعلمون'),
   headline: tr('Teach families across Saudi Arabia and the UAE', 'درّس لعائلات في السعودية والإمارات'),
   cta: [tr('Become a tutor', 'كن معلماً'), '#apply'],
   second: [tr('How it works', 'كيف يعمل'), '#safety'],
  },
 ]
 const N = slides.length
 const [index, setIndex] = useState(0)
 const [playing, setPlaying] = useState<boolean>(false)
 const [focused, setFocused] = useState(false)

 // Autoplay is off by default. It runs only when the visitor starts it and no control has focus.
 useEffect(() => {
  if (!playing || focused) return
  const id = setInterval(() => setIndex((i) => (i + 1) % N), AUTOPLAY_MS)
  return () => clearInterval(id)
 }, [playing, focused, N])

 const go = (i: number) => setIndex((i + N) % N)
 const s = slides[index]

 return <section id="top" className="mq-intro hero-full" aria-roledescription="carousel" aria-label={tr('Welcome', 'مرحباً')} onFocus={(e) => { if (e.target.matches(':focus-visible')) setFocused(true) }} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false) }}>
  <EducationArt />
  <div className="hero-stage">
   {slides.map((sl, i) => (
    <div key={i} role="group" aria-roledescription="slide" aria-label={`${i + 1} ${tr('of', 'من')} ${N}`} aria-hidden={i !== index} className={'hero-slide' + (i === index ? ' is-on' : '')}>
     <div className="hero-copy">
      <small>{sl.who}</small>
      {i === 0 ? <h1>{sl.headline}</h1> : <h2>{sl.headline}</h2>}
      <div className="hero-cta">
       <a href={sl.cta[1]} className="hero-primary">{sl.cta[0]}</a>
       <a href={sl.second[1]} className="hero-secondary">{sl.second[0]}</a>
      </div>
     </div>
     <HeroScene scene={sl.scene} tr={tr} active={i === index} />
    </div>
   ))}
  </div>

  <div className="hero-controls" dir="ltr">
   <button type="button" onClick={() => go(index - 1)} aria-label={tr('Previous slide', 'الشريحة السابقة')}><ChevronLeft size={20} /></button>
   <button type="button" onClick={() => setPlaying((p) => !p)} aria-pressed={playing} aria-label={playing ? tr('Pause slides', 'إيقاف الشرائح') : tr('Play slides', 'تشغيل الشرائح')}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
   <button type="button" onClick={() => go(index + 1)} aria-label={tr('Next slide', 'الشريحة التالية')}><ChevronRight size={20} /></button>
   <div className="hero-dots" role="tablist" aria-label={tr('Choose a slide', 'اختر شريحة')}>
    {slides.map((_, i) => <button key={i} type="button" role="tab" aria-selected={i === index} aria-label={`${i + 1}`} onClick={() => go(i)} className={i === index ? 'is-on' : ''} />)}
   </div>
   <span aria-live="polite" className="sr-only">{s.who}</span>
  </div>

  <div className="hero-trust" aria-label={tr('Why families choose us', 'لماذا تختارنا العائلات')}>
   <span>✓ {tr('Verified tutors', 'معلمون موثّقون')}</span>
   <span>✓ {tr('Paid lessons reviewed within 24 hours', 'مراجعة الحصص المدفوعة خلال ٢٤ ساعة')}</span>
   <span>✓ {tr('Saudi Arabia and UAE families', 'عائلات في السعودية والإمارات')}</span>
   <span>✓ {tr('Prices shown before you book', 'الأسعار واضحة قبل الحجز')}</span>
  </div>

  <div className="intro-shell" id="finder"><TutorFinder/></div>
 </section>
}

// The learning-scene card on the right of each slide. Pure CSS motion; reduced-motion turns it off.
function HeroScene({scene, tr, active}: {scene: 'parents' | 'students' | 'adults' | 'tutors'; tr: (en: string, ar: string) => string; active: boolean}) {
 return (
  <div className={`hero-visual hero-visual-${scene}${active ? ' is-live' : ''}`} aria-hidden="true">
   {scene === 'parents' && (
    <div className="hero-card">
     <div className="hero-card-head"><span>{tr('Live lesson', 'حصة مباشرة')}</span><span className="hero-dot-live" /></div>
     <div className="hero-ring-row">
      <svg viewBox="0 0 120 120" className="hero-ring"><circle cx="60" cy="60" r="50" className="hero-ring-track" /><circle cx="60" cy="60" r="50" className="hero-ring-fill" pathLength={100} /></svg>
      <div><strong>{tr('Algebra · Unit 4', 'الجبر · الوحدة 4')}</strong><p>{tr('82% of the unit done', '82% من الوحدة مكتمل')}</p></div>
     </div>
     <div className="hero-board">x² + 5x + 6 = (x + 2)(x + 3)</div>
    </div>
   )}
   {scene === 'students' && (
    <div className="hero-card">
     <div className="hero-card-head"><span>{tr('Qudurat practice', 'تدريب القدرات')}</span><span>{tr('Quant', 'كمي')}</span></div>
     {[
      [tr('Algebra', 'الجبر'), 78],
      [tr('Geometry', 'الهندسة'), 64],
      [tr('Reading', 'الاستيعاب'), 91],
     ].map(([label, value]) => (
      <div key={String(label)} className="hero-bar-row">
       <span>{label}</span>
       <div className="hero-bar"><i style={{['--w' as string]: `${value}%`}} /></div>
       <b>{value}%</b>
      </div>
     ))}
     <span className="hero-chip hero-chip-gold">{tr('Score +12 this month', 'تحسن +12 هذا الشهر')}</span>
    </div>
   )}
   {scene === 'adults' && (
    <div className="hero-card">
     <div className="hero-card-head"><span>{tr('This week', 'هذا الأسبوع')}</span><span>{tr('One-to-one', 'فردي')}</span></div>
     <div className="hero-slots">
      {['Sun 18:00', 'Tue 20:00', 'Thu 19:30'].map((t, i) => <span key={t} className={i === 1 ? 'is-picked' : ''}>{t}</span>)}
     </div>
     <div className="hero-board">{tr('Spanish · Conversation · 60 min', 'إسبانية · محادثة · 60 دقيقة')}</div>
    </div>
   )}
   {scene === 'tutors' && (
    <div className="hero-card">
     <div className="hero-card-head"><span>{tr('New booking', 'حجز جديد')}</span><span className="hero-verified">✓ {tr('Verified', 'موثّق')}</span></div>
     <div className="hero-ring-row">
      <div className="hero-avatar">MA</div>
      <div><strong>{tr('Maths · IGCSE', 'رياضيات · IGCSE')}</strong><p>{tr('Paid in 24 hours', 'الدفع خلال 24 ساعة')}</p></div>
     </div>
     <div className="hero-board">{tr('Earnings this month', 'الأرباح هذا الشهر')} · <b>SAR 4,200</b></div>
    </div>
   )}
   <span className="hero-chip hero-chip-float hero-chip-1">{scene === 'parents' ? tr('Grade 10 Maths', 'رياضيات الصف 10') : scene === 'students' ? tr('Lesson booked', 'تم حجز الحصة') : scene === 'adults' ? tr('Flexible times', 'أوقات مرنة') : tr('Teach from home', 'درّس من منزلك')}</span>
   <span className="hero-chip hero-chip-float hero-chip-2">{scene === 'parents' ? tr('Trial in 24h', 'تجربة خلال 24 ساعة') : scene === 'students' ? tr('Score +12', 'تحسن +12') : scene === 'adults' ? tr('Any level', 'كل المستويات') : tr('Verified tutor', 'معلم موثّق')}</span>
  </div>
 )
}

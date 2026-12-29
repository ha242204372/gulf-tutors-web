import {useEffect, useState} from 'react'
import {ChevronLeft, ChevronRight, Pause, Play} from 'lucide-react'
import {useApp} from '../context/AppContext'
import './integrated.css'

// One slide per side of the market: families post, tutors bid.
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
   scene: 'families' as const,
   who: tr('For families', 'للأسر'),
   headline: tr('Tutors bid. You choose.', 'المعلمون يقدمون العروض وأنت تختار.'),
   text: tr('Post what your child needs. Approved tutors send a price and a plan. The first assessment is free.', 'اكتب ما يحتاجه طفلك. يرسل معلمون معتمدون السعر والخطة. التقييم الأول مجاني.'),
   cta: [tr('Post a request', 'أضف طلباً'), '#jobs/new'],
   second: [tr('Browse tutors', 'تصفح المعلمين'), '#tutors'],
  },
  {
   scene: 'tutors' as const,
   who: tr('For tutors', 'للمعلمين'),
   headline: tr('Bid on families looking for you', 'قدّم عروضك لأسر تبحث عنك'),
   text: tr('See requests that match your subjects and set your own price. Ten free bids every month.', 'شاهد الطلبات المناسبة لتخصصك وحدد سعرك. عشرة عروض مجانية كل شهر.'),
   cta: [tr('Teach with us', 'درّس معنا'), '#apply'],
   second: [tr('How it works', 'كيف يعمل'), '#how'],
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
      <p className="hero-text">{sl.text}</p>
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
   <span>✓ {tr('Free first assessment', 'تقييم أول مجاني')}</span>
   <span>✓ {tr('Saudi Arabia and UAE families', 'عائلات في السعودية والإمارات')}</span>
   <span>✓ {tr('Prices shown before you book', 'الأسعار واضحة قبل الحجز')}</span>
  </div>

 </section>
}

// An example of what each side sees. It is an illustration, so it is hidden from screen readers.
function HeroScene({scene, tr, active}: {scene: 'families' | 'tutors'; tr: (en: string, ar: string) => string; active: boolean}) {
 const rows = scene === 'families'
  ? [[tr('Tutor A', 'المعلم أ'), tr('9 years', '٩ سنوات'), 'SAR 640'], [tr('Tutor B', 'المعلم ب'), tr('6 years', '٦ سنوات'), 'SAR 580'], [tr('Tutor C', 'المعلم ج'), tr('12 years', '١٢ سنة'), 'SAR 720']]
  : [[tr('Maths · Grade 10', 'رياضيات · الصف ١٠'), tr('8 lessons', '٨ حصص'), 'SAR 700'], [tr('Physics · Grade 11', 'فيزياء · الصف ١١'), tr('12 lessons', '١٢ حصة'), 'SAR 1,100'], [tr('Qudurat · Quant', 'القدرات · كمي'), tr('8 lessons', '٨ حصص'), 'SAR 760']]
 return (
  <div className={`hero-visual${active ? ' is-live' : ''}`} aria-hidden="true">
   <div className="hero-card">
    <div className="hero-card-head"><span>{scene === 'families' ? tr('Bids on your request', 'عروض على طلبك') : tr('Jobs for you', 'طلبات لك')}</span><span>{tr('Example', 'مثال')}</span></div>
    {rows.map(([name, note, price], i) => <div key={name} className={'hero-bid' + (i === 0 ? ' is-picked' : '')}><div><strong>{name}</strong><small>{note}</small></div><b dir="ltr">{price}</b><span>{i === 0 ? (scene === 'families' ? tr('Choose', 'اختر') : tr('Bid', 'قدّم')) : ''}</span></div>)}
   </div>
  </div>
 )
}

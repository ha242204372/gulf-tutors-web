import {useEffect, useState} from 'react'
import {ChevronLeft, ChevronRight, Pause, Play} from 'lucide-react'
import {useApp} from '../context/AppContext'
import {TutorFinder} from './TutorFinder'
import './integrated.css'

// Four audience slides, in order: parents first (main buyers), then students, adult learners and tutors.
const AUTOPLAY_MS = 7000

export function Hero() {
 const {language} = useApp()
 const ar = language === 'ar'
 const tr = (en: string, arabic: string) => (ar ? arabic : en)
 const slides = [
  {who: tr('Parents · IGCSE and IB', 'الوالدان · IGCSE وIB'), headline: tr('From D to A*: tutors who know your child\'s exam board', 'من D إلى A*: معلمون يعرفون منهج ابنك'), cta: [tr('Find a tutor', 'ابحث عن معلم'), '#tutors'], second: [tr('Post a need', 'اطلب معلماً'), '#jobs/new']},
  {who: tr('Students · Qudurat and Tahsili', 'الطلاب · القدرات والتحصيلي'), headline: tr('Raise your Qudurat score with a verified tutor', 'ارفع درجتك في القدرات مع معلم موثّق'), cta: [tr('Book a trial', 'احجز تجربة'), '#tutors'], second: [tr('See results', 'شاهد النتائج'), '#academy']},
  {who: tr('Adult learners', 'المتعلمون الكبار'), headline: tr('Learn on your schedule, one-to-one', 'تعلّم على جدولك، معلم لك وحدك'), cta: [tr('Start learning', 'ابدأ التعلم'), '#tutors'], second: [tr('Browse subjects', 'تصفح المواد'), '#packages']},
  {who: tr('Tutors', 'المعلمون'), headline: tr('Teach families across Saudi Arabia and the UAE', 'درّس لعائلات في السعودية والإمارات'), cta: [tr('Become a tutor', 'كن معلماً'), '#apply'], second: [tr('How it works', 'كيف يعمل'), '#safety']},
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

 return <section id="top" className="mq-intro hero-full" aria-roledescription="carousel" aria-label={tr('Welcome', 'مرحباً')} onFocus={(e) => { if (e.target.matches(':focus-visible')) setFocused(true) }} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocused(false) }}>
  <div className="hero-stage">
   {slides.map((sl, i) => (
    <div key={i} role="group" aria-roledescription="slide" aria-label={`${i + 1} ${tr('of', 'من')} ${N}`} aria-hidden={i !== index} className={'hero-slide' + (i === index ? ' is-on' : '')}>
     <small>{sl.who}</small>
     {i === 0 ? <h1>{sl.headline}</h1> : <h2>{sl.headline}</h2>}
     <div className="hero-cta">
      <a href={sl.cta[1]} className="hero-primary">{sl.cta[0]}</a>
      <a href={sl.second[1]} className="hero-secondary">{sl.second[0]}</a>
     </div>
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

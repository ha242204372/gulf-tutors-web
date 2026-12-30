import {useEffect, useState} from 'react'
import {useApp} from '../context/AppContext'
import type {Tutor} from '../data/tutors'
import pages from '../config/landingPages.json'
import {AssessmentModal} from './AssessmentModal'
import {Bootcamp} from './Bootcamp'
import {Pricing} from './Pricing'
import {TrustSafety} from './TrustSafety'
import {ReportProof} from './ReportProof'
import {TrustBar} from './TrustBar'
import {TutorFinder} from './TutorFinder'
import {TutorGrid} from './TutorGrid'
import type {LocalCurrency} from '../lib/format'

export type LandingPageData = (typeof pages)[number] & {country?: string; curriculum?: string; subject?: string; local?: string; from?: string}

/** A country or exam page. All of its words come from src/config/landingPages.json. */
export function LandingPage({page}: {page: LandingPageData}) {
 const {language, t, setFinder} = useApp(), ar = language === 'ar'
 const [open, setOpen] = useState(false), [tutor, choose] = useState<Tutor | null>(null)
 const book = (chosen?: Tutor) => { choose(chosen ?? null); setOpen(true) }
 // The tutor list below starts on this page's exam, and leaves the page with the filter cleared.
 useEffect(() => {
  setFinder({curriculum: page.curriculum || '', subject: page.subject || '', grade: '', from: page.from || ''})
  return () => setFinder({curriculum: '', subject: '', from: ''})
 }, [page.path])
 const others = pages.filter((p) => p.path !== page.path)
 const h2 = 'text-3xl font-bold tracking-tight text-[var(--vz-text)]'
 return <main>
  <section data-spotlight className="bg-[var(--vz-accent)] text-[var(--vz-accent-text)]">
   <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
    <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl sm:leading-tight">{page.h1[language]}</h1>
    <p className="mt-5 max-w-2xl text-lg leading-8">{page.intro[language]}</p>
    <div className="mt-8 flex flex-wrap gap-3">
     <button type="button" data-magnetic onClick={() => book()} className="min-h-12 rounded-xl bg-[var(--vz-pop)] px-6 font-semibold text-[var(--vz-pop-text)] hover:bg-[var(--vz-pop-hover)]">{t.tutors.book}</button>
     <button type="button" onClick={() => document.getElementById('packages')?.scrollIntoView()} className="min-h-12 rounded-xl border border-current px-6 font-semibold">{ar ? 'عرض الأسعار' : 'See prices'}</button>
     {(page.curriculum === 'igcse' || page.curriculum === 'qudurat') && page.subject !== 'tahsili' && <a href={'/level-check?track=' + page.curriculum} className="inline-flex min-h-12 items-center px-2 font-semibold underline underline-offset-4">{t.check.cta}</a>}
     {page.from && <a href="/#apply" className="inline-flex min-h-12 items-center px-2 font-semibold underline underline-offset-4">{ar ? 'هل أنت معلّم في باكستان؟ قدّم معنا' : 'A tutor in Pakistan? Apply to teach'}</a>}
    </div>
   </div>
  </section>
  <TrustBar />
  <section data-reveal className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-3">
   {page.points.map((p) => <div key={p.title.en} className="border-t-4 border-[var(--vz-highlight)] pt-4"><h2 className="text-xl font-semibold text-[var(--vz-text)]">{p.title[language]}</h2><p className="mt-2 leading-7 text-[var(--vz-text-2)]">{p.body[language]}</p></div>)}
  </section>
  <div data-reveal className="mx-auto max-w-6xl px-4 sm:px-6"><TutorFinder /></div>
  <TutorGrid onBook={book} />
  <Pricing onBook={() => book()} local={page.local as LocalCurrency | undefined} />
  <div className="h-16" />
  <Bootcamp onBook={() => book()} exams={page.exams as Parameters<typeof Bootcamp>[0]['exams']} />
  <ReportProof onBook={() => book()} />
  <TrustSafety />
  <section data-reveal className="mx-auto max-w-3xl px-4 pb-16 sm:px-6">
   <h2 className={h2}>{ar ? 'أسئلة أولياء الأمور' : 'Questions parents ask'}</h2>
   <dl className="mt-6">{page.faq.map((f) => <div key={f.q.en} className="border-t border-[var(--vz-border)] py-5"><dt className="text-lg font-semibold text-[var(--vz-text)]">{f.q[language]}</dt><dd className="mt-2 leading-7 text-[var(--vz-text-2)]">{f.a[language]}</dd></div>)}</dl>
   <nav className="mt-6" aria-label={ar ? 'صفحات أخرى' : 'Other pages'}><ul className="flex flex-wrap gap-x-5">{others.map((p) => <li key={p.path}><a className="inline-flex min-h-11 items-center font-semibold text-[var(--vz-accent-2)] underline underline-offset-4" href={p.path}>{pageName(p.path, ar)}</a></li>)}</ul></nav>
  </section>
  <AssessmentModal open={open} tutor={tutor} onClose={() => { setOpen(false); choose(null) }} />
 </main>
}

const names: Record<string, [string, string]> = {
 '/ksa': ['Saudi Arabia', 'السعودية'], '/uae': ['UAE', 'الإمارات'], '/qatar': ['Qatar', 'قطر'], '/kuwait': ['Kuwait', 'الكويت'], '/oman': ['Oman', 'عُمان'], '/bahrain': ['Bahrain', 'البحرين'],
 '/igcse-tutors': ['IGCSE tutors', 'معلّمو IGCSE'], '/ib-tutors': ['IB tutors', 'معلّمو IB'], '/qudurat-tutors': ['Qudurat tutors', 'معلّمو القدرات'], '/tahsili-tutors': ['Tahsili tutors', 'معلّمو التحصيلي'], '/pakistani-tutors': ['Tutors from Pakistan', 'معلّمون من باكستان'], '/mock-bootcamp': ['Mock Bootcamp', 'معسكر النماذج'],
}
/** Short link text for a page, used here and in the footer. */
export const pageName = (path: string, ar: boolean) => names[path]?.[ar ? 1 : 0] ?? path

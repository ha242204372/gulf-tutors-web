import {useApp} from '../context/AppContext'
import './bidflow.css'

/** Free assessment, tutor, lessons, weekly report. Asking tutors for bids is offered below as the second way in. */
export function HowItWorks() {
 const {t} = useApp()
 return <section data-reveal id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
  <h2 className="text-3xl font-bold tracking-tight text-[var(--vz-text)]">{t.how.heading}</h2>
  <ol className="bf-how">{t.how.steps.map((s) => <li key={s.title}><b>{s.title}</b><p>{s.body}</p></li>)}</ol>
  <p className="mt-6 text-[var(--vz-text-2)]"><b className="text-[var(--vz-text)]">{t.how.bidTitle}</b> {t.how.bidBody} <a className="inline-flex min-h-11 items-center font-bold text-[var(--vz-accent-2)] underline underline-offset-4" href="#jobs/new">{t.how.bidCta}</a></p>
 </section>
}

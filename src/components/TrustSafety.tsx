import {Check} from 'lucide-react'
import {useApp} from '../context/AppContext'
import {vettingSteps} from '../data/tutors'
import {WeeklyExample} from './WeeklyReport'

/** Promises a parent can check in the product: the ticks on a profile, the replace and refund rules, the female filter and the report. */
export function TrustSafety() {
 const {t, setFinder} = useApp()
 const card = 'rounded-[20px] border border-[var(--vz-border)] bg-[var(--vz-surface)] p-6'
 const title = 'text-xl font-semibold text-[var(--vz-text)]', text = 'mt-2 text-[15px] leading-7 text-[var(--vz-text-2)]'
 const tick = <span aria-hidden="true" className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--vz-highlight)] text-[var(--vz-highlight-text)]"><Check className="h-4 w-4" /></span>
 return <section id="safety" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
  <h2 className="text-3xl font-bold tracking-tight text-[var(--vz-text)]">{t.trust.heading}</h2>
  <p className="mt-3 text-[var(--vz-text-2)]">{t.trust.sub}</p>
  <div className="mt-10 grid items-start gap-5 lg:grid-cols-2">
   <div className="grid gap-5">
    <article className={card}>
     <h3 className={title}>{t.trust.checksTitle}</h3><p className={text}>{t.trust.checksBody}</p>
     <ul className="mt-5 grid gap-4 sm:grid-cols-2">{vettingSteps.map((k) => <li key={k} className="flex gap-3">{tick}<div><b className="text-[var(--vz-text)]">{t.vetting.steps[k].title}</b><p className="text-sm leading-6 text-[var(--vz-text-2)]">{t.vetting.steps[k].body}</p></div></li>)}</ul>
    </article>
    <article className={card}>
     <h3 className={title}>{t.trust.guaranteeTitle}</h3>
     <ul className="mt-4 grid gap-3">{t.trust.guarantee.map((line) => <li key={line} className="flex gap-3 text-[15px] leading-7 text-[var(--vz-text)]">{tick}<span>{line}</span></li>)}</ul>
    </article>
   </div>
   <div className="grid gap-5">
    <article className="rounded-[20px] bg-[var(--vz-highlight-soft)] p-6">
     <h3 className={title}>{t.trust.reportTitle}</h3><p className="mb-5 mt-2 text-[15px] leading-7 text-[var(--vz-text)]">{t.trust.reportBody}</p>
     <WeeklyExample />
    </article>
    <article className={card}>
     <h3 className={title}>{t.trust.femaleTitle}</h3><p className={text}>{t.trust.femaleBody}</p>
     <button type="button" className="mt-4 min-h-11 rounded-xl bg-[var(--vz-accent)] px-5 font-semibold text-[var(--vz-accent-text)] hover:bg-[var(--vz-accent-hover)]" onClick={() => { setFinder({femaleOnly: true}); document.getElementById('tutors')?.scrollIntoView({behavior: 'smooth'}) }}>{t.trust.femaleCta}</button>
    </article>
   </div>
  </div>
 </section>
}

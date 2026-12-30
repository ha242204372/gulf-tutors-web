import {Check} from 'lucide-react'
import {useApp} from '../context/AppContext'
import {WeeklyExample} from './WeeklyReport'

/** The weekly report as the main proof: what is in it, next to an example of the real screen. */
export function ReportProof({onBook}: {onBook: () => void}) {
 const {t} = useApp()
 return <section data-reveal id="report" className="scroll-mt-20 bg-[var(--vz-highlight-soft)] py-16">
  <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
   <div>
    <h2 className="text-3xl font-bold leading-tight tracking-tight text-[var(--vz-text)] sm:text-4xl sm:leading-tight">{t.trust.reportTitle}</h2>
    <p className="mt-4 max-w-lg text-lg leading-8 text-[var(--vz-text)]">{t.trust.reportBody}</p>
    <ul className="mt-6 grid gap-3">{t.trust.reportPoints.map((p) => <li key={p} className="flex gap-3 leading-7 text-[var(--vz-text)]"><span aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--vz-highlight)] text-[var(--vz-highlight-text)]"><Check className="h-4 w-4" /></span>{p}</li>)}</ul>
    <button type="button" onClick={onBook} className="mt-8 min-h-12 rounded-xl bg-[var(--vz-pop)] px-6 font-semibold text-[var(--vz-pop-text)] hover:bg-[var(--vz-pop-hover)]">{t.pricing.cta}</button>
   </div>
   <div className="card-shadow rounded-[20px]"><WeeklyExample /></div>
  </div>
 </section>
}

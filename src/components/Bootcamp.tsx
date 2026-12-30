import {useApp} from '../context/AppContext'
import {formatMoney} from '../lib/format'

type Exam = 'igcse' | 'ib' | 'cbse' | 'american' | 'qudurat'
// First month of each exam season. Exam boards publish the exact days, so only the month is shown here.
const seasons: Record<Exam, [name: [string, string], months: number[]]> = {
 igcse: [['Cambridge and Edexcel IGCSE and A Level', 'IGCSE و A Level'], [5, 10]],
 ib: [['IB Diploma', 'دبلوم البكالوريا الدولية IB'], [5, 11]],
 cbse: [['CBSE board exams, classes 10 and 12', 'اختبارات CBSE للصفين 10 و12'], [2]],
 american: [['AP exams', 'اختبارات AP'], [5]],
 qudurat: [['Qudurat and Tahsili', 'القدرات والتحصيلي'], []],
}

/** The seasonal practice-exam package, with the next exam month worked out from today's date. */
export function Bootcamp({onBook, exams = ['qudurat', 'igcse', 'cbse', 'ib']}: {onBook: () => void; exams?: Exam[]}) {
 const {t, currency, language} = useApp(), ar = language === 'ar'
 const plan = t.pricing.plans.find((p) => p.id === 'bootcamp')!
 const today = new Date()
 const next = (months: number[]) => {
  if (!months.length) return ar ? 'حسب موعد حجزك لدى قياس' : 'On the date you book with Qiyas'
  const month = months.find((m) => m > today.getMonth() + 1), year = today.getFullYear() + (month ? 0 : 1)
  return new Date(Date.UTC(year, (month ?? months[0]) - 1, 15)).toLocaleDateString(ar ? 'ar-EG' : 'en-GB', {month: 'long', year: 'numeric', timeZone: 'UTC'})
 }
 return <section data-reveal id="bootcamp" className="scroll-mt-20 px-4 pb-16 sm:px-6">
  <div data-spotlight className="mx-auto grid max-w-6xl gap-8 rounded-[2rem] bg-[var(--vz-accent)] p-6 text-[var(--vz-accent-text)] sm:p-10 lg:grid-cols-2">
   <div>
    <h2 className="text-3xl font-bold tracking-tight">{t.bootcamp.heading}</h2>
    <p className="mt-3 max-w-md leading-7">{t.bootcamp.body}</p>
    <ul className="mt-5 grid gap-2 text-[15px]">{plan.points.map((p) => <li key={p} className="flex gap-2"><span aria-hidden="true" className="text-[var(--vz-highlight)]">✓</span>{p}</li>)}</ul>
    <p className="mt-6 text-3xl font-extrabold">{formatMoney(currency === 'SAR' ? plan.sar : plan.aed, currency, language)}<small className="ms-3 text-sm font-normal">{t.bootcamp.sessions}</small></p>
    <button type="button" onClick={onBook} className="mt-5 min-h-12 rounded-xl bg-[var(--vz-pop)] px-6 font-semibold text-[var(--vz-pop-text)] hover:bg-[var(--vz-pop-hover)]">{t.bootcamp.cta}</button>
    <a href="/level-check" className="mt-3 inline-flex min-h-11 items-center font-semibold underline underline-offset-4 sm:ms-4">{t.check.cta}</a>
   </div>
   <div className="rounded-[20px] bg-[var(--vz-surface)] p-6 text-[var(--vz-text)]">
    <h3 className="text-lg font-semibold">{t.bootcamp.season}</h3>
    <dl className="mt-3">{exams.map((id) => <div key={id} className="flex flex-wrap justify-between gap-x-4 border-t border-[var(--vz-border)] py-3 first:border-0"><dt>{seasons[id][0][ar ? 1 : 0]}</dt><dd className="font-bold">{next(seasons[id][1])}</dd></div>)}</dl>
   </div>
  </div>
 </section>
}

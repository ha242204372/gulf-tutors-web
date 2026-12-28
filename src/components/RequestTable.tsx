import type {RequestRow} from './Market'

// Requests as a table: who, what, when and where it stands. Phones scroll the table sideways.
export function RequestTable({rows, tr, subject, learnerName, curriculumName, zone = 'Riyadh', language}: {
 rows: RequestRow[]
 tr: (en: string, ar: string) => string
 subject: (r: RequestRow) => string
 learnerName: (id?: string) => string
 curriculumName: (r: RequestRow) => string
 zone?: string
 language: string
}) {
 const status = (r: RequestRow) => {
  if (r.state === 'matched') return {label: tr('Assessment booked', 'تم حجز التقييم'), cls: 'bg-emerald-100 text-emerald-800'}
  if (r.state === 'open') return {label: tr('Open', 'متاح'), cls: 'bg-sky-100 text-sky-800'}
  if (r.state === 'closed') return {label: tr('Closed', 'مغلق'), cls: 'bg-slate-200 text-slate-700'}
  return {label: tr('Awaiting review', 'بانتظار المراجعة'), cls: 'bg-amber-100 text-amber-800'}
 }
 const goal = (g: string) => ({exam: tr('Exam preparation', 'الاستعداد للاختبار'), revision: tr('Mock exam review', 'مراجعة الاختبار التجريبي'), foundation: tr('Build foundations', 'تأسيس المهارات')} as Record<string, string>)[g] ?? g
 const when = (iso: string) => new Date(iso).toLocaleString(language === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB', {timeZone: 'Asia/' + zone, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'})
 const sorted = [...rows].sort((a, b) => Date.parse(a.first_slot) - Date.parse(b.first_slot))
 const head = ['Request', 'Student', 'First lesson', 'Lessons', 'Purpose', 'Offers', 'Status', ''].map((h) => {
  const ar = {Request: 'الطلب', Student: 'الطالب', 'First lesson': 'أول حصة', Lessons: 'الحصص', Purpose: 'الهدف', Offers: 'العروض', Status: 'الحالة', '': ''} as Record<string, string>
  return language === 'ar' ? ar[h] : h
 })
 return <div className="overflow-x-auto rounded-2xl border border-[var(--vz-border)] bg-[var(--vz-surface)]">
  <table className="w-full min-w-[760px] border-collapse text-sm">
   <thead className="bg-[var(--vz-surface-2)] text-start text-xs uppercase tracking-wider text-[var(--vz-text-2)]">
    <tr>{head.map((h) => <th key={h} scope="col" className="px-4 py-3 text-start font-bold">{h}</th>)}</tr>
   </thead>
   <tbody>
    {sorted.map((r) => {
     const s = status(r)
     return <tr key={r.id} className="border-t border-[var(--vz-border)] hover:bg-[var(--vz-surface-2)]">
      <td className="px-4 py-3">
       <div className="font-semibold text-[var(--vz-text)]">{subject(r)}</div>
       <div className="text-xs text-[var(--vz-text-2)]">{curriculumName(r)}{r.board ? ' · ' + r.board : ''} · {r.grade}</div>
      </td>
      <td className="px-4 py-3 text-[var(--vz-text)]">{learnerName(r.learner_id)}{r.city ? <div className="text-xs text-[var(--vz-text-2)]">{r.city}</div> : null}</td>
      <td className="whitespace-nowrap px-4 py-3 text-[var(--vz-text)] tabular-nums">{when(r.first_slot)}</td>
      <td className="px-4 py-3 text-[var(--vz-text)] tabular-nums">{r.sessions}</td>
      <td className="px-4 py-3 text-[var(--vz-text)]">{goal(r.goal)}</td>
      <td className="px-4 py-3 text-[var(--vz-text)] tabular-nums">{r.offers.length}</td>
      <td className="px-4 py-3"><span className={'inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ' + s.cls}>{s.label}</span></td>
      <td className="px-4 py-3 text-end"><a href={'#jobs/' + r.id} className="inline-flex min-h-9 items-center rounded-full bg-[var(--vz-accent)] px-4 text-xs font-bold text-[var(--vz-accent-text)] hover:bg-[var(--vz-accent-hover)]">{tr('Review', 'مراجعة')}</a></td>
     </tr>
    })}
   </tbody>
  </table>
 </div>
}

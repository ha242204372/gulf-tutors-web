import {Fragment, useState} from 'react'
import type {RequestRow} from './Market'

type Act=(body: object) => void

// Requests as a table: who, what, when and where it stands. Phones scroll the table sideways.
export function RequestTable({rows, tr, subject, learnerName, curriculumName, zone = 'Riyadh', language, role, act}: {
 role: string
 act?: Act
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
 const [open, setOpen] = useState<string | null>(null)
 const sorted = [...rows].sort((a, b) => Date.parse(a.first_slot) - Date.parse(b.first_slot))
 const money = (n: number, cur: string) => cur + ' ' + Number(n).toLocaleString('en-GB')
 const isAdmin = role === 'admin'
 const isParent = role === 'parent'
 const head = ['Request', 'Student', 'First lesson', 'Lessons', 'Purpose', 'Offers', 'Status', 'Actions'].map((h) => {
  const ar = {Request: 'الطلب', Student: 'الطالب', 'First lesson': 'أول حصة', Lessons: 'الحصص', Purpose: 'الهدف', Offers: 'العروض', Status: 'الحالة', Actions: 'الإجراءات'} as Record<string, string>
  return language === 'ar' ? ar[h] : h
 })
 return <div className="overflow-x-auto rounded-2xl border border-[var(--vz-border)] bg-[var(--vz-surface)]">
  <table className="w-full min-w-[820px] border-collapse text-sm">
   <thead className="bg-[var(--vz-surface-2)] text-start text-xs uppercase tracking-wider text-[var(--vz-text-2)]">
    <tr>{head.map((h) => <th key={h} scope="col" className={'px-3 py-2.5 text-start font-bold' + (h === head[head.length - 1] || h === 'Actions' || h === 'الإجراءات' ? ' sticky end-0 bg-[var(--vz-surface-2)]' : '')}>{h}</th>)}</tr>
   </thead>
   <tbody>
    {sorted.map((r) => {
     const s = status(r)
     return <Fragment key={r.id}>
     <tr className="border-t border-[var(--vz-border)] hover:bg-[var(--vz-surface-2)]">
      <td className="px-3 py-2.5">
       <div className="font-semibold text-[var(--vz-text)]">{subject(r)}</div>
       <div className="text-xs text-[var(--vz-text-2)]">{curriculumName(r)}{r.board ? ' · ' + r.board : ''} · {r.grade}</div>
      </td>
      <td className="px-3 py-2.5 text-[var(--vz-text)]">{learnerName(r.learner_id)}{r.city ? <div className="text-xs text-[var(--vz-text-2)]">{r.city}</div> : null}</td>
      <td className="whitespace-nowrap px-3 py-2.5 text-[var(--vz-text)] tabular-nums">{when(r.first_slot)}</td>
      <td className="px-3 py-2.5 text-[var(--vz-text)] tabular-nums">{r.sessions}</td>
      <td className="px-3 py-2.5 text-[var(--vz-text)]">{goal(r.goal)}</td>
      <td className="px-3 py-2.5 text-[var(--vz-text)] tabular-nums">{r.offers.length}</td>
      <td className="px-3 py-2.5"><span className={'inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ' + s.cls}>{s.label}</span></td>
      <td className="sticky end-0 whitespace-nowrap bg-[var(--vz-surface)] px-3 py-2.5 shadow-[-8px_0_12px_-10px_rgba(20,33,61,.25)]">
       <div className="flex flex-nowrap items-center justify-end gap-2">
        {r.offers.length > 0 && <button type="button" onClick={() => setOpen(open === r.id ? null : r.id)} aria-expanded={open === r.id} className="min-h-9 rounded-full border border-[var(--vz-border-strong)] px-3 text-xs font-bold text-[var(--vz-text)] hover:bg-[var(--vz-surface-2)]">{tr('Bids', 'العروض')} {r.offers.length}</button>}
        {isAdmin && r.state === 'pending' && act && <button type="button" onClick={() => { if (confirm(tr('Publish this request to tutors?', 'نشر هذا الطلب للمعلمين؟'))) act({action: 'publish', id: r.id}) }} className="min-h-9 rounded-full bg-[var(--vz-highlight)] px-3 text-xs font-bold text-[var(--vz-highlight-text)]">{tr('Publish', 'نشر')}</button>}
        {isAdmin && r.state === 'open' && act && <button type="button" onClick={() => act({action: 'close', id: r.id})} className="min-h-9 rounded-full border border-[var(--vz-border-strong)] px-3 text-xs font-bold text-[var(--vz-text)] hover:bg-[var(--vz-surface-2)]">{tr('Close', 'إغلاق')}</button>}
        <a href={'#jobs/' + r.id} className="inline-flex min-h-9 items-center rounded-full bg-[var(--vz-accent)] px-4 text-xs font-bold text-[var(--vz-accent-text)] hover:bg-[var(--vz-accent-hover)]">{tr('Review', 'مراجعة')}</a>
       </div>
      </td>
     </tr>
     {open === r.id && <tr className="border-t border-[var(--vz-border)] bg-[var(--vz-surface-2)]">
      <td colSpan={8} className="px-3 py-2.5">
       {r.offers.length === 0 && <p className="text-sm text-[var(--vz-text-2)]">{tr('No offers yet.', 'لا توجد عروض بعد.')}</p>}
       <ul className="grid gap-2">
        {r.offers.map((o) => <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--vz-surface)] px-3 py-2 text-sm">
         <span className="min-w-0">
          <b className="text-[var(--vz-text)]">{o.name}</b>
          <span className="ms-2 text-[var(--vz-text-2)]">{money(o.amount, r.currency)} {tr('per month', 'شهرياً')}{o.rating ? ' · ★ ' + o.rating : ''}</span>
         </span>
         <span className="flex flex-wrap gap-2">
          {o.booked && <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">{tr('Booked', 'محجوز')}</span>}
          {o.shortlisted && !o.booked && <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-semibold text-sky-800">{tr('Shortlisted', 'مختار')}</span>}
          {isParent && act && !o.booked && <button type="button" onClick={() => act({action: 'shortlist', id: r.id, offer: o.id})} className="min-h-8 rounded-full border border-[var(--vz-border-strong)] px-3 text-xs font-bold text-[var(--vz-text)]">{o.shortlisted ? tr('Remove', 'إزالة') : tr('Shortlist', 'اختيار')}</button>}
          {isParent && act && o.shortlisted && !o.booked && <button type="button" onClick={() => act({action: 'book', id: r.id, offer: o.id})} className="min-h-8 rounded-full bg-[var(--vz-accent)] px-3 text-xs font-bold text-[var(--vz-accent-text)]">{tr('Book', 'حجز')}</button>}
         </span>
        </li>)}
       </ul>
      </td>
     </tr>}
     </Fragment>
    })}
   </tbody>
  </table>
 </div>
}

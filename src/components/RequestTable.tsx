import {Fragment, useEffect, useState} from 'react'
import {X} from 'lucide-react'
import type {RequestRow} from './Market'
import {isStale} from '../lib/bidFlow'
import {curricula, subjectsByCurriculum} from '../data/tutors'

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
  if (isStale(r)) return {label: tr('Lesson time passed', 'انتهى وقت الحصة'), cls: 'bg-amber-100 text-amber-800'}
  if (r.state === 'open') return r.reach === 0 && !r.offers.length ? {label: tr('Published, no tutor for this', 'منشور، لا يوجد معلم'), cls: 'bg-amber-100 text-amber-800'} : {label: tr('Published', 'منشور'), cls: 'bg-sky-100 text-sky-800'}
  if (r.state === 'closed') return {label: tr('Closed', 'مغلق'), cls: 'bg-slate-200 text-slate-700'}
  return {label: tr('Awaiting review', 'بانتظار المراجعة'), cls: 'bg-amber-100 text-amber-800'}
 }
 const goal = (g: string) => ({exam: tr('Exam preparation', 'الاستعداد للاختبار'), revision: tr('Mock exam review', 'مراجعة الاختبار التجريبي'), foundation: tr('Build foundations', 'تأسيس المهارات')} as Record<string, string>)[g] ?? g
 const when = (iso: string) => new Date(iso).toLocaleString(language === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB', {timeZone: 'Asia/' + zone, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'})
 const [open, setOpen] = useState<string | null>(null)
 const [preview, setPreview] = useState<{rid: string; oid: string} | null>(null)
 const [reason, setReason] = useState('')
 const current = preview ? rows.find((r) => r.id === preview.rid) : undefined
 const bid = current?.offers.find((o) => o.id === preview?.oid)
 useEffect(() => {
  if (!preview) return
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPreview(null) }
  window.addEventListener('keydown', onKey)
  return () => window.removeEventListener('keydown', onKey)
 }, [preview])
 const sorted = [...rows].sort((a, b) => Date.parse(a.first_slot) - Date.parse(b.first_slot))
 const money = (n: number, cur: string) => cur + ' ' + Number(n).toLocaleString('en-GB')
 const isAdmin = role === 'admin'
 const isParent = role === 'parent'
 const isTutor = role === 'tutor'
 const now = Date.now()
 const isPending = (o: RequestRow['offers'][number]) => !!o.awarded && !o.accepted && !o.declined && !o.notSelected && Date.parse(o.acceptBy || '') > now
 const isExpired = (o: RequestRow['offers'][number]) => !!o.awarded && !o.accepted && !o.declined && !o.notSelected && Date.parse(o.acceptBy || '') <= now
 const offerStatus = (o: RequestRow['offers'][number]) => {
  if (o.booked || o.accepted) return {label: tr('Accepted and booked', 'تم القبول والحجز'), cls: 'bg-emerald-100 text-emerald-800'}
  if (isPending(o)) return {label: tr('Awarded: accept by ', 'تم الاختيار: اقبل قبل ') + new Date(o.acceptBy!).toLocaleString('en-GB', {timeZone: 'Asia/Riyadh', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}), cls: 'bg-amber-100 text-amber-800'}
  if (isExpired(o)) return {label: tr('Award expired', 'انتهت مدة الاختيار'), cls: 'bg-slate-200 text-slate-700'}
  if (o.declined) return {label: tr('Declined by tutor', 'رفض المعلم'), cls: 'bg-rose-100 text-rose-800'}
  if (o.notSelected) return {label: tr('Not selected', 'لم يتم اختياره'), cls: 'bg-slate-200 text-slate-700'}
  if (o.shortlisted) return {label: tr('Shortlisted', 'مختار مبدئياً'), cls: 'bg-sky-100 text-sky-800'}
  return {label: tr('Open', 'متاح'), cls: 'bg-slate-100 text-slate-700'}
 }
 const awardedOffer = (r: RequestRow) => r.offers.find((o) => isPending(o))
 const answer = (r: RequestRow, o: RequestRow['offers'][number], action: 'accept' | 'decline') => {
  if (action === 'decline' && !confirm(tr('Decline this award? The client can then award another tutor.', 'رفض هذا الاختيار؟ يمكن للعميل اختيار معلم آخر.'))) return
  if (action === 'accept' && !confirm(tr('Accept this award? Your lesson will be booked.', 'قبول هذا الاختيار؟ سيتم حجز الحصة.'))) return
  act?.({action, id: r.id, offer: o.id})
  setPreview(null)
 }
 const head = ['Request', 'Student', 'First lesson', 'Lessons', 'Purpose', 'Offers', 'Status', 'Actions'].map((h) => {
  const ar = {Request: 'الطلب', Student: 'الطالب', 'First lesson': 'أول حصة', Lessons: 'الحصص', Purpose: 'الهدف', Offers: 'العروض', Status: 'الحالة', Actions: 'الإجراءات'} as Record<string, string>
  return language === 'ar' ? ar[h] : h
 })
 return <>
 <div className="overflow-x-auto rounded-2xl border border-[var(--vz-border)] bg-[var(--vz-surface)]">
  <table className="w-full min-w-[960px] table-fixed border-collapse text-sm [overflow-wrap:anywhere]">
   <colgroup>
    <col style={{width: '21%'}} />
    <col style={{width: '9%'}} />
    <col style={{width: '13%'}} />
    <col style={{width: '8%'}} />
    <col style={{width: '12%'}} />
    <col style={{width: '8%'}} />
    <col style={{width: '10%'}} />
    <col style={{width: '19%'}} />
   </colgroup>
   <thead className="bg-[var(--vz-surface-2)] text-xs uppercase tracking-wider text-[var(--vz-text-2)]">
    <tr>{head.map((h, i) => <th key={h} scope="col" className={'whitespace-nowrap px-3 py-2.5 font-bold ' + (i === head.length - 1 ? 'text-end' : 'text-start')}>{h}</th>)}</tr>
   </thead>
   <tbody>
    {sorted.map((r) => {
     const s = status(r)
     return <Fragment key={r.id}>
     <tr className="border-t border-[var(--vz-border)] hover:bg-[var(--vz-surface-2)]">
      <td className="min-w-0 px-3 py-2.5">
       <div className="font-semibold text-[var(--vz-text)]">{subject(r)}</div>
       <div title={[curriculumName(r), r.board, r.grade].filter(Boolean).join(' · ')} className="whitespace-normal break-words text-xs text-[var(--vz-text-2)]">{curriculumName(r)}{r.board ? ' · ' + r.board : ''} · {r.grade}</div>
      </td>
      <td className="min-w-0 px-3 py-2.5 text-[var(--vz-text)]">{learnerName(r.learner_id)}{r.city ? <div className="text-xs text-[var(--vz-text-2)]">{r.city}</div> : null}</td>
      <td className="whitespace-nowrap px-3 py-2.5 text-[var(--vz-text)] tabular-nums">{when(r.first_slot)}</td>
      <td className="px-3 py-2.5 text-[var(--vz-text)] tabular-nums">{r.sessions}</td>
      <td className="min-w-0 px-3 py-2.5 text-[var(--vz-text)]">{goal(r.goal)}</td>
      <td className="px-3 py-2.5 text-[var(--vz-text)] tabular-nums">{r.offers.length}</td>
      <td className="min-w-0 px-3 py-2.5"><span className={'inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ' + s.cls}>{s.label}</span></td>
      <td className="whitespace-nowrap px-3 py-2.5 text-end">
       <div className="flex flex-nowrap items-center justify-end gap-1.5">
        {r.offers.length > 0 && <button type="button" onClick={() => setOpen(open === r.id ? null : r.id)} aria-expanded={open === r.id} className="min-h-10 rounded-xl border border-[var(--vz-border-strong)] px-3 text-xs font-bold text-[var(--vz-text)] hover:bg-[var(--vz-surface-2)]">{tr('Bids', 'العروض')} {r.offers.length}</button>}
        {isAdmin && r.state === 'pending' && ((r.curriculum as string) === 'other' || (r.subject as string) === 'other') && act && <form className="flex flex-wrap items-center gap-1" onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget); act({action: 'classify', id: r.id, curriculum: String(d.get('curriculum')), subject: String(d.get('subject'))}) }} onClick={(e) => e.stopPropagation()}><select name="curriculum" required defaultValue="" aria-label={tr('Curriculum', 'المنهج')} className="min-h-10 rounded-xl border border-[var(--vz-border)] bg-paper px-2 text-xs"><option value="" disabled>{tr('Curriculum', 'المنهج')}</option>{curricula.map((c) => <option key={c} value={c}>{c}</option>)}</select><select name="subject" required defaultValue="" aria-label={tr('Subject', 'المادة')} className="min-h-10 rounded-xl border border-[var(--vz-border)] bg-paper px-2 text-xs"><option value="" disabled>{tr('Subject', 'المادة')}</option>{[...new Set(Object.values(subjectsByCurriculum).flat())].map((s) => <option key={s} value={s}>{s}</option>)}</select><button type="submit" className="min-h-10 rounded-xl bg-[var(--vz-accent)] px-3 text-xs font-bold text-[var(--vz-accent-text)]">{tr('Classify', 'تصنيف')}</button></form>}
        {isAdmin && r.state === 'pending' && (r.curriculum as string) !== 'other' && (r.subject as string) !== 'other' && act && <button type="button" onClick={() => { if (confirm(tr('Publish this request to tutors?', 'نشر هذا الطلب للمعلمين؟'))) act({action: 'publish', id: r.id}) }} className="min-h-10 rounded-xl bg-[var(--vz-highlight)] px-3 text-xs font-bold text-[var(--vz-highlight-text)]">{tr('Publish', 'نشر')}</button>}
        <a href={'#jobs/' + r.id} className="inline-flex min-h-10 items-center rounded-xl bg-[var(--vz-accent)] px-4 text-xs font-bold text-[var(--vz-accent-text)] hover:bg-[var(--vz-accent-hover)]">{r.state === 'pending' ? tr('Review', 'مراجعة') : tr('View', 'عرض')}</a>
       </div>
      </td>
     </tr>
     {open === r.id && <tr className="border-t border-[var(--vz-border)] bg-[var(--vz-surface-2)]">
      <td colSpan={8} className="px-3 py-2.5">
       {r.offers.length === 0 && <p className="text-sm text-[var(--vz-text-2)]">{tr('No offers yet.', 'لا توجد عروض بعد.')}</p>}
       <ul className="grid gap-2">
        {r.offers.map((o) => <li key={o.id} onClick={() => setPreview({rid: r.id, oid: o.id})} className={'flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm hover:bg-[var(--vz-surface-2)] ' + (preview?.oid === o.id ? 'bg-[var(--vz-highlight)]/20' : 'bg-[var(--vz-surface)]')}>
         <span className="min-w-0">
          <b className="text-[var(--vz-text)]">{o.name}</b>
          <span className="ms-2 text-[var(--vz-text-2)]">{money(o.amount, r.currency)} {tr('per month', 'شهرياً')}{o.rating ? ' · ★ ' + o.rating : ''}</span>
         </span>
         <span className="flex flex-wrap gap-2">
          <span className={'rounded-full px-2.5 py-1 text-xs font-semibold ' + offerStatus(o).cls}>{offerStatus(o).label}</span>
          {isTutor && act && isPending(o) && <button type="button" onClick={(e) => { e.stopPropagation(); answer(r, o, 'accept') }} className="min-h-10 rounded-xl bg-[var(--vz-accent)] px-3 text-xs font-bold text-[var(--vz-accent-text)]">{tr('Accept', 'قبول')}</button>}
          {isTutor && act && isPending(o) && <button type="button" onClick={(e) => { e.stopPropagation(); answer(r, o, 'decline') }} className="min-h-10 rounded-xl border border-[var(--vz-border-strong)] px-3 text-xs font-bold text-[var(--vz-text)]">{tr('Decline', 'رفض')}</button>}
          {isParent && act && !o.booked && <button type="button" onClick={() => act({action: 'shortlist', id: r.id, offer: o.id})} className="min-h-10 rounded-xl border border-[var(--vz-border-strong)] px-3 text-xs font-bold text-[var(--vz-text)]">{o.shortlisted ? tr('Remove', 'إزالة') : tr('Shortlist', 'اختيار')}</button>}
          {isParent && act && o.shortlisted && !o.booked && <button type="button" onClick={() => act({action: 'book', id: r.id, offer: o.id})} className="min-h-10 rounded-xl bg-[var(--vz-accent)] px-3 text-xs font-bold text-[var(--vz-accent-text)]">{tr('Book', 'حجز')}</button>}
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
 {current && bid && <aside role="dialog" aria-modal="false" aria-label={tr('Bid preview', 'معاينة العرض')} className="fixed inset-y-0 end-0 z-[70] flex w-full max-w-md flex-col gap-4 overflow-y-auto border-s border-[var(--vz-border)] bg-[var(--vz-surface)] p-5 shadow-2xl">
  <header className="flex items-start justify-between gap-3">
   <div>
    <p className="text-xs font-bold uppercase tracking-wider text-[var(--vz-text-2)]">{subject(current)} · {curriculumName(current)}</p>
    <h3 className="text-lg font-bold text-[var(--vz-text)]">{bid.name}</h3>
   </div>
   <button type="button" onClick={() => setPreview(null)} aria-label={tr('Close preview', 'إغلاق المعاينة')} className="rounded-full p-2 hover:bg-[var(--vz-surface-2)]"><X size={18} /></button>
  </header>
  <div className="grid grid-cols-2 gap-3 text-sm">
   <div className="rounded-xl bg-[var(--vz-surface-2)] p-3"><small className="block text-[var(--vz-text-2)]">{tr('Monthly price', 'السعر الشهري')}</small><b className="text-[var(--vz-text)]">{money(bid.amount, current.currency)}</b></div>
   <div className="rounded-xl bg-[var(--vz-surface-2)] p-3"><small className="block text-[var(--vz-text-2)]">{tr('Rating', 'التقييم')}</small><b className="text-[var(--vz-text)]">{bid.rating ? '★ ' + bid.rating : tr('No ratings yet', 'لا تقييمات بعد')}</b></div>
  </div>
  <section className="grid gap-2 text-sm">
   <h4 className="font-bold text-[var(--vz-text)]">{tr('Proposal', 'العرض')}</h4>
   <p className="text-[var(--vz-text-2)]">{bid.plan || tr('No proposal text.', 'لا يوجد نص للعرض.')}</p>
   {bid.diagnostic && <p className="text-[var(--vz-text-2)]">{bid.diagnostic}</p>}
  </section>
  {!!bid.weekly?.length && <section className="grid gap-2 text-sm">
   <h4 className="font-bold text-[var(--vz-text)]">{tr('Weekly plan', 'الخطة الأسبوعية')}</h4>
   <ul className="list-disc ps-5 text-[var(--vz-text-2)]">{bid.weekly.map((w, i) => <li key={i}>{w}</li>)}</ul>
  </section>}
  {!!bid.checks?.length && <section className="flex flex-wrap gap-2">{bid.checks.map((c) => <span key={c} className="rounded-full bg-[var(--vz-surface-2)] px-2.5 py-1 text-xs font-semibold text-[var(--vz-text)]">✓ {({identity: tr('Identity', 'الهوية'), degree: tr('Degree', 'الشهادة'), audit: tr('Live teaching check', 'تدقيق التدريس المباشر'), demo: tr('Demo lesson', 'حصة تجريبية'), english: tr('English proficiency', 'إتقان الإنجليزية'), arabic: tr('Arabic proficiency', 'إتقان العربية')} as Record<string, string>)[c] || c}</span>)}</section>}
  <section className="grid gap-2 rounded-xl bg-[var(--vz-surface-2)] p-3 text-sm">
   <h4 className="font-bold text-[var(--vz-text)]">{tr('Request', 'الطلب')}</h4>
   <p className="text-[var(--vz-text-2)]">{subject(current)} · {curriculumName(current)} · {current.grade}</p>
   <p className="text-[var(--vz-text-2)]">{learnerName(current.learner_id)} · {when(current.first_slot)} · {current.sessions} {tr('lessons', 'حصص')}</p>
   <p className="text-[var(--vz-text-2)]">{goal(current.goal)}{current.city ? ' · ' + current.city : ''}</p>
  </section>
  <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--vz-border)] pt-3">
   {isAdmin && act && !bid.booked && <label className="grid gap-1 text-xs font-semibold text-[var(--vz-text-2)]">{tr('Reason for awarding on the parent\'s behalf (required, 10+ characters)', 'سبب الاختيار نيابة عن ولي الأمر (مطلوب، 10 أحرف على الأقل)')}
    <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={300} className="rounded-xl border border-[var(--vz-border-strong)] bg-[var(--vz-surface)] p-2 text-sm font-normal text-[var(--vz-text)]" />
   </label>}
   {(isParent || isAdmin) && act && !bid.booked && <button type="button" onClick={() => act({action: 'shortlist', id: current.id, offer: bid.id})} className="min-h-10 rounded-xl px-4 text-sm border border-[var(--vz-border-strong)] font-bold text-[var(--vz-text)]">{bid.shortlisted ? tr('Remove from shortlist', 'إزالة من القائمة') : tr('Shortlist', 'اختيار')}</button>}
   {(isParent || isAdmin) && act && bid.shortlisted && !bid.booked && !bid.accepted && !bid.declined && !bid.notSelected && <button type="button" disabled={(isAdmin && reason.trim().length < 10) || !!awardedOffer(current)} onClick={() => { if (confirm(tr('Award this tutor? They have 36 hours to accept, then the lesson is booked.', 'اختيار هذا المعلم؟ لديه ٣٦ ساعة للقبول، ثم يتم حجز الحصة.'))) { act(isAdmin ? {action: 'book', id: current.id, offer: bid.id, reason: reason.trim()} : {action: 'book', id: current.id, offer: bid.id}); setPreview(null); setReason('') } }} className="min-h-10 rounded-xl px-4 text-sm bg-[var(--vz-accent)] font-bold text-[var(--vz-accent-text)] disabled:opacity-50">{tr('Award', 'اختيار')}</button>}
   {isTutor && act && isPending(bid) && <div className="flex items-center justify-end gap-2"><button type="button" onClick={() => answer(current, bid, 'accept')} className="min-h-10 rounded-xl px-4 text-sm bg-[var(--vz-accent)] font-bold text-[var(--vz-accent-text)]">{tr('Accept', 'قبول')}</button><button type="button" onClick={() => answer(current, bid, 'decline')} className="min-h-10 rounded-xl px-4 text-sm border border-[var(--vz-border-strong)] font-bold text-[var(--vz-text)]">{tr('Decline', 'رفض')}</button></div>}
   {bid.booked || bid.accepted ? <p className="text-center text-sm font-semibold text-emerald-700">{tr('Accepted and booked', 'تم القبول والحجز')}</p> : null}
   {!bid.booked && !bid.accepted && awardedOffer(current) && awardedOffer(current)?.id !== bid.id && <p className="text-center text-xs text-[var(--vz-text-2)]">{tr('Another tutor is awarded and must answer first.', 'معلم آخر تم اختياره وينتظر الرد.')}</p>}
   {isAdmin && !bid.shortlisted && !bid.booked && <p className="text-center text-xs text-[var(--vz-text-2)]">{tr('Shortlist this tutor first, then award.', 'اختر المعلم أولاً ثم اعتمد.')}</p>}
  </footer>
 </aside>}
 </>
}

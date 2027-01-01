import {useEffect, useState, type CSSProperties, type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import {Check, ExternalLink, FileText, GraduationCap, IdCard, Landmark, Presentation, Upload, Video} from 'lucide-react'
import {useApp} from '../context/AppContext'
import {accepts, documentHint, documentName, kinds, openApplication, ownRow, position, reasons, required, sendDocument, timeline, tutorPosition, tutorSteps, uploadProblem, useOnboarding, waitingHours, type Kind, type Onboarding, type Stage, type TutorDocument} from '../lib/onboarding'
import {useTr} from './BidFlow'
import {Modal} from './Modal'
import './onboarding.css'

const icons = {identity: IdCard, degree: GraduationCap, teaching: Presentation, iban: Landmark, video: Video}

function Pill({tone, children}: {tone?: 'done' | 'act' | 'now'; children: ReactNode}) {
 return <span className={'ob-pill glass-pill' + (tone ? ' is-' + tone : '')}>{children}</span>
}

function StatePill({document: d, optional}: {document?: TutorDocument; optional: boolean}) {
 const tr = useTr()
 if (!d) return <Pill>{optional ? tr('Optional', 'اختياري') : tr('Not uploaded', 'لم يُرفع')}</Pill>
 if (d.state === 'verified') return <Pill tone="done"><Check aria-hidden="true"/>{tr('Verified', 'تم التحقق')}</Pill>
 if (d.state === 'returned') return <Pill tone="act">{tr('Upload again', 'أعد الرفع')}</Pill>
 return <Pill tone="now">{tr('In review', 'قيد المراجعة')}</Pill>
}

function Timeline({names, now}: {names: string[]; now: number}) {
 const tr = useTr()
 return <ol className="ob-steps" style={{'--steps': names.length} as CSSProperties} aria-label={tr('Progress', 'التقدم')}>
  {names.map((name, i) => <li key={name} className={i < now ? 'past' : i === now ? 'now' : ''} aria-current={i === now ? 'step' : undefined}><i aria-hidden="true">{i < now ? <Check/> : i + 1}</i><span>{name}</span></li>)}
 </ol>
}

const stageText = (tr: ReturnType<typeof useTr>, stage: Stage, back: boolean) => ({
 documents: back ? tr('Look at the documents marked “Upload again” and send a new file.', 'راجع المستندات التي تحمل عبارة «أعد الرفع» وأرسل ملفاً جديداً.') : tr('Upload the four required documents. Families do not see you until you are approved.', 'ارفع المستندات الأربعة المطلوبة. لن تراك الأسر قبل الموافقة.'),
 review: tr('We have your documents. A review usually takes 24 to 48 hours.', 'وصلتنا مستنداتك. تستغرق المراجعة عادة من ٢٤ إلى ٤٨ ساعة.'),
 demo: tr('Your documents are verified. We will contact you on WhatsApp to set a time for the demo lesson.', 'تم التحقق من مستنداتك. سنتواصل معك عبر واتساب لتحديد موعد الحصة التجريبية.'),
 approve: tr('You passed the demo lesson. Your approval is next.', 'اجتزت الحصة التجريبية. الخطوة التالية هي الموافقة.'),
 publish: tr('You are approved. We are preparing your public profile.', 'تمت الموافقة. نجهّز ملفك العام.'),
 published: tr('Your profile is live and families can book you.', 'ملفك منشور ويمكن للأسر الحجز معك.'),
})[stage]

/** A tutor with an account and no application yet. */
function AccountReady() {
 const tr = useTr()
 return <section className="ob glass-panel"><h2>{tr('Your account is ready', 'حسابك جاهز')}</h2>
  <Timeline names={tutorSteps(tr)} now={tutorPosition()}/>
  <div className="ob-next"><span>{tr('Next: fill in a short form about your teaching, then upload your documents.', 'التالي: املأ نموذجاً قصيراً عن خبرتك، ثم ارفع مستنداتك.')}</span>
   <button type="button" className="ob-btn is-main" onClick={openApplication}>{tr('Fill in the form', 'املأ النموذج')}</button></div></section>
}

/** The first thing on a tutor's home page, until the profile is published. */
export function TutorNextStep({rows}: {rows: Onboarding[]}) {
 const tr = useTr(), row = ownRow(rows)
 if (!row) return <AccountReady/>
 if (row.published) return null
 const page = '#dashboard/applications'
 if (row.status === 'rejected') return <section className="ob glass-panel"><h2>{tr('Your application was not accepted', 'لم يُقبل طلبك')}</h2><a className="ob-btn" href="#dashboard/support">{tr('Support', 'الدعم')}</a></section>
 const upload = row.stage === 'documents'
 return <section className="ob glass-panel"><h2>{tr('Your way to your first student', 'طريقك إلى أول طالب')}</h2>
  <Timeline names={tutorSteps(tr)} now={tutorPosition(row.stage)}/>
  <div className="ob-next"><span>{stageText(tr, row.stage, row.documents.some((d) => d.state === 'returned'))}</span>
   <a className={'ob-btn' + (upload ? ' is-main' : '')} href={page}>{upload ? tr('Upload your documents', 'ارفع مستنداتك') : tr('See my documents', 'عرض مستنداتي')}</a></div></section>
}

/** The tutor's own page: where the application stands and one card for each document. */
export function TutorOnboarding({countries, version, refresh}: {countries: Record<string, string>; version: number; refresh: () => Promise<void>}) {
 const tr = useTr(), {language} = useApp()
 const {rows, failed, reload} = useOnboarding(true, version)
 const [agreed, agree] = useState(false)
 const [sending, send] = useState<{kind: Kind; share: number}>(), [problem, tell] = useState<{kind: Kind; text: string}>()
 const row = ownRow(rows)
 // The team decides while the page is open.
 useEffect(() => {
  const timer = setInterval(() => { if (!document.hidden) void reload() }, 30000)
  return () => clearInterval(timer)
 }, [reload])

 if (!rows) return failed
  ? <section className="ob glass-panel"><p role="alert">{tr('Your verification could not be loaded.', 'تعذر تحميل حالة التحقق.')}</p><button type="button" className="ob-btn" onClick={() => void reload()}>{tr('Try again', 'حاول مجدداً')}</button></section>
  : <section className="ob glass-panel ob-loading" role="status"><span className="sr-only">{tr('Loading…', 'جارٍ التحميل…')}</span><i/><i/><i/></section>
 if (!row) return <AccountReady/>
 // A profile published before documents existed has nothing to do here.
 if (row.published && !row.documents.length) return null
 if (row.status === 'rejected') return <section className="ob glass-panel"><h2>{tr('Your application was not accepted', 'لم يُقبل طلبك')}</h2><p>{tr('Contact support if you have a question about it.', 'تواصل مع الدعم إن كان لديك سؤال.')}</p><a className="ob-btn" href="#dashboard/support">{tr('Support', 'الدعم')}</a></section>

 const find = (kind: Kind) => row.documents.find((d) => d.kind === kind)
 const ready = required.filter((k) => find(k) && find(k)!.state !== 'returned').length
 const back = row.documents.some((d) => d.state === 'returned')
 const consentNeeded = !row.documents.length && !agreed
 const number = (n: number) => n.toLocaleString(language === 'ar' ? 'ar-EG' : 'en-GB')
 const text = stageText(tr, row.stage, back)

 async function upload(kind: Kind, file: File) {
  tell(undefined); send({kind, share: 0})
  try {
   await sendDocument(row!.id, kind, file, (share) => send({kind, share}))
   await reload(); void refresh()
  } catch (error) {
   tell({kind, text: uploadProblem(error, kind, tr)})
   void reload()
  } finally { send(undefined) }
 }

 return <section className="ob glass-panel">
  <div className="ob-line"><h2>{tr('Your verification', 'التحقق من حسابك')}</h2>
   {row.stage === 'documents' ? <Pill tone={back ? 'act' : 'now'}>{back ? tr('Action needed', 'مطلوب إجراء') : tr(`${ready} of 4 uploaded`, `${number(ready)} من ٤`)}</Pill> : <Pill tone={row.stage === 'published' ? 'done' : 'now'}>{tutorSteps(tr)[Math.min(4, tutorPosition(row.stage))]}</Pill>}</div>
  <Timeline names={tutorSteps(tr)} now={tutorPosition(row.stage)}/>
  <p role="status" className="ob-lead">{text}</p>
  {row.stage === 'documents' && !row.documents.length && <label className="ob-consent"><input type="checkbox" checked={agreed} onChange={(e) => agree(e.target.checked)}/><span>{tr('I agree that these documents are used only to verify me as a tutor. Only our admin team can open them, and families never see them.', 'أوافق على استخدام هذه المستندات للتحقق من حسابي كمعلم فقط. لا يفتحها إلا فريق الإدارة، ولا تراها الأسر أبداً.')}</span></label>}
  <div className="ob-cards">{kinds.map((kind) => {
   const d = find(kind), Icon = icons[kind], mine = sending?.kind === kind, open = d?.state !== 'verified' && !(kind === 'video' && row.published)
   return <article key={kind} className={'ob-card glass-card' + (d?.state === 'returned' ? ' is-back' : '')}>
    <div className="ob-line"><span className="ob-icon"><Icon aria-hidden="true"/></span><StatePill document={d} optional={kind === 'video'}/></div>
    <h3>{documentName(kind, tr)}</h3>
    <p>{documentHint(kind, countries[row.id] || '', tr)}</p>
    {d && <p className="ob-file"><FileText aria-hidden="true"/><bdi>{d.label}</bdi></p>}
    {d?.state === 'returned' && <p className="ob-reason"><b>{reasons(tr)[d.reason!]}</b>{d.note && <span dir="auto">{d.note}</span>}</p>}
    {problem?.kind === kind && <p role="alert">{problem.text}</p>}
    {mine && <div className="ob-bar" role="progressbar" aria-label={tr('Uploading', 'جارٍ الرفع')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(sending.share * 100)}><i style={{transform: `scaleX(${sending.share})`}}/></div>}
    {open && <label className={'ob-btn' + (!d && kind !== 'video' || d?.state === 'returned' ? ' is-main' : '')} aria-disabled={!!sending || consentNeeded}><Upload aria-hidden="true"/>{mine ? tr('Uploading…', 'جارٍ الرفع…') : d ? tr('Replace file', 'استبدال الملف') : tr('Upload', 'رفع')}
     <input type="file" className="sr-only" aria-label={documentName(kind, tr)} accept={accepts(kind)} disabled={!!sending || consentNeeded} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void upload(kind, file) }}/></label>}
    <small>{kind === 'video' ? tr('MP4 or WebM, up to 40 MB', 'MP4 أو WebM حتى ٤٠ ميغابايت') : tr('PDF, JPEG or PNG, up to 8 MB', 'PDF أو JPEG أو PNG حتى ٨ ميغابايت')}</small>
   </article>
  })}</div>
 </section>
}

type Entry = {kind: string; event: string; created_at: string; who: string}

/** One application in the admin's Tutors screen: open each file, decide on it, and record the demo lesson. */
export function AdminOnboarding({row, name, refresh}: {row: Onboarding; name: string; refresh: () => Promise<void>}) {
 const tr = useTr(), {language} = useApp()
 const [busy, wait] = useState(false), [failed, fail] = useState(false)
 const [viewing, view] = useState<TutorDocument>(), [returning, sendBack] = useState(''), [reason, choose] = useState('')
 const [entries, setEntries] = useState<Entry[]>()
 if (row.published && !row.documents.length) return null
 const hours = row.stage === 'review' ? waitingHours(row) : 0
 const uploaded = row.documents.filter((d) => d.kind !== 'video').length
 const label = {
  documents: row.documents.some((d) => d.state === 'returned') ? tr('Waiting for a new file', 'بانتظار ملف جديد') : tr(`Documents: ${uploaded} of 4`, `المستندات: ${uploaded.toLocaleString('ar-EG')} من ٤`),
  review: hours >= 48 ? tr('Review overdue', 'المراجعة متأخرة') : tr('Review the documents', 'راجع المستندات'),
  demo: tr('Demo lesson next', 'التالي: الحصة التجريبية'), approve: tr('Set the status to Accepted', 'غيّر الحالة إلى مقبول'),
  publish: tr('Ready to publish', 'جاهز للنشر'), published: tr('Published', 'منشور'),
 }[row.stage]
 const events: Record<string, string> = {uploaded: tr('uploaded', 'رفع'), viewed: tr('opened', 'فتح'), verified: tr('verified', 'اعتمد'), returned: tr('sent back', 'أعاد'), 'demo passed': tr('recorded the demo pass', 'سجّل اجتياز الحصة التجريبية')}
 const time = (v: string) => new Date(v).toLocaleString(language === 'ar' ? 'ar-EG' : 'en-GB', {timeZone: 'Asia/Riyadh', dateStyle: 'medium', timeStyle: 'short'})

 async function decide(body: object) {
  wait(true); fail(false)
  const ok = await fetch('/api/tutor-onboarding', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)}).then((r) => r.ok, () => false)
  if (ok) { sendBack(''); choose(''); setEntries(undefined) } else fail(true)
  await refresh()
  wait(false)
 }
 async function history() {
  const r = await fetch(`/api/tutor-onboarding/${row.id}/log`).catch(() => null)
  if (r?.ok) setEntries((await r.json()).rows); else fail(true)
 }

 return <div className="ob ob-admin glass-card">
  <div className="ob-line"><b>{tr('Verification', 'التحقق')}</b><Pill tone={hours >= 48 ? 'act' : row.stage === 'published' ? 'done' : 'now'}>{label}</Pill></div>
  <Timeline names={timeline(tr)} now={position(row.stage)}/>
  {row.documents.length > 0 && <ul className="ob-list">{kinds.flatMap((k) => row.documents.filter((d) => d.kind === k)).map((d) => <li key={d.id}>
   <div className="ob-line"><b>{documentName(d.kind, tr)}</b><StatePill document={d} optional={false}/></div>
   <p className="ob-file"><FileText aria-hidden="true"/><bdi>{d.label}</bdi><span><bdi dir="ltr">{d.size < 1048576 ? Math.ceil(d.size / 1024) + ' KB' : (d.size / 1048576).toFixed(1) + ' MB'}</bdi> · {time(d.created_at)}</span></p>
   {d.state === 'returned' && <p className="ob-reason"><b>{reasons(tr)[d.reason!]}</b>{d.note && <span dir="auto">{d.note}</span>}</p>}
   <div className="ob-actions">
    <button type="button" className="ob-btn" onClick={() => { view(d); setEntries(undefined) }}>{tr('Open', 'فتح')}</button>
    {row.status !== 'rejected' && <>
     {d.state !== 'verified' && <button type="button" className="ob-btn is-yes" disabled={busy} onClick={() => void decide({action: 'review', id: d.id, state: 'verified'})}><Check aria-hidden="true"/>{tr('Mark as verified', 'اعتماد')}</button>}
     {d.state !== 'returned' && <button type="button" className="ob-btn" aria-expanded={returning === d.id} disabled={busy} onClick={() => { sendBack(returning === d.id ? '' : d.id); choose('') }}>{tr('Send back', 'إعادة')}</button>}
    </>}
   </div>
   {returning === d.id && <form className="ob-back" onSubmit={(e) => { e.preventDefault(); void decide({action: 'review', id: d.id, state: 'returned', reason, note: new FormData(e.currentTarget).get('note')}) }}>
    <label>{tr('Reason', 'السبب')}<select required value={reason} onChange={(e) => choose(e.target.value)}><option value="" disabled>{tr('Choose a reason', 'اختر السبب')}</option>{Object.entries(reasons(tr)).map(([code, words]) => <option key={code} value={code}>{words}</option>)}</select></label>
    <label>{reason === 'other' ? tr('Note for the tutor', 'ملاحظة للمعلم') : tr('Note for the tutor (optional)', 'ملاحظة للمعلم (اختيارية)')}<input name="note" maxLength={300} minLength={reason === 'other' ? 5 : undefined} required={reason === 'other'}/></label>
    <button className="ob-btn is-main" disabled={busy}>{tr('Send back to the tutor', 'إعادة إلى المعلم')}</button>
   </form>}
  </li>)}</ul>}
  {!row.linked && <p>{tr('The tutor can upload documents after an account is connected.', 'يمكن للمعلم رفع المستندات بعد ربط حسابه.')}</p>}
  {row.stage === 'demo' && row.status !== 'rejected' && <div className="ob-next"><span>{tr('All documents are verified. Hold the demo lesson, then record the result. This also accepts the tutor.', 'تم التحقق من كل المستندات. أجرِ الحصة التجريبية ثم سجّل النتيجة. يُقبل المعلم بذلك أيضاً.')}</span>
   <button type="button" className="ob-btn is-main" disabled={busy} onClick={() => { if (confirm(tr(`Record that ${name} passed the demo lesson?`, `تسجيل اجتياز ${name} للحصة التجريبية؟`))) void decide({action: 'demo', id: row.id}) }}>{tr('Demo lesson passed', 'اجتاز الحصة التجريبية')}</button></div>}
  {failed && <p role="alert">{tr('That did not work. The document may have changed. Look at it again.', 'لم يتم ذلك. ربما تغيّر المستند. راجعه مجدداً.')}</p>}
  {row.documents.length > 0 && <details onToggle={(e) => { if (e.currentTarget.open && !entries) void history() }}><summary>{tr('Access log', 'سجل الاطلاع')}</summary>
   {!entries ? <button type="button" className="ob-btn" onClick={() => void history()}>{tr('Refresh the log', 'تحديث السجل')}</button> : <ul className="ob-log">{entries.map((v, i) => <li key={i}><time>{time(v.created_at)}</time><span><bdi>{v.who}</bdi> {events[v.event]}{v.event !== 'demo passed' && ' · ' + documentName(v.kind as Kind, tr)}</span></li>)}</ul>}</details>}
  {viewing && createPortal(<Modal open wide title={documentName(viewing.kind, tr) + ' · ' + name} onClose={() => view(undefined)}>
   <div className="ob-view">{viewing.mime.startsWith('image/') ? <img src={'/api/tutor-documents/' + viewing.id} alt={viewing.label}/> : viewing.mime.startsWith('video/') ? <video controls playsInline src={'/api/tutor-documents/' + viewing.id}/> : <a className="ob-open" href={'/api/tutor-documents/' + viewing.id} target="_blank" rel="noreferrer"><ExternalLink aria-hidden="true"/>{tr('Open the PDF in a new tab', 'افتح ملف PDF في تبويب جديد')}</a>}</div>
   <p className="ob-private">{tr('Private. Every opening is recorded with your name.', 'خاص. يُسجَّل كل اطلاع باسمك.')}</p>
  </Modal>, document.body)}
 </div>
}

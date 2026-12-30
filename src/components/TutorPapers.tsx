import {useState} from 'react'
import {useApp} from '../context/AppContext'

type Kind = 'permit' | 'freelance' | 'police'
type Papers = {allowed: Kind[]; rows: {kind: Kind; until: string}[]}

/** For admins: the papers behind the permit, freelance and background badges. The server offers only those that fit the tutor's country. */
export function TutorPapers({id}: {id: string}) {
 const ar = useApp().language === 'ar', tr = (en: string, arabic: string) => ar ? arabic : en
 const [papers, set] = useState<Papers>(), [busy, wait] = useState(false), [failed, fail] = useState(false)
 const names: Record<Kind, string> = {
  permit: tr('UAE private tutor permit', 'تصريح التدريس الخصوصي في الإمارات'),
  freelance: tr('Saudi freelance document', 'وثيقة العمل الحر السعودية'),
  police: tr('Police certificate', 'شهادة حسن السيرة من الشرطة'),
 }
 const today = new Date().toLocaleDateString('en-CA', {timeZone: 'Asia/Riyadh'})
 async function load() {
  const r = await fetch('/api/tutor-papers/' + id).catch(() => null)
  if (r?.ok) set(await r.json()); else fail(true)
 }
 async function save(kind: Kind, until: string | null) {
  wait(true); fail(false)
  const ok = await fetch('/api/tutor-papers', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({application: id, kind, until})}).then((r) => r.ok, () => false)
  await load()
  if (!ok) fail(true)
  wait(false)
 }
 return <details onToggle={(e) => { if (e.currentTarget.open && !papers) void load() }}><summary>{tr('Permit and police certificate badges', 'شارات التصريح وشهادة حسن السيرة')}</summary>
  <p>{tr('Save a paper only after you have seen it. Families see a badge until its last day, never the number or the file. The UAE permit is offered only for tutors in the UAE, and the freelance document only for tutors in Saudi Arabia.', 'احفظ الوثيقة بعد الاطلاع عليها فقط. ترى الأسر الشارة حتى آخر يوم من صلاحيتها، ولا ترى الرقم أو الملف. يظهر التصريح الإماراتي للمعلمين في الإمارات فقط، ووثيقة العمل الحر للمعلمين في السعودية فقط.')}</p>
  {papers?.allowed.map((kind) => {
   const saved = papers.rows.find((p) => p.kind === kind)
   return <form key={kind + saved?.until} onSubmit={(e) => { e.preventDefault(); void save(kind, String(new FormData(e.currentTarget).get('until'))) }}>
    <label>{names[kind]} · {saved ? saved.until < today ? tr('expired, badge hidden', 'منتهية، الشارة مخفية') : tr('badge shown', 'الشارة ظاهرة') : tr('not recorded', 'غير مسجلة')}
     <input type="date" name="until" required min={today} defaultValue={saved?.until} aria-label={names[kind] + ' · ' + tr('last day', 'آخر يوم')}/></label>
    <button disabled={busy}>{tr('Save with this last day', 'حفظ مع آخر يوم للصلاحية')}</button>
    {saved && <button type="button" disabled={busy} onClick={() => void save(kind, null)}>{tr('Remove', 'إزالة')}</button>}
   </form>
  })}
  {failed && <p role="alert">{tr('That did not work. Try again.', 'لم يتم ذلك. حاول مجدداً.')}</p>}
 </details>
}

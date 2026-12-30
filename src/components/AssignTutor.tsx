import {useEffect, useState} from 'react'
import {useApp} from '../context/AppContext'
import {fetchApiTutors} from '../lib/api'
import {when} from '../lib/bidFlow'
import {useTr} from './BidFlow'

type Slot = {slug: string; starts_at: string}
/** An admin gives a free assessment that was asked for without a time a tutor and one of the tutor's open times. */
export function AssignTutor({id, busy, hasAccount, run}: {id: string; busy: boolean; hasAccount: boolean; run: (path: string, body: object) => Promise<void>}) {
 const tr = useTr(), {language, currency} = useApp()
 const zone = currency === 'AED' ? 'Dubai' : 'Riyadh'
 const [names, setNames] = useState<Record<string, string>>(), [slots, setSlots] = useState<Slot[]>([]), [failed, fail] = useState(false)
 const [slug, choose] = useState(''), [slot, pick] = useState('')
 useEffect(() => {
  if (!hasAccount) return
  let active = true
  void (async () => {
   try {
    const [rows, r] = await Promise.all([fetchApiTutors(), fetch('/api/calendar')])
    if (!rows || !r.ok) throw Error()
    const open = (await r.json()).slots as Slot[]
    if (!active) return
    setSlots(open); setNames(Object.fromEntries(rows.filter((v) => open.some((s) => s.slug === v.slug)).map((v) => [v.slug, v.full_name])))
   } catch { if (active) fail(true) }
  })()
  return () => { active = false }
 }, [hasAccount])
 if (!hasAccount) return <p>{tr('This family has no account yet. Ask them to sign up with the same email. Then you can set a tutor and time here.', 'لا يوجد حساب لهذه الأسرة بعد. اطلب منهم التسجيل بالبريد نفسه، ثم حدّد المعلم والموعد هنا.')}</p>
 if (failed) return <p role="alert">{tr('Tutors could not be loaded. Refresh the page.', 'تعذر تحميل المعلمين. حدّث الصفحة.')}</p>
 if (!names) return <p>…</p>
 if (!Object.keys(names).length) return <p>{tr('No tutor has an open time. Ask a tutor to open times under My times.', 'لا يوجد معلم لديه مواعيد متاحة. اطلب من أحد المعلمين فتح مواعيد من صفحة مواعيدي.')}</p>
 return <form onSubmit={(e) => { e.preventDefault(); void run('calendar', {action: 'schedule', id, slug, slot}) }}>
  <label>{tr('Tutor', 'المعلم')}<select required value={slug} onChange={(e) => { choose(e.target.value); pick('') }}><option value="" disabled>{tr('Choose tutor', 'اختر المعلم')}</option>{Object.entries(names).map(([k, name]) => <option key={k} value={k}>{name}</option>)}</select></label>
  <label>{tr('Open time', 'الموعد المتاح')} · {zone === 'Dubai' ? tr('Dubai', 'دبي') : tr('Riyadh', 'الرياض')}<select required disabled={!slug} value={slot} onChange={(e) => pick(e.target.value)}><option value="" disabled>{tr('Choose time', 'اختر الوقت')}</option>{slots.filter((s) => s.slug === slug).map((s) => <option key={s.starts_at} value={s.starts_at}>{when(s.starts_at, language, zone)}</option>)}</select></label>
  <button disabled={busy || !slot}>{tr('Book this assessment', 'احجز هذا التقييم')}</button>
 </form>
}

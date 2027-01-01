import {lazy, Suspense, useEffect, useState, type ReactNode} from 'react'
import {useApp} from '../context/AppContext'
import {when} from '../lib/bidFlow'
import {classStep, pathSteps, phase, type ClassList, type ClassRow, type Role} from '../lib/classFlow'
import {useTr} from './BidFlow'
import {Lesson} from './Lesson'
import {dayKey} from '../lib/home'
import type {Session} from './Group'
import './bidflow.css'
import './home.css'
import './classes.css'
const Group = lazy(() => import('./Group'))

type Run = (path?: string, body?: unknown) => Promise<void>

/** Which class matters most: one that is on, then one that can start, then the next to come. */
const rank = {live: 0, open: 1, soon: 2, over: 3}

/** The classes of today with the one thing to do next. This is the only place where a class is started or joined.
 * On the home page (`home`) the next class is large and the rest are small cards. `home` is what to show when no class is near. */
export function Classes({role, busy, run, guide = false, home}: {role: Role; busy: boolean; run: Run; guide?: boolean; home?: ReactNode}) {
 const tr = useTr(), {language, currency, t} = useApp(), ar = language === 'ar'
 const zone = currency === 'AED' ? 'Dubai' : 'Riyadh'
 const [list, set] = useState<ClassList>(), [skew, setSkew] = useState(0), [, tick] = useState(0), [failed, fail] = useState(false)
 const [group, enter] = useState<ClassRow>(), [open, unfold] = useState<string[]>([])
 async function load() {
  try {
   const r = await fetch('/api/classes', {cache: 'no-store'})
   if (!r.ok) throw Error()
   const v: ClassList = await r.json()
   setSkew(Date.parse(v.now) - Date.now()); set(v); fail(false)
  } catch { fail(true) }
 }
 const now = Date.now() + skew
 // Look often only while someone is waiting for the other side.
 const near = !!list?.classes.some((c) => ['open', 'live'].includes(phase(c, now, list.early)))
 useEffect(() => {
  void load()
  const timer = setInterval(() => { if (!document.hidden) void load() }, near ? 5000 : 20000)
  const back = () => { if (!document.hidden) void load() }
  document.addEventListener('visibilitychange', back)
  return () => { clearInterval(timer); document.removeEventListener('visibilitychange', back) }
 }, [near])
 useEffect(() => { const timer = setInterval(() => tick((n) => n + 1), 5000); return () => clearInterval(timer) }, [])

 const clock = (v: string | number) => new Date(v).toLocaleTimeString(ar ? 'ar-SA' : 'en-GB', {timeZone: 'Asia/' + zone, hour: '2-digit', minute: '2-digit'})
 async function absent(c: ClassRow, action: 'tutorAbsent' | 'studentAbsent') {
  const text = action === 'studentAbsent' ? tr('Close this class because the student did not come?', 'إغلاق الحصة لأن الطالب لم يحضر؟')
   : c.paid ? tr('Report that the tutor did not come? The lesson goes back to your package.', 'الإبلاغ عن عدم حضور المعلم؟ ستعود الحصة إلى باقتك.')
   : tr('Report that the tutor did not come? You can then book another free assessment.', 'الإبلاغ عن عدم حضور المعلم؟ يمكنك بعدها حجز تقييم مجاني آخر.')
  if (!confirm(text)) return
  await run('calendar', {action, id: c.id}); await load()
 }
 const title = (c: ClassRow) => c.kind === 'group' ? (ar && c.title_ar) || c.title : [
  c.paid ? tr('One-to-one lesson', 'حصة فردية') : tr('Free assessment', 'تقييم مجاني'), t.curricula[c.curriculum_slug as keyof typeof t.curricula]].filter(Boolean).join(' · ')
 const who = (c: ClassRow) => (role === 'tutor' ? [c.kind === 'group' ? tr('Group class', 'حصة جماعية') : t.grades[c.student_grade as keyof typeof t.grades]]
  : role === 'admin' ? [tr('Tutor: ', 'المعلم: ') + (c.tutor || '–'), c.family && tr('Family: ', 'الأسرة: ') + c.family]
  : [c.student, c.tutor && tr('with ', 'مع ') + c.tutor]).filter(Boolean).join(' · ')

 const rows = (list?.classes || []).filter((c) => role !== 'admin' || phase(c, now, list!.early) !== 'over' || !c.started_at || (c.kind === 'one' && !c.student_joined_at))
 // The nearest first. A class that is over but still needs something comes last, the newest on top.
 const sorted = home === undefined || !list ? [] : [...rows].sort((a, b) => {
  const x = rank[phase(a, now, list.early)], y = rank[phase(b, now, list.early)], gap = Date.parse(a.starts_at) - Date.parse(b.starts_at)
  return x - y || (x === rank.over ? -gap : gap)
 })
 const next = sorted[0] && phase(sorted[0], now, list!.early) !== 'over' ? sorted[0] : undefined
 // The week beside it already lists the later classes of today, so only those with something to do get a card.
 const deck = sorted.filter((c) => c === next || phase(c, now, list!.early) !== 'soon')
 const lane = (tone: string) => sorted.filter((c) => classStep(c, role, now, list!, tr, clock).tone === tone)
 // A class that nobody can save any more, from a day before today: kept, but out of the way of today's problems.
 const old = (c: ClassRow) => phase(c, now, list!.early) === 'over' && dayKey(c.starts_at, zone) < dayKey(now, zone)
 const earlier = role === 'admin' ? sorted.filter(old) : []
 const lanes: [string, string, string, ClassRow[]][] = role !== 'admin' || home === undefined || !list ? [] : [
  ['late', tr('Needs you', 'تحتاج إليك'), tr('No problem with any class today.', 'لا مشكلة في أي حصة اليوم.'), lane('late').filter((c) => !old(c))],
  ['act', tr('On now', 'جارية الآن'), tr('No class is on now.', 'لا توجد حصة جارية الآن.'), lane('act')],
  ['wait', tr('Next 24 hours', 'الساعات الـ٢٤ القادمة'), tr('No class in the next 24 hours.', 'لا توجد حصص خلال ٢٤ ساعة.'), lane('wait')],
 ]
 const noVideo = !!list && !list.video && role !== 'parent' && <p role="alert" className="bf-note">{tr('The video room is not set up on the server, so no class can start. An admin needs to add the LiveKit settings.', 'غرفة الفيديو غير مفعّلة على الخادم، لذا لا يمكن بدء أي حصة. على المشرف إضافة إعدادات LiveKit.')}</p>
 const countdown = (c: ClassRow) => {
  const p = phase(c, now, list!.early), minutes = Math.round((Date.parse(c.starts_at) - now) / 60000)
  if (p === 'live') return tr('On now', 'جارية الآن')
  if (minutes <= 0) return tr('Due now', 'حان الموعد')
  const h = Math.floor(minutes / 60), m = minutes % 60
  return tr('Starts in ', 'تبدأ بعد ') + [h && h + ' ' + tr('h', 'س'), (m || !h) && m + ' ' + tr('min', 'د')].filter(Boolean).join(' ')
 }
 const card = (c: ClassRow, big = false) => {
  const step = classStep(c, role, now, list!, tr, clock)
  return <article key={c.id + (c.learner_id || '')} className={'bf-card cl-' + step.tone + (big ? ' cl-hero' : '')} data-class={c.id}>
   <div className="bf-line"><h3>{title(c)}</h3><span className="bf-when">{when(c.starts_at, language, zone)} · {zone === 'Dubai' ? tr('Dubai', 'دبي') : tr('Riyadh', 'الرياض')}</span></div>
   {step.tag && <span className={'bf-tag cl-tag ' + step.tone}>{step.tag}</span>}
   <p className="bf-mute">{who(c)}</p>
   {big && <p className="cl-count">{countdown(c)}</p>}
   <div className="bf-next"><span role="status">{step.text}</span><div className="cl-do">
    {step.enter && (c.kind === 'one'
     ? <Lesson id={c.id} ar={ar} parent={role === 'parent'} name={title(c) || ''} enter={step.enter} started={!!c.started_at} left={load}/>
     : <button className="bf-btn" onClick={() => enter(c)}>{step.enter === 'join' ? tr('Join class', 'ادخل الحصة') : c.started_at ? tr('Back to class', 'العودة إلى الحصة') : tr('Start class', 'ابدأ الحصة')}</button>)}
    {step.absent && <button className="bf-btn quiet" disabled={busy} onClick={() => void absent(c, step.absent!)}>{step.absent === 'tutorAbsent' ? tr('Tutor did not come', 'لم يحضر المعلم') : tr('Student did not come', 'لم يحضر الطالب')}</button>}
    {step.report && <a className="bf-btn" href={'#dashboard/bookings/' + c.id}>{tr('Write report', 'اكتب التقرير')}</a>}
    {role === 'admin' && home !== undefined && c.kind === 'one' && <a className="bf-link" href={'#dashboard/bookings/' + c.id}>{tr('Open class', 'افتح الحصة')}</a>}
   </div></div>
  </article>
 }
 return <div className={'bf classes' + (home === undefined ? '' : ' cl-home')}>
  {failed && !list && <p role="alert" className="bf-note">{tr('Your classes could not be loaded. Trying again.', 'تعذر تحميل حصصك. نحاول مجدداً.')}</p>}
  {rows.length > 0 && home === undefined && <section className="bf-group" aria-label={tr('Classes', 'الحصص')}>
   <h2>{role === 'admin' ? tr('Classes to watch', 'حصص للمتابعة') : tr('Your next class', 'حصتك القادمة')}</h2>
   {noVideo}
   {rows.map((c) => card(c))}
  </section>}
  {!list && !failed && home !== undefined && <div className="cl-load" role="status"><span className="sr-only">{tr('Loading…', 'جارٍ التحميل…')}</span></div>}
  {list && home !== undefined && role !== 'admin' && <section aria-label={tr('Classes', 'الحصص')}>
   {rows.length > 0 && noVideo}
   {!next && home}
   {/* One flat list with stable keys, so an open classroom stays open when the order changes. */}
   {deck.length > 0 && <div className="cl-deck">{deck.map((c) => card(c, c === next))}</div>}
  </section>}
  {list && home !== undefined && role === 'admin' && <section aria-label={tr('Classes', 'الحصص')}>
   <h2>{tr('Classes to watch', 'حصص للمتابعة')}</h2>
   {rows.length > 0 && noVideo}
   <div className="cl-lanes">{lanes.map(([key, name, none, items]) => <div key={key} className="cl-lane"><h3>{name}<span className={'dh-count' + (key === 'late' && items.length ? ' act' : '')}>{items.length}</span></h3>
    {items.length ? (open.includes(key) ? items : items.slice(0, 3)).map((c) => card(c)) : <p className="dh-none">{none}</p>}
    {items.length > 3 && <button type="button" className="bf-link" aria-expanded={open.includes(key)} onClick={() => unfold(open.includes(key) ? open.filter((k) => k !== key) : [...open, key])}>{open.includes(key) ? tr('Show less', 'عرض أقل') : tr('Show all ', 'عرض الكل ') + items.length}</button>}</div>)}</div>
   {earlier.length > 0 && <details className="cl-earlier"><summary>{tr('Earlier misses', 'حصص فائتة سابقة')}<span className="dh-count">{earlier.length}</span></summary>
    <p className="bf-mute">{tr('From the last 7 days. A class leaves this list when someone reports the absence, or after 7 days.', 'من آخر ٧ أيام. تغادر الحصة هذه القائمة عند الإبلاغ عن الغياب أو بعد ٧ أيام.')}</p>
    <div className="cl-deck">{earlier.map((c) => card(c))}</div></details>}
  </section>}
  {guide && <Path early={list?.early ?? 10} wait={list?.wait ?? 15} open={!!list && !rows.length}/>}
  {group && <Suspense fallback="…"><Group ar={ar} session={{...group, learner_id: group.learner_id || '', title: title(group)!, available: true, seconds_present: 0, joined_at: ''} as Session} done={() => { enter(undefined); void load() }}/></Suspense>}
 </div>
}

/** Who does what, from booking to the weekly lessons. */
function Path({early, wait, open}: {early: number; wait: number; open: boolean}) {
 const tr = useTr(), {one, group, missed} = pathSteps(tr, early, wait)
 const steps = (name: string, rows: [string, string][]) => <div><h3>{name}</h3><ol className="cl-path">{rows.map(([side, text]) => <li key={side + text}><b className="bf-tag">{side}</b><span>{text}</span></li>)}</ol></div>
 return <details className="bf-card" open={open}><summary>{tr('How classes work: who does what', 'كيف تسير الحصص: من يفعل ماذا')}</summary>
  <div className="cl-paths">{steps(tr('One-to-one lessons', 'الحصص الفردية'), one)}{steps(tr('Live group courses', 'الدورات الجماعية المباشرة'), group)}</div>
  <p className="bf-mute">{missed}</p></details>
}

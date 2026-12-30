import {lazy, Suspense, useEffect, useState} from 'react'
import {useApp} from '../context/AppContext'
import {when} from '../lib/bidFlow'
import {classStep, pathSteps, phase, type ClassList, type ClassRow, type Role} from '../lib/classFlow'
import {useTr} from './BidFlow'
import {Lesson} from './Lesson'
import type {Session} from './Group'
import './bidflow.css'
import './classes.css'
const Group = lazy(() => import('./Group'))

type Run = (path?: string, body?: unknown) => Promise<void>

/** The classes of today with the one thing to do next. This is the only place where a class is started or joined. */
export function Classes({role, busy, run, guide = false}: {role: Role; busy: boolean; run: Run; guide?: boolean}) {
 const tr = useTr(), {language, currency, t} = useApp(), ar = language === 'ar'
 const zone = currency === 'AED' ? 'Dubai' : 'Riyadh'
 const [list, set] = useState<ClassList>(), [skew, setSkew] = useState(0), [, tick] = useState(0), [failed, fail] = useState(false)
 const [group, enter] = useState<ClassRow>()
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
 return <div className="bf classes">
  {failed && !list && <p role="alert" className="bf-note">{tr('Your classes could not be loaded. Trying again.', 'تعذر تحميل حصصك. نحاول مجدداً.')}</p>}
  {rows.length > 0 && <section className="bf-group" aria-label={tr('Classes', 'الحصص')}>
   <h2>{role === 'admin' ? tr('Classes to watch', 'حصص للمتابعة') : tr('Your next class', 'حصتك القادمة')}</h2>
   {!list!.video && role !== 'parent' && <p role="alert" className="bf-note">{tr('The video room is not set up on the server, so no class can start. An admin needs to add the LiveKit settings.', 'غرفة الفيديو غير مفعّلة على الخادم، لذا لا يمكن بدء أي حصة. على المشرف إضافة إعدادات LiveKit.')}</p>}
   {rows.map((c) => {
    const step = classStep(c, role, now, list!, tr, clock)
    return <article key={c.id + (c.learner_id || '')} className={'bf-card cl-' + step.tone} data-class={c.id}>
     <div className="bf-line"><h3>{title(c)}</h3><span className="bf-when">{when(c.starts_at, language, zone)} · {zone === 'Dubai' ? tr('Dubai', 'دبي') : tr('Riyadh', 'الرياض')}</span></div>
     <p className="bf-mute">{who(c)}</p>
     <div className="bf-next"><span role="status">{step.text}</span><div className="cl-do">
      {step.enter && (c.kind === 'one'
       ? <Lesson id={c.id} ar={ar} parent={role === 'parent'} name={title(c) || ''} enter={step.enter} started={!!c.started_at} left={load}/>
       : <button className="bf-btn" onClick={() => enter(c)}>{step.enter === 'join' ? tr('Join class', 'ادخل الحصة') : c.started_at ? tr('Back to class', 'العودة إلى الحصة') : tr('Start class', 'ابدأ الحصة')}</button>)}
      {step.absent && <button className="bf-btn quiet" disabled={busy} onClick={() => void absent(c, step.absent!)}>{step.absent === 'tutorAbsent' ? tr('Tutor did not come', 'لم يحضر المعلم') : tr('Student did not come', 'لم يحضر الطالب')}</button>}
      {step.report && <a className="bf-btn" href={'#dashboard/bookings/' + c.id}>{tr('Write report', 'اكتب التقرير')}</a>}
     </div></div>
    </article>
   })}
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

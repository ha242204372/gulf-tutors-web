import {useEffect, useState} from 'react'
import {createPortal} from 'react-dom'
import {CircleCheck, ClipboardPen, Clock3, Inbox, type LucideIcon} from 'lucide-react'
import {useApp} from '../context/AppContext'
import {boardColumns, dueIn, shownColumn, today, type ColumnKey, type HomeRow} from '../lib/home'
import {useTr} from './BidFlow'
import {Homework} from './Homework'
import {Modal} from './Modal'

type Run = (path?: string, body?: unknown) => Promise<void>
const icons: Record<ColumnKey, LucideIcon> = {give: ClipboardPen, todo: ClipboardPen, student: Clock3, mark: Inbox, tutor: Clock3, done: CircleCheck}
const SHOWN = 3
/** Where a piece of homework stands. It changes only when the server has saved the step. */
const step = (b?: HomeRow) => (!b?.homework ? 0 : b.homework.answer === null ? 1 : b.homework.score === null ? 2 : 3)

/** All homework in columns by where it stands. A card opens the same form as the Reports page. */
export function HomeworkBoard({rows, teacher, students, busy, run}: {rows: HomeRow[]; teacher: boolean; students: {id: string; nickname: string}[]; busy: boolean; run: Run}) {
 const tr = useTr(), {language, t} = useApp(), ar = language === 'ar'
 const [student, only] = useState(''), [picked, pick] = useState<ColumnKey>(), [all, showAll] = useState<ColumnKey[]>([])
 const [open, show] = useState<{id: string; step: number}>(), [refused, refuse] = useState(false), [saved, say] = useState('')
 const columns = boardColumns(student ? rows.filter((b) => b.learner_id === student) : rows, teacher)
 const names: Record<ColumnKey, [string, string]> = {
  give: [tr('To give', 'بانتظار الإرسال'), tr('No lesson is waiting for homework.', 'لا توجد حصة بانتظار واجب.')],
  student: [tr('With the student', 'لدى الطالب'), tr('No open homework.', 'لا توجد واجبات مفتوحة.')],
  mark: [tr('To mark', 'بانتظار التصحيح'), tr('Nothing to mark.', 'لا يوجد ما يحتاج إلى تصحيح.')],
  todo: [tr('To do', 'مطلوب حله'), tr('No homework to do now.', 'لا يوجد واجب مطلوب الآن.')],
  tutor: [tr('With the tutor', 'لدى المعلم'), tr('Nothing is waiting for marks.', 'لا يوجد ما ينتظر التصحيح.')],
  done: [tr('Marked', 'تم التصحيح'), tr('Marks from the last 30 days show here.', 'تظهر هنا درجات آخر ٣٠ يوماً.')],
 }
 const tab = picked && columns.some((c) => c.key === picked) ? picked : shownColumn(columns)
 const current = rows.find((b) => b.id === open?.id)
 const now = step(current)
 // The dialog closes by itself once the step is saved, and the card is then in its new column.
 useEffect(() => {
  if (!open || now === open.step) return
  show(undefined)
  say(now === 1 ? tr('Homework sent to the student.', 'أُرسل الواجب إلى الطالب.') : now === 2 ? tr('Answer sent to the tutor.', 'أُرسلت الإجابة إلى المعلم.') : tr('Marks shared with the family.', 'أُرسلت الدرجة إلى الأسرة.'))
 }, [open, now])

 const subject = (b: HomeRow) => t.subjects[b.subject as keyof typeof t.subjects] || t.curricula[b.curriculum_slug as keyof typeof t.curricula] || tr('Lesson', 'حصة')
 const who = (b: HomeRow) => teacher
  ? t.grades[b.student_grade as keyof typeof t.grades] || ''
  : [students.find((s) => s.id === b.learner_id)?.nickname, b.teacher_name].filter(Boolean).join(' · ')
 const date = (v: string) => new Date(v).toLocaleDateString(ar ? 'ar-SA-u-ca-gregory' : 'en-GB', {timeZone: 'Asia/Riyadh', day: 'numeric', month: 'short'})
 const due = (b: HomeRow) => {
  const days = dueIn(b.homework!.due_date, today())
  return days < 0 ? tr('Overdue since ', 'متأخر منذ ') + date(b.homework!.due_date) : days === 0 ? tr('Due today', 'التسليم اليوم') : days === 1 ? tr('Due tomorrow', 'التسليم غداً') : tr('Due ', 'التسليم ') + date(b.homework!.due_date)
 }
 const card = (key: ColumnKey, b: HomeRow) => {
  const w = b.homework, days = w ? dueIn(w.due_date, today()) : 0
  const action = {give: tr('Give homework', 'أرسل واجباً'), mark: tr('Mark it', 'صحّح الواجب'), todo: tr('Write the answer', 'اكتب الإجابة')}[key as 'give']
  return <li key={b.id}><button type="button" className="dh-task" onClick={() => { say(''); refuse(false); show({id: b.id, step: step(b)}) }}>
   <span className="dh-task-top"><b>{subject(b)}</b>
    {key === 'done' ? <span className="dh-score">{w!.score}<small>/100</small></span>
     : (key === 'todo' || key === 'student') && <span className={'dh-chip' + (days < 0 ? ' late' : days < 2 ? ' near' : '')}>{due(b)}</span>}</span>
   <span className="dh-task-who">{who(b)}</span>
   <span className="dh-task-text" dir="auto">{key === 'give' ? b.next_steps : key === 'mark' ? w!.answer : key === 'done' ? w!.feedback : w!.task}</span>
   {action && <span className="dh-task-do">{action}</span>}
  </button></li>
 }

 return <section className="dh-panel dh-homework" aria-label={tr('Homework', 'الواجبات')}>
  <div className="bf-line"><h2>{tr('Homework', 'الواجبات')}</h2><a className="bf-link" href="#dashboard/reports">{tr('All homework', 'كل الواجبات')}</a></div>
  {!teacher && students.length > 1 && <div className="bf-tabs" role="group" aria-label={tr('Student', 'الطالب')}>{[{id: '', nickname: tr('All students', 'كل الطلاب')}, ...students].map((s) => <button type="button" key={s.id} aria-pressed={student === s.id} onClick={() => only(s.id)}>{s.nickname}</button>)}</div>}
  <p role="status" className={saved ? 'dh-saved' : 'sr-only'}>{saved}</p>
  <div className="dh-switch" role="group" aria-label={tr('Homework by state', 'الواجبات حسب الحالة')}>{columns.map((c) => <button type="button" key={c.key} aria-pressed={tab === c.key} onClick={() => pick(c.key)}><b>{c.rows.length}</b>{names[c.key][0]}</button>)}</div>
  <div className="dh-board" data-columns={columns.length}>{columns.map((c) => {
   const Icon = icons[c.key], open = all.includes(c.key)
   return <div key={c.key} className={'dh-column' + (tab === c.key ? ' shown' : '')}>
    <h3><Icon aria-hidden="true"/>{names[c.key][0]}<span className={'dh-count' + (c.act && c.rows.length ? ' act' : '')}>{c.rows.length}</span></h3>
    {c.rows.length ? <ul>{(open ? c.rows : c.rows.slice(0, SHOWN)).map((b) => card(c.key, b))}</ul> : <p className="dh-none">{names[c.key][1]}</p>}
    {c.rows.length > SHOWN && <button type="button" className="bf-link" aria-expanded={open} onClick={() => showAll(open ? all.filter((k) => k !== c.key) : [...all, c.key])}>{open ? tr('Show less', 'عرض أقل') : tr('Show all ', 'عرض الكل ') + c.rows.length}</button>}
   </div>
  })}</div>
  {/* On the page itself: the dashboard pauses every animation inside it, which would keep the dialog invisible. */}
  {createPortal(<Modal open={!!open && !!current} title={current ? [subject(current), who(current)].filter(Boolean).join(' · ') : ''} onClose={() => show(undefined)}>
   {current && <div className="mq-account">
    {current.next_steps && <><b>{tr('Next steps from the lesson report', 'الخطوات التالية من تقرير الحصة')}</b><p dir="auto">{current.next_steps}</p></>}
    <Homework key={current.id} id={current.id} work={current.homework} teacher={teacher} ar={ar} busy={busy} run={async (path, body) => { refuse(false); await run(path, body); refuse(true) }}/>
    {refused && now === open?.step && !busy && <p role="alert" className="dh-refused">{tr('This was not saved. Remove links, emails and phone numbers, then try again.', 'لم يتم الحفظ. احذف الروابط والبريد وأرقام الهاتف ثم حاول مجدداً.')}</p>}
   </div>}
  </Modal>, document.body)}
 </section>
}

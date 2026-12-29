import {useState, type FormEvent} from 'react'
import {Pencil, Plus} from 'lucide-react'
import {useApp} from '../context/AppContext'
import {curricula, gradesByCurriculum, subjectsByCurriculum, type CurriculumId, type GradeId, type SubjectId} from '../data/tutors'
import {isComplete, studyTimes, timeName, type Student} from '../lib/student'
import {Chips, MultiChips} from './Chips'
import {useTr} from './BidFlow'

type Copy = ReturnType<typeof useApp>['t']
const curriculumName = (s: Student, t: Copy) => s.curriculum === 'other' ? s.other_curriculum || '' : t.curricula[s.curriculum as CurriculumId] || ''
export const subjectName = (id: string, s: Student, t: Copy) => id === 'other' ? s.other_subject || '' : t.subjects[id as SubjectId] || id
export const studentLine = (s: Student, t: Copy) => [curriculumName(s, t), t.grades[s.grade as GradeId]].filter(Boolean).join(' · ')

/** Student profiles: one card per child, and the form that adds or changes one. */
export function Students({learners, start, refresh}: {learners: Student[]; start?: string; refresh: () => Promise<void>}) {
 const tr = useTr(), {t} = useApp()
 const [open, edit] = useState(learners.some((s) => s.id === start) ? start! : learners.length ? '' : 'new')
 const [saved, note] = useState<{id: string; name: string}>()
 const editing = learners.find((s) => s.id === open)
 if (open) return <div className="bf students">
  <StudentForm key={open} student={editing} first={!learners.length} cancel={() => edit('')}
   done={async (id, name) => { await refresh(); note({id, name}); edit(''); window.scrollTo(0, 0) }}/>
 </div>
 return <div className="bf students">
  {saved && <div className="bf-card act" role="status"><h3>{saved.name} {tr('is saved.', 'تم حفظ ملفه.')}</h3>
   <div className="bf-next"><span>{tr('Post a request and tutors will send you bids.', 'أضف طلباً وسيرسل لك المعلمون عروضهم.')}</span><a className="bf-btn" href={'#jobs/new/' + saved.id}>{tr('Post a request', 'أضف طلباً')}</a></div></div>}
  {learners.map((s) => <article key={s.id} className="bf-card">
   <h3>{s.nickname}</h3>
   {studentLine(s, t) && <p className="bf-mute">{studentLine(s, t)}</p>}
   {isComplete(s) ? <>
    <div className="bf-tags">{s.subjects!.map((v) => <span key={v} className="bf-tag">{subjectName(v, s, t)}</span>)}</div>
    {!!s.study_times?.length && <p className="bf-mute bf-times">{tr('Study time: ', 'وقت الدراسة: ')}{s.study_times.map((v) => timeName(v, tr)).join(tr(', ', '، '))}</p>}
   </> : <p className="bf-mute">{tr('Add the class and subjects, and requests fill in by themselves.', 'أضف الصف والمواد لتُملأ الطلبات تلقائياً.')}</p>}
   <div className="bf-actions">
    {isComplete(s) && saved?.id !== s.id && <a className="bf-btn" href={'#jobs/new/' + s.id}>{tr('Post a request', 'أضف طلباً')}</a>}
    <button type="button" className={'bf-btn' + (isComplete(s) ? ' quiet' : '')} onClick={() => { note(undefined); edit(s.id) }}><Pencil size={17} aria-hidden="true"/>{isComplete(s) ? tr('Edit', 'تعديل') : tr('Add class and subjects', 'أضف الصف والمواد')}</button>
   </div>
  </article>)}
  <button type="button" className="bf-btn quiet" onClick={() => { note(undefined); edit('new') }}><Plus size={18} aria-hidden="true"/>{tr('Add another student', 'أضف طالباً آخر')}</button>
 </div>
}

function StudentForm({student, first, cancel, done}: {student?: Student; first: boolean; cancel: () => void; done: (id: string, name: string) => Promise<void>}) {
 const tr = useTr(), {t} = useApp()
 const [cur, choose] = useState(student?.curriculum || ''), [grade, level] = useState(student?.grade || '')
 const [subjects, study] = useState<string[]>(student?.subjects || []), [times, when] = useState<string[]>(student?.study_times || [])
 const [busy, wait] = useState(false), [error, fail] = useState('')
 const other = cur === 'other', known = (other ? 'igcse' : cur) as CurriculumId
 // Subjects and class that the new curriculum does not have are dropped.
 function swap(v: string) {
  choose(v)
  if (v === 'other') study(['other'])
  else study(subjects.filter((s) => s === 'other' ? cur !== 'other' : subjectsByCurriculum[v as CurriculumId].includes(s as SubjectId)))
  if (!gradesByCurriculum[v === 'other' ? 'igcse' : v as CurriculumId].includes(grade as GradeId)) level('')
 }
 async function submit(e: FormEvent<HTMLFormElement>) {
  e.preventDefault()
  const d = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
  if (!subjects.length) { fail(tr('Choose at least one subject.', 'اختر مادة واحدة على الأقل.')); return }
  wait(true); fail('')
  try {
   const r = await fetch('/api/family', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({
    action: student ? 'update' : 'create', id: student?.id, nickname: d.nickname,
    profile: {curriculum: cur, grade, subjects, times, other_curriculum: d.other_curriculum, other_subject: d.other_subject},
   })})
   if (!r.ok) {
    fail(r.status === 409 ? tr('You already have a student with this name.', 'لديك طالب بهذا الاسم.')
     : r.status === 400 ? tr('Check the name: letters only, 32 at most.', 'راجع الاسم: حروف فقط، ٣٢ حرفاً كحد أقصى.')
     : tr('Could not save. Try again.', 'تعذر الحفظ. حاول مجدداً.'))
    return
   }
   await done((await r.json()).id, d.nickname.trim())
  } catch { fail(tr('Could not connect. Try again.', 'تعذر الاتصال. حاول مجدداً.')) } finally { wait(false) }
 }
 return <form className="bf-card bf-form" onSubmit={submit} onChange={() => { if (error) fail('') }}>
  <div><h2>{student ? student.nickname : tr('Who will be learning?', 'من سيتعلم؟')}</h2>
   {!student && <p className="bf-mute">{tr('Tell us once. Your requests are then filled in for you.', 'أخبرنا مرة واحدة، ثم تُملأ طلباتك تلقائياً.')}</p>}</div>
  <label><span>{tr('Student’s first name', 'الاسم الأول للطالب')}</span><input name="nickname" required maxLength={32} defaultValue={student?.nickname} autoComplete="off"/><small className="bf-mute">{tr('Only you see the name. Tutors do not.', 'الاسم يظهر لك فقط، ولا يراه المعلمون.')}</small></label>
  <Chips name="curriculum" legend={t.finder.curriculum} value={cur} change={swap} options={[...curricula.map((v) => [v, t.curricula[v]] as [string, string]), ['other', tr('Other', 'أخرى')]]}/>
  {other && <label><span>{tr('Which course?', 'أي منهج؟')}</span><input name="other_curriculum" required maxLength={120} defaultValue={student?.other_curriculum || ''}/></label>}
  {cur && <Chips name="grade" legend={tr('Class', 'الصف')} value={grade} change={level} options={gradesByCurriculum[known].map((v) => [v, t.grades[v]])}/>}
  {cur && !other && <MultiChips name="subjects" legend={tr('Subjects', 'المواد')} hint={tr('Choose all that need help.', 'اختر كل ما يحتاج إلى مساعدة.')} value={subjects} change={study} options={[...subjectsByCurriculum[known].map((v) => [v, t.subjects[v]] as [string, string]), ['other', tr('Other', 'أخرى')]]}/>}
  {subjects.includes('other') && <label><span>{tr('Which subject?', 'أي مادة؟')}</span><input name="other_subject" required maxLength={120} defaultValue={student?.other_subject || ''}/></label>}
  {cur && <MultiChips name="times" legend={tr('Best study time (optional)', 'أفضل وقت للدراسة (اختياري)')} value={times} change={when} options={studyTimes.map((v) => [v, timeName(v, tr)])}/>}
  {error && <p role="alert" className="bf-error">{error}</p>}
  <div className="bf-actions"><button className="bf-btn" disabled={busy}>{busy ? tr('Saving…', 'جارٍ الحفظ…') : tr('Save student', 'حفظ الطالب')}</button>
   {first ? <a className="bf-link" href="#dashboard/home">{tr('Skip for now', 'تخطَّ الآن')}</a> : <button type="button" className="bf-link" onClick={cancel}>{tr('Cancel', 'إلغاء')}</button>}</div>
 </form>
}

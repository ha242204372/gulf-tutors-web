import { brand } from '../config/brand'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { curricula, type CurriculumId, type GradeId, type Tutor } from '../data/tutors'
import { useApp } from '../context/AppContext'
import { postBooking } from '../lib/api'
import { isValidEmail, isValidPhone, whatsappUrl } from '../lib/whatsapp'
import { Modal } from './Modal'
import { spokenTime } from './SampleCalendar'

type AssessmentModalProps = {
  open: boolean
  tutor: Tutor | null
  /** The result of the level check. It fills in the form and goes into the notes. */
  check?: { curriculum: CurriculumId; grade: GradeId; femaleOnly: boolean; text: string }
  onClose: () => void
}

const allGrades: GradeId[] = ['g6-8', 'g9-10', 'g11-12', 'university', 'adult']

export function AssessmentModal({ open, tutor, check, onClose }: AssessmentModalProps) {
  const { t, language, finder, currency } = useApp()
  // From a sample profile only the time counts. The sample itself is never sent as the wanted tutor.
  const wanted = tutor?.wanted ? spokenTime(tutor.wanted, currency === 'AED' ? 'Dubai' : 'Riyadh', language === 'ar') : ''
  const [grade, setGrade] = useState(finder.grade)
  const [curriculum, setCurriculum] = useState(finder.curriculum)
  const [otherCurriculum, setOtherCurriculum] = useState('')
  const [gender, setGender] = useState(finder.femaleOnly ? 'female' : 'any')
  const [parentName, setParentName] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [email, setEmail] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!open) return
    setGrade(check?.grade || finder.grade)
    setCurriculum(check?.curriculum || finder.curriculum || tutor?.curricula[0] || '')
    setGender((check ? check.femaleOnly : finder.femaleOnly) ? 'female' : 'any')
    setParentName('')
    setWhatsapp('')
    setEmail('')
    setNotes('')
    setError('')
    setDone(false)
  }, [open, finder.grade, finder.curriculum, finder.femaleOnly, tutor, check])

  const summary = useMemo(() => {
    const tutorLine = tutor && !tutor.preview ? `${tutor.name[language]} · ` : wanted ? `${wanted} · ` : ''
    const curriculumLabel = curriculum === 'other' ? otherCurriculum || '—' : curriculum ? t.curricula[curriculum as CurriculumId] : '—'
    const gradeLabel = grade ? t.grades[grade as GradeId] : '—'
    return `${tutorLine}${parentName} · ${curriculumLabel} · ${gradeLabel}`
  }, [tutor, wanted, language, parentName, curriculum, otherCurriculum, grade, t])

  function resetAndClose() {
    setDone(false)
    setError('')
    onClose()
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!parentName.trim() || !grade || !curriculum || (curriculum === 'other' && !otherCurriculum.trim())) {
      setError(t.assessment.required)
      return
    }
    const phoneOk = whatsapp.trim() ? isValidPhone(whatsapp) : false
    const emailOk = email.trim() ? isValidEmail(email) : false
    if (!phoneOk && !emailOk) {
      setError(t.assessment.invalidContact)
      return
    }
    setError('')
    const result = await postBooking({
      tutor_slug: tutor && !tutor.preview ? tutor.id : null,
      parent_name: parentName.trim(),
      parent_whatsapp: whatsapp.trim() || null,
      parent_email: email.trim() || null,
      student_grade: grade,
      curriculum_slug: curriculum,
      other_curriculum: curriculum === 'other' ? otherCurriculum.trim() : null,
      preferred_gender: gender,
      notes: [wanted && (language === 'ar' ? 'الموعد المفضل: ' : 'Preferred time: ') + wanted, check?.text, notes.trim()].filter(Boolean).join('\n') || null,
    })
    if(result==='unavailable'){
      setError(language==='ar'?'لم يتم الحفظ. الخدمة غير متاحة.':'Service offline. Nothing was saved.')
      return
    }
    if (result === 'error') {
      setError(t.assessment.submitError)
      return
    }
    setDone(true)
  }

  const handoff = whatsappUrl(t.whatsapp.defaultMessage)
  return (
    <Modal open={open} title={done ? t.assessment.successTitle : t.assessment.title} onClose={resetAndClose}>
      {done ? (
        <div className="space-y-4">
          <p className="text-sm leading-6 text-[var(--vz-text-2)]">{t.assessment.successBody}</p>
          <p className="rounded-2xl bg-[var(--vz-surface-2)] px-4 py-3 text-sm text-[var(--vz-text)]">{summary}</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            {brand.whatsappNumber && <a href={handoff}
              target="_blank"
              rel="noreferrer"
              className="rounded-2xl bg-emerald px-4 py-3 text-center text-sm font-semibold text-white"
            >
              {t.assessment.whatsappHandoff}
            </a>}
            <button
              type="button"
              onClick={resetAndClose}
              className="rounded-2xl border border-[var(--vz-border)] px-4 py-3 text-sm font-semibold text-[var(--vz-text)]"
            >
              {t.assessment.close}
            </button>
          </div>
        </div>
      ) : (
        <form className="space-y-3" onSubmit={handleSubmit} noValidate>
          <p className="text-sm text-[var(--vz-text-2)]">{t.assessment.subtitle}</p>
          {tutor ? (
            <p className="rounded-2xl bg-[var(--vz-surface-2)] px-3 py-2 text-sm font-medium text-[var(--vz-text)]">{tutor.preview ? wanted : tutor.name[language]}</p>
          ) : null}
          {tutor?.preview && <p className="text-sm text-[var(--vz-text-2)]">{language === 'ar' ? 'سيبحث فريقنا عن معلم حقيقي في هذا الموعد ثم يتواصل معك.' : 'Our team will look for a real tutor at this time and contact you.'}</p>}
          {check && <p className="rounded-2xl bg-[var(--vz-highlight-soft)] px-3 py-2 text-sm text-[var(--vz-text)]"><b>{t.check.attached}</b><span className="mt-1 block whitespace-pre-line">{check.text}</span></p>}
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-[var(--vz-text)]">{t.assessment.curriculum}</span>
            <select
              className="w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5"
              value={curriculum}
              onChange={(event) => setCurriculum(event.target.value)}
            >
              <option value="">{t.finder.any}</option>
              {curricula.map((id) => (
                <option key={id} value={id}>
                  {t.curricula[id as CurriculumId]}
                </option>
              ))}
              <option value="other">{language === 'ar' ? 'أخرى (حدد)' : 'Other (please specify)'}</option>
            </select>
            {curriculum === 'other' && (
              <input
                className="mt-2 w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5"
                maxLength={120}
                value={otherCurriculum}
                onChange={(event) => setOtherCurriculum(event.target.value)}
                placeholder={language === 'ar' ? 'اكتب المنهج أو المادة' : 'Type the course or curriculum'}
              />
            )}
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-[var(--vz-text)]">{t.assessment.grade}</span>
            <select
              className="w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5"
              value={grade}
              onChange={(event) => setGrade(event.target.value)}
            >
              <option value="">{t.finder.any}</option>
              {allGrades.map((id) => (
                <option key={id} value={id}>
                  {t.grades[id]}
                </option>
              ))}
            </select>
          </label>
          <fieldset className="text-sm">
            <legend className="mb-1 font-medium text-[var(--vz-text)]">{t.assessment.gender}</legend>
            <div className="flex flex-wrap gap-2">
              {[
                ['any', t.assessment.genderAny],
                ['female', t.assessment.genderFemale],
                ['male', t.assessment.genderMale],
              ].map(([value, label]) => (
                <label key={value} className="flex items-center gap-2 rounded-full border border-[var(--vz-border)] px-3 py-1.5">
                  <input
                    type="radio"
                    name="gender"
                    className="accent-emerald"
                    checked={gender === value}
                    onChange={() => setGender(value)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-[var(--vz-text)]">{t.assessment.parentName}</span>
            <input
              className="w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5"
              value={parentName}
              onChange={(event) => setParentName(event.target.value)}
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-[var(--vz-text)]">{t.assessment.whatsapp}</span>
            <input
              className="ltr-isolate w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5"
              value={whatsapp}
              onChange={(event) => setWhatsapp(event.target.value)}
              inputMode="tel"
              dir="ltr"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-[var(--vz-text)]">{t.assessment.email}</span>
            <input
              className="ltr-isolate w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              dir="ltr"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-[var(--vz-text)]">{t.assessment.notes}</span>
            <textarea
              className="min-h-20 w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </label>
          {error ? <p className="text-sm text-red-700">{error} {brand.whatsappNumber && <a className="underline" href={"https://wa.me/"+brand.whatsappNumber}>WhatsApp</a>}</p> : null}
          <button type="submit" className="w-full rounded-2xl bg-[var(--vz-accent)] px-4 py-3 text-sm font-semibold text-[var(--vz-accent-text)]">
            {t.assessment.submit}
          </button>
        </form>
      )}
    </Modal>
  )
}

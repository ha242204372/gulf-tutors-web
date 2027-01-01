import { brand } from '../config/brand'
import { useEffect, useState, type FormEvent } from 'react'
import { curricula, type CurriculumId, type SubjectId } from '../data/tutors'
import { useApp } from '../context/AppContext'
import { postTutorApplication } from '../lib/api'
import { homeOf } from '../lib/country'
import { isValidEmail, isValidPhone } from '../lib/whatsapp'
import { Modal } from './Modal'

type TutorApplyModalProps = {
  open: boolean
  onClose: () => void
}

const allSubjects: SubjectId[] = [
  'maths',
  'physics',
  'chemistry',
  'biology',
  'english',
  'arabic',
  'quran',
  'qudurat-quant',
  'qudurat-verbal',
  'tahsili',
]

export function TutorApplyModal({ open, onClose }: TutorApplyModalProps) {
  const { t, language } = useApp()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [country, setCountry] = useState('')
  const [gender, setGender] = useState('')
  const [years, setYears] = useState('')
  const [qualifications, setQualifications] = useState('')
  const [demo, setDemo] = useState('')
  const [selectedSubjects, setSelectedSubjects] = useState<SubjectId[]>([])
  const [selectedCurricula, setSelectedCurricula] = useState<CurriculumId[]>([])
  const [otherCurriculumOn, setOtherCurriculumOn] = useState(false)
  const [otherCurriculum, setOtherCurriculum] = useState('')
  const [otherSubjectOn, setOtherSubjectOn] = useState(false)
  const [otherSubject, setOtherSubject] = useState('')
  const [permit, setPermit] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [unlinked, setUnlinked] = useState(false)

  // A tutor who just signed up has already typed these.
  useEffect(() => {
    if (!open) return
    let current = true
    fetch('/api/workspace').then((r) => (r.ok ? r.json() : null)).then((data) => {
      const user = data?.user
      if (!current || user?.role !== 'tutor') return
      setName((v) => v || user.display_name || '')
      setEmail((v) => v || user.email)
      setWhatsapp((v) => v || user.whatsapp || '')
    }).catch(() => {})
    return () => { current = false }
  }, [open])

  function toggleSubject(id: SubjectId) {
    setSelectedSubjects((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  function toggleCurriculum(id: CurriculumId) {
    setSelectedCurricula((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  function resetForm() {
    setName('')
    setEmail('')
    setWhatsapp('')
    setCountry('')
    setGender('')
    setYears('')
    setQualifications('')
    setDemo('')
    setSelectedSubjects([])
    setSelectedCurricula([])
    setOtherCurriculumOn(false)
    setOtherCurriculum('')
    setOtherSubjectOn(false)
    setOtherSubject('')
    setPermit('')
    setAgreed(false)
    setDone(false)
    setError('')
  }

  function handleClose() {
    resetForm()
    onClose()
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const yearsExperience = Number(years)
    const valid =
      name.trim() &&
      country.trim() &&
      (gender === 'female' || gender === 'male') &&
      Number.isFinite(yearsExperience) &&
      yearsExperience >= 0 &&
      qualifications.trim() &&
      demo.trim() &&
      agreed &&
      isValidEmail(email) &&
      isValidPhone(whatsapp) &&
      (selectedSubjects.length > 0 || (otherSubjectOn && otherSubject.trim())) &&
      (selectedCurricula.length > 0 || (otherCurriculumOn && otherCurriculum.trim()))
    if (!valid) {
      setError(t.tutorForm.required)
      return
    }
    setError('')
    const result = await postTutorApplication({
      full_name: name.trim(),
      email: email.trim(),
      whatsapp: whatsapp.trim(),
      country: country.trim(),
      gender,
      curricula: [...selectedCurricula, ...(otherCurriculumOn ? ['other'] : [])],
      subjects: [...selectedSubjects, ...(otherSubjectOn ? ['other'] : [])],
      other_curriculum: otherCurriculumOn ? otherCurriculum.trim() : '',
      other_subject: otherSubjectOn ? otherSubject.trim() : '',
      qualifications: qualifications.trim(),
      years_experience: yearsExperience,
      demo_availability: demo.trim(),
      permit_number: permit.trim(),
    })
    if(result==='unavailable'){
      setError(language==='ar'?'لم يتم الحفظ. الخدمة غير متاحة.':'Service offline. Nothing was saved.')
      return
    }
    if (result === 'error') {
      setError(t.tutorForm.submitError)
      return
    }
    setUnlinked(result === 'unlinked')
    setDone(true)
    window.dispatchEvent(new Event('applied'))
  }

  const home = homeOf(country)
  const place = home === 'pakistan' ? 'other' : home

  return (
    <Modal open={open} title={done ? t.tutorForm.successTitle : t.tutorForm.title} onClose={handleClose}>
      {done ? (
        <div className="space-y-4">
          <p className="text-sm leading-6 text-[var(--vz-text-2)]">{t.tutorForm.successBody}</p>
          {unlinked && (
            <div className="rounded-2xl bg-[var(--vz-surface-2)] p-4 text-sm leading-6 text-[var(--vz-text)]">
              <p>
                {t.tutorForm.accountNeeded} <bdi dir="ltr">{email.trim()}</bdi>
              </p>
              <a href="#signup/tutor" onClick={handleClose} className="mt-2 inline-flex min-h-11 items-center font-bold text-[var(--vz-accent-2)] underline">
                {t.tutorForm.accountCreate}
              </a>
            </div>
          )}
          {!unlinked && (
            <a href="#dashboard/applications" onClick={handleClose} className="me-3 inline-flex min-h-12 items-center rounded-2xl bg-[var(--vz-pop)] px-5 py-3 text-sm font-semibold text-[var(--vz-pop-text)]">
              {language === 'ar' ? 'ارفع مستنداتك' : 'Upload your documents'}
            </a>
          )}
          <button
            type="button"
            onClick={handleClose}
            className="rounded-2xl bg-[var(--vz-accent)] px-4 py-3 text-sm font-semibold text-[var(--vz-accent-text)]"
          >
            {t.tutorForm.close}
          </button>
        </div>
      ) : (
        <form className="space-y-3" onSubmit={handleSubmit} noValidate>
          <p className="text-sm text-[var(--vz-text-2)]">{t.tutorForm.subtitle}</p>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-[var(--vz-text)]">{t.tutorForm.name}</span>
            <input
              className="w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-[var(--vz-text)]">{t.tutorForm.email}</span>
              <input
                className="ltr-isolate w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                type="email"
                dir="ltr"
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-[var(--vz-text)]">{t.tutorForm.whatsapp}</span>
              <input
                className="ltr-isolate w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5"
                value={whatsapp}
                onChange={(event) => setWhatsapp(event.target.value)}
                dir="ltr"
                inputMode="tel"
              />
            </label>
          </div>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-[var(--vz-text)]">{t.tutorForm.country}</span>
            <input
              className="w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5"
              value={country}
              onChange={(event) => setCountry(event.target.value)}
            />
          </label>
          {place && (
            <div className="grid gap-3 rounded-2xl bg-[var(--vz-highlight-soft)] p-4 text-sm text-[var(--vz-text)]">
              <p className="leading-6">
                {place === 'uae' ? t.tutorForm.permitUae : place === 'saudi' ? t.tutorForm.permitSaudi : t.tutorForm.permitOther}{' '}
                {place !== 'other' && (
                  <a className="font-bold underline underline-offset-4" target="_blank" rel="noreferrer" href={place === 'uae' ? 'https://mohre.gov.ae/en/services/private-tutor-licensing' : 'https://www.hrsd.gov.sa/en/ministry-services/services/1065686'}>
                    {t.tutorForm.permitLink}
                  </a>
                )}
              </p>
              <label className="block">
                <span className="mb-1 block font-medium">{t.tutorForm.permit}</span>
                <input
                  className="w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5"
                  maxLength={60}
                  value={permit}
                  onChange={(event) => setPermit(event.target.value)}
                />
              </label>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-[var(--vz-text)]">{t.tutorForm.gender}</span>
              <select
                className="w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5"
                value={gender}
                onChange={(event) => setGender(event.target.value)}
              >
                <option value="">{t.tutorForm.genderSelect}</option>
                <option value="female">{t.tutorForm.genderFemale}</option>
                <option value="male">{t.tutorForm.genderMale}</option>
              </select>
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-[var(--vz-text)]">{t.tutorForm.years}</span>
              <input
                className="w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5"
                value={years}
                onChange={(event) => setYears(event.target.value)}
                inputMode="numeric"
              />
            </label>
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-[var(--vz-text)]">{t.tutorForm.curricula}</legend>
            <div className="flex flex-wrap gap-2">
              {curricula.map((id) => (
                <label key={id} className="flex items-center gap-2 rounded-full border border-[var(--vz-border)] px-3 py-1.5 text-xs">
                  <input
                    type="checkbox"
                    className="accent-emerald"
                    checked={selectedCurricula.includes(id)}
                    onChange={() => toggleCurriculum(id)}
                  />
                  {t.curricula[id]}
                </label>
              ))}
              <label className="flex items-center gap-2 rounded-full border border-[var(--vz-border)] px-3 py-1.5 text-xs">
                <input type="checkbox" className="accent-emerald" checked={otherCurriculumOn} onChange={() => setOtherCurriculumOn(!otherCurriculumOn)} />
                {language==='ar'?'أخرى (حدد)':'Other (please specify)'}
              </label>
            </div>
            {otherCurriculumOn && (
              <input
                maxLength={120}
                value={otherCurriculum}
                onChange={(event) => setOtherCurriculum(event.target.value)}
                placeholder={language==='ar'?'اكتب المادة أو المنهج':'Type the course or curriculum'}
                className="mt-2 w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5 text-sm"
              />
            )}
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-[var(--vz-text)]">{t.tutorForm.subjects}</legend>
            <div className="flex flex-wrap gap-2">
              {allSubjects.map((id) => (
                <label key={id} className="flex items-center gap-2 rounded-full border border-[var(--vz-border)] px-3 py-1.5 text-xs">
                  <input
                    type="checkbox"
                    className="accent-emerald"
                    checked={selectedSubjects.includes(id)}
                    onChange={() => toggleSubject(id)}
                  />
                  {t.subjects[id]}
                </label>
              ))}
              <label className="flex items-center gap-2 rounded-full border border-[var(--vz-border)] px-3 py-1.5 text-xs">
                <input type="checkbox" className="accent-emerald" checked={otherSubjectOn} onChange={() => setOtherSubjectOn(!otherSubjectOn)} />
                {language==='ar'?'أخرى (حدد)':'Other (please specify)'}
              </label>
            </div>
            {otherSubjectOn && (
              <input
                maxLength={120}
                value={otherSubject}
                onChange={(event) => setOtherSubject(event.target.value)}
                placeholder={language==='ar'?'اكتب المادة أو المنهج':'Type the course or curriculum'}
                className="mt-2 w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5 text-sm"
              />
            )}
          </fieldset>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-[var(--vz-text)]">{t.tutorForm.qualifications}</span>
            <textarea
              className="min-h-20 w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5"
              value={qualifications}
              onChange={(event) => setQualifications(event.target.value)}
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-[var(--vz-text)]">{t.tutorForm.demo}</span>
            <input
              className="w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5"
              value={demo}
              onChange={(event) => setDemo(event.target.value)}
              placeholder={t.tutorForm.demoPlaceholder}
            />
          </label>
          <label className="flex items-start gap-3 text-sm text-[var(--vz-text)]">
            <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-emerald" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />
            <span>{t.tutorForm.permitAgree}</span>
          </label>
          {error ? <p className="text-sm text-red-700">{error} {brand.whatsappNumber && <a className="underline" href={"https://wa.me/"+brand.whatsappNumber}>WhatsApp</a>}</p> : null}
          <button type="submit" className="w-full rounded-2xl bg-emerald px-4 py-3 text-sm font-semibold text-white">
            {t.tutorForm.submit}
          </button>
        </form>
      )}
    </Modal>
  )
}

import {
  curricula,
  gradesByCurriculum,
  openTimes,
  subjectsByCurriculum,
  tutorCountries,
  type CurriculumId,
  type GradeId,
  type OpenTime,
  type SubjectId,
} from '../data/tutors'
import { useApp } from '../context/AppContext'

export function TutorFinder() {
  const { t, finder, setFinder, resetFinder, currency, language } = useApp()
  const curriculum = finder.curriculum as CurriculumId | ''
  const subjects = curriculum ? subjectsByCurriculum[curriculum] : (Object.keys(t.subjects) as SubjectId[])
  const grades = curriculum ? gradesByCurriculum[curriculum] : (Object.keys(t.grades) as GradeId[])

  return (
    <form
      className="card-shadow rounded-3xl border border-[var(--vz-border)] bg-[var(--vz-surface)] p-4 pb-6 sm:p-6"
      onSubmit={(event) => {
        event.preventDefault()
        document.getElementById('tutors')?.scrollIntoView({ behavior: 'smooth' })
      }}
    >
      <div className="mb-4 flex items-center justify-between gap-3 pe-14 sm:pe-0">
        <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-[var(--vz-accent-2)]">{t.finder.title}</h2>
        <button type="button" onClick={resetFinder} className="min-h-11 px-2 text-sm text-[var(--vz-text-2)] hover:text-[var(--vz-text)]">
          {t.finder.reset}
        </button>
      </div>
      <label className="mb-4 flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl bg-[var(--vz-highlight-soft)] px-4 py-3 text-[var(--vz-text)]">
        <input
          type="checkbox"
          className="h-5 w-5 shrink-0 accent-emerald"
          checked={finder.femaleOnly}
          onChange={(event) => setFinder({ femaleOnly: event.target.checked })}
        />
        <span>
          <b className="block text-base">{t.finder.femaleOnly}</b>
          <span className="block text-sm text-[var(--vz-text-2)]">{t.finder.femaleNote}</span>
        </span>
      </label>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium text-[var(--vz-text)]">{t.finder.curriculum}</span>
          <select
            className="w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5 text-ink outline-none focus:border-emerald"
            value={finder.curriculum}
            onChange={(event) =>
              setFinder({ curriculum: event.target.value, subject: '', grade: '' })
            }
          >
            <option value="">{t.finder.any}</option>
            {curricula.map((id) => (
              <option key={id} value={id}>
                {t.curricula[id]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium text-[var(--vz-text)]">{t.finder.subject}</span>
          <select
            className="w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5 text-ink outline-none focus:border-emerald"
            value={finder.subject}
            onChange={(event) => setFinder({ subject: event.target.value })}
          >
            <option value="">{t.finder.any}</option>
            {subjects.map((id) => (
              <option key={id} value={id}>
                {t.subjects[id]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium text-[var(--vz-text)]">{t.finder.grade}</span>
          <select
            className="w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5 text-ink outline-none focus:border-emerald"
            value={finder.grade}
            onChange={(event) => setFinder({ grade: event.target.value })}
          >
            <option value="">{t.finder.any}</option>
            {grades.map((id) => (
              <option key={id} value={id}>
                {t.grades[id]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium text-[var(--vz-text)]">{t.finder.from}</span>
          <select
            className="w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5 text-ink outline-none focus:border-emerald"
            value={finder.from}
            onChange={(event) => setFinder({ from: event.target.value })}
          >
            <option value="">{t.finder.any}</option>
            {tutorCountries.map(([en, ar]) => (
              <option key={en} value={en}>
                {language === 'ar' ? ar : en}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium text-[var(--vz-text)]">{t.finder.when}</span>
          <select
            className="w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5 text-ink outline-none focus:border-emerald"
            value={finder.when}
            onChange={(event) => setFinder({ when: event.target.value as OpenTime | '' })}
          >
            <option value="">{t.finder.any}</option>
            {openTimes.map((id) => (
              <option key={id} value={id}>
                {t.finder.times[id]}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="text-sm md:col-span-2">
          <legend className="mb-1.5 font-medium text-[var(--vz-text)]">{t.finder.price} ({currency})</legend>
          <div className="grid grid-cols-2 gap-3">
            {(['priceMin', 'priceMax'] as const).map((key) => (
              <input
                key={key}
                type="number"
                inputMode="numeric"
                min={0}
                step={50}
                aria-label={`${t.finder[key]} (${currency})`}
                placeholder={t.finder[key]}
                className="w-full rounded-2xl border border-[var(--vz-border)] bg-paper px-3 py-2.5 text-ink outline-none focus:border-emerald"
                value={finder[key]}
                onChange={(event) => setFinder({ [key]: event.target.value })}
              />
            ))}
          </div>
        </fieldset>
      </div>
      <button
        type="submit"
        className="mt-4 w-full rounded-2xl bg-[var(--vz-accent)] px-4 py-3 text-sm font-semibold text-[var(--vz-accent-text)] hover:bg-[var(--vz-accent-hover)] sm:w-auto"
      >
        {t.finder.search}
      </button>
    </form>
  )
}

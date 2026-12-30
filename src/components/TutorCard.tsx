import {Profile} from './Profile'
import { brand } from '../config/brand'
import type { Tutor } from '../data/tutors'
import { useApp } from '../context/AppContext'
import { formatMoney } from '../lib/format'
import { whatsappUrl } from '../lib/whatsapp'

type TutorCardProps = {
  sample: boolean
  tutor: Tutor
  onBook: (tutor: Tutor) => void
}

export function TutorCard({ sample, tutor, onBook }: TutorCardProps) {
  const { language, currency, t } = useApp()
  const price = currency === 'SAR' ? tutor.monthlyFromSar : tutor.monthlyFromAed
  const inquiry = sample ? t.whatsapp.defaultMessage : t.whatsapp.tutorMessage.replace('{name}', tutor.name[language])

  const passed = tutor.checks?.length ?? 0
  // The badge says only what an admin has ticked for this tutor.
  const badge = sample ? (language === 'ar' ? 'ملف تجريبي' : 'Sample profile') : passed ? t.vetting.passed.replace('{n}', String(passed)) : t.vetting.reviewed
  return (
    <article className="card-shadow flex h-full flex-col items-center rounded-3xl border border-[var(--vz-border)] bg-[var(--vz-surface)] p-6 text-center">
      <div
        className="tutor-avatar flex h-20 w-20 items-center justify-center rounded-full text-xl font-bold ring-4 ring-[var(--vz-surface-2)]"
        aria-hidden="true"
      >
        {tutor.initials}
      </div>

      <h3 className="mt-4 text-lg font-semibold text-[var(--vz-text)]">{tutor.name[language]}</h3>
      <p className="mt-1 text-sm text-[var(--vz-text-2)]">
        {tutor.origin[language]} · {t.tutors.languages}: {tutor.languages[language]}
      </p>
      {!sample && !!tutor.rating?.count && (
        <b className="mt-2 text-sm text-[var(--vz-accent-2)]">★ {tutor.rating.average} · {tutor.rating.count} {language === 'ar' ? 'تقييمات' : 'ratings'}</b>
      )}

      <p className="mt-3 text-sm font-medium leading-6 text-[var(--vz-text)]">{tutor.result[language]}</p>

      <div className="mt-5 grid w-full grid-cols-2 border-y border-[var(--vz-border)] py-3">
        <div>
          <small className="block text-xs text-[var(--vz-text-2)]">{t.tutors.from}</small>
          <b className="text-lg font-bold text-[var(--vz-text)]">{formatMoney(price, currency, language)}</b>
        </div>
        <div>
          <small className="block text-xs text-[var(--vz-text-2)]">{language === 'ar' ? 'الحالة' : 'Status'}</small>
          <span className="text-sm font-semibold text-[var(--vz-accent-2)]">{badge}</span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {tutor.curricula.map((id) => (
          <span key={id} className="rounded-full bg-[var(--vz-surface-2)] px-2.5 py-1 text-xs font-medium text-[var(--vz-text)]">
            {t.curricula[id]}
          </span>
        ))}
        {tutor.subjects.map((id) => (
          <span key={id} className="rounded-full border border-[var(--vz-border-strong)] px-2.5 py-1 text-xs text-[var(--vz-text-2)]">
            {t.subjects[id]}
          </span>
        ))}
        {tutor.gender === 'female' ? (
          <span className="rounded-full bg-[var(--vz-surface-2)] px-2.5 py-1 text-xs font-semibold text-[var(--vz-text)]">{t.tutors.female}</span>
        ) : null}
      </div>

      <Profile tutor={tutor} sample={sample} onRequest={() => onBook(tutor)} />
      <div className="mt-auto grid w-full gap-2 pt-5 sm:grid-cols-2">
        {!sample?<Profile tutor={tutor} sample={false} booking onRequest={() => onBook(tutor)}/>:<button
          type="button"
          onClick={() => onBook(tutor)}
          className="rounded-2xl bg-[var(--vz-accent)] px-3 py-2.5 text-sm font-semibold text-[var(--vz-accent-text)] hover:bg-[var(--vz-accent-hover)]"
        >
          {t.tutors.book}
        </button>}
        {brand.whatsappNumber && <a href={whatsappUrl(inquiry)}
          target="_blank"
          rel="noreferrer"
          className="rounded-2xl border border-[var(--vz-border-strong)] px-3 py-2.5 text-center text-sm font-semibold text-[var(--vz-text)] hover:bg-[var(--vz-surface-2)]"
        >
          {t.tutors.whatsapp}
        </a>}
      </div>
    </article>
  )
}

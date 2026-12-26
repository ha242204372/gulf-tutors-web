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

  return (
    <article className="card-shadow flex h-full flex-col rounded-3xl border border-sand-dark bg-white p-5">
      <div className="flex items-start gap-4">
        <div
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-lg font-bold text-white"
          style={{ background: tutor.accent }}
          aria-hidden="true"
        >
          {tutor.initials}
        </div>
        <div className="min-w-0">
          <h3 className="text-lg font-semibold text-[var(--vz-text)]">{tutor.name[language]}</h3>
          {!sample&&!!tutor.rating?.count&&<b className="text-sm text-emerald">★ {tutor.rating.average} · {tutor.rating.count} {language==='ar'?'تقييمات':'ratings'}</b>}
          <p className="text-sm text-[var(--vz-text-2)]">
            {tutor.origin[language]} · {t.tutors.languages}: {tutor.languages[language]}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {tutor.curricula.map((id) => (
          <span key={id} className="rounded-full bg-[var(--vz-surface-2)] px-2.5 py-1 text-xs font-medium text-[var(--vz-text)]">
            {t.curricula[id]}
          </span>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {tutor.subjects.map((id) => (
          <span key={id} className="rounded-full border border-sand-dark px-2.5 py-1 text-xs text-[var(--vz-text-2)]">
            {t.subjects[id]}
          </span>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <span className="rounded-full bg-[var(--vz-accent)]/10 px-2.5 py-1 text-xs font-semibold text-[var(--vz-accent)]">
          {sample ? (language==='ar'?'ملف تجريبي':'Sample profile') : t.tutors.verified}
        </span>
        {tutor.gender === 'female' ? (
          <span className="rounded-full bg-[var(--vz-surface-2)] px-2.5 py-1 text-xs font-semibold text-[var(--vz-text)]">{t.tutors.female}</span>
        ) : null}
      </div>

      <p className="mt-4 text-sm font-medium leading-6 text-[var(--vz-text)]">{tutor.result[language]}</p>

      <p className="mt-4 text-sm text-[var(--vz-text-2)]">
        {t.tutors.from}{' '}
        <span className="text-lg font-bold text-[var(--vz-text)]">{formatMoney(price, currency, language)}</span>
      </p>

      <Profile tutor={tutor} sample={sample} />
      <div className="mt-5 grid gap-2 pe-12 sm:grid-cols-2 sm:pe-0">
        {!sample?<Profile tutor={tutor} sample={false} booking/>:<button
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

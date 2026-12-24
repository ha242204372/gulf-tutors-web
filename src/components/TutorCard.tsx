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
          <h3 className="text-lg font-semibold text-navy">{tutor.name[language]}</h3>
          {!sample&&!!tutor.rating?.count&&<b className="text-sm text-emerald">★ {tutor.rating.average} · {tutor.rating.count} {language==='ar'?'تقييمات':'ratings'}</b>}
          <p className="text-sm text-muted">
            {tutor.origin[language]} · {t.tutors.languages}: {tutor.languages[language]}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {tutor.curricula.map((id) => (
          <span key={id} className="rounded-full bg-sand px-2.5 py-1 text-xs font-medium text-navy">
            {t.curricula[id]}
          </span>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {tutor.subjects.map((id) => (
          <span key={id} className="rounded-full border border-sand-dark px-2.5 py-1 text-xs text-muted">
            {t.subjects[id]}
          </span>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <span className="rounded-full bg-emerald/10 px-2.5 py-1 text-xs font-semibold text-emerald-dark">
          {sample ? (language==='ar'?'ملف تجريبي':'Sample profile') : t.tutors.verified}
        </span>
        {tutor.gender === 'female' ? (
          <span className="rounded-full bg-navy/10 px-2.5 py-1 text-xs font-semibold text-navy">{t.tutors.female}</span>
        ) : null}
      </div>

      <p className="mt-4 text-sm font-medium leading-6 text-navy">{tutor.result[language]}</p>

      <p className="mt-4 text-sm text-muted">
        {t.tutors.from}{' '}
        <span className="text-lg font-bold text-navy">{formatMoney(price, currency, language)}</span>
      </p>

      <Profile tutor={tutor} sample={sample} />
      <div className="mt-5 grid gap-2 pe-12 sm:grid-cols-2 sm:pe-0">
        {!sample?<Profile tutor={tutor} sample={false} booking/>:<button
          type="button"
          onClick={() => onBook(tutor)}
          className="rounded-2xl bg-emerald px-3 py-2.5 text-sm font-semibold text-white hover:bg-emerald-dark"
        >
          {t.tutors.book}
        </button>}
        {brand.whatsappNumber && <a href={whatsappUrl(inquiry)}
          target="_blank"
          rel="noreferrer"
          className="rounded-2xl border border-navy/15 px-3 py-2.5 text-center text-sm font-semibold text-navy hover:bg-sand"
        >
          {t.tutors.whatsapp}
        </a>}
      </div>
    </article>
  )
}

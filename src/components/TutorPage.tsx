import { useEffect, useState } from 'react'
import { useApp } from '../context/AppContext'
import { brand } from '../config/brand'
import type { Tutor } from '../data/tutors'
import { fetchApiTutors } from '../lib/api'
import { mapApiTutor } from '../lib/mapTutor'
import { useHead } from '../lib/useRoute'
import { NotFound } from './NotFound'
import { TutorCard } from './TutorCard'
import { TutorTrust } from './TutorTrust'

/** One tutor at their own address, /tutors/<name>, so the profile can be shared and found in search. */
export function TutorPage({ slug, onBook }: { slug: string; onBook: (tutor: Tutor) => void }) {
  const { language } = useApp()
  const ar = language === 'ar'
  const [tutor, set] = useState<Tutor | null>()
  const [failed, fail] = useState(false)
  useEffect(() => {
    let active = true
    void fetchApiTutors().then((rows) => {
      if (!active) return
      if (!rows) return fail(true)
      const row = rows.find((r) => r.slug === slug)
      set(row ? mapApiTutor(row) : null)
    })
    return () => {
      active = false
    }
  }, [slug])
  useHead(`${tutor ? tutor.name[language] : ar ? 'معلم' : 'Tutor'} | ${brand.name[language]}`, undefined, tutor === null)
  if (tutor === null) return <NotFound tutor />
  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 py-12 sm:px-6">
      <a href="/tutors" className="inline-flex min-h-11 items-center font-semibold text-[var(--vz-accent-2)]">{ar ? 'جميع المعلمين' : 'All tutors'}</a>
      {failed ? (
        <p role="alert">{ar ? 'تعذر تحميل الملف. حدّث الصفحة.' : 'The profile could not be loaded. Refresh the page.'}</p>
      ) : !tutor ? (
        <p role="status">{ar ? 'جارٍ التحميل…' : 'Loading…'}</p>
      ) : (
        <>
          <TutorTrust tutor={tutor} />
          <TutorCard plain sample={!!tutor.sample} tutor={tutor} onBook={onBook} />
          {tutor.bio && <p className="mt-6 leading-7 text-[var(--vz-text-2)]" dir="auto">{(ar && tutor.bioAr) || tutor.bio}</p>}
        </>
      )}
    </main>
  )
}

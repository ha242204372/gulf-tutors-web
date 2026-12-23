import { useEffect, useState } from 'react'
import { tutors as fallbackTutors, type CurriculumId, type GradeId, type SubjectId, type Tutor } from '../data/tutors'
import { useApp } from '../context/AppContext'
import { fetchApiTutors } from '../lib/api'
import { mapApiTutor } from '../lib/mapTutor'
import { TutorCard } from './TutorCard'

type TutorGridProps = {
  onBook: (tutor: Tutor) => void
}

export function TutorGrid({ onBook }: TutorGridProps) {
  const { t, finder } = useApp()
  const [tutors, setTutors] = useState<Tutor[]>(fallbackTutors)

  useEffect(() => {
    let cancelled = false
    fetchApiTutors().then((rows) => {
      if (!cancelled && rows && rows.length > 0) {
        setTutors(rows.map(mapApiTutor))
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  const filtered = tutors.filter((tutor) => {
    if (finder.curriculum && !tutor.curricula.includes(finder.curriculum as CurriculumId)) return false
    if (finder.subject && !tutor.subjects.includes(finder.subject as SubjectId)) return false
    if (finder.grade && !tutor.grades.includes(finder.grade as GradeId)) return false
    if (finder.femaleOnly && tutor.gender !== 'female') return false
    return true
  })

  return (
    <section id="tutors" className="mx-auto max-w-6xl px-4 py-16 pb-24 sm:px-6">
      <div className="max-w-2xl">
        <h2 className="text-3xl font-bold tracking-tight text-navy">{t.tutors.heading}</h2>
        <p className="mt-3 text-muted">{t.tutors.sub}</p>
      </div>
      {filtered.length === 0 ? (
        <p className="mt-10 rounded-3xl border border-sand-dark bg-white p-6 text-muted">{t.tutors.empty}</p>
      ) : (
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {filtered.map((tutor) => (
            <TutorCard key={tutor.id} tutor={tutor} onBook={onBook} />
          ))}
        </div>
      )}
    </section>
  )
}

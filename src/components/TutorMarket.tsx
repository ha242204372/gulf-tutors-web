import { useState } from 'react'
import type { Tutor } from '../data/tutors'
import { AssessmentModal } from './AssessmentModal'
import { TutorFinder } from './TutorFinder'
import { TutorGrid } from './TutorGrid'

/** The tutor marketplace inside a parent's dashboard: the same search and cards as the public page. */
export function TutorMarket() {
  const [open, show] = useState(false)
  const [tutor, pick] = useState<Tutor | null>(null)
  return (
    <>
      <TutorFinder />
      <div className="-mx-4 sm:-mx-6">
        <TutorGrid onBook={(next) => { pick(next); show(true) }} />
      </div>
      <AssessmentModal open={open} tutor={tutor} onClose={() => { show(false); pick(null) }} />
    </>
  )
}

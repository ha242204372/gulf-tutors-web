import { useState } from 'react'
import { ApplySection } from './components/ApplySection'
import { AssessmentModal } from './components/AssessmentModal'
import { Footer } from './components/Footer'
import { Hero } from './components/Hero'
import { Navbar } from './components/Navbar'
import { Pricing } from './components/Pricing'
import { TrustSafety } from './components/TrustSafety'
import { TutorApplyModal } from './components/TutorApplyModal'
import { TutorGrid } from './components/TutorGrid'
import { WhatsAppFloat } from './components/WhatsAppFloat'
import type { Tutor } from './data/tutors'

export default function App() {
  const [assessmentOpen, setAssessmentOpen] = useState(false)
  const [applyOpen, setApplyOpen] = useState(false)
  const [selectedTutor, setSelectedTutor] = useState<Tutor | null>(null)

  function openAssessment(tutor?: Tutor) {
    setSelectedTutor(tutor ?? null)
    setAssessmentOpen(true)
  }

  return (
    <div className="min-h-screen bg-paper pb-28">
      <Navbar onBook={() => openAssessment()} />
      <Hero />
      <TutorGrid onBook={(tutor) => openAssessment(tutor)} />
      <Pricing onBook={() => openAssessment()} />
      <TrustSafety />
      <ApplySection onApply={() => setApplyOpen(true)} />
      <Footer />
      <WhatsAppFloat />
      <AssessmentModal
        open={assessmentOpen}
        tutor={selectedTutor}
        onClose={() => {
          setAssessmentOpen(false)
          setSelectedTutor(null)
        }}
      />
      <TutorApplyModal open={applyOpen} onClose={() => setApplyOpen(false)} />
    </div>
  )
}

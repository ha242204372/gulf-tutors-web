import { Market } from './components/Market'
import { Workspace } from './components/Workspace'
import { useState,useEffect } from 'react'
import { ApplySection } from './components/ApplySection'
import { AssessmentModal } from './components/AssessmentModal'
import { Footer } from './components/Footer'
import { Hero } from './components/Hero'
import { Bootcamp } from './components/Bootcamp'
import { HowItWorks } from './components/HowItWorks'
import { TutorFinder } from './components/TutorFinder'
import { Navbar } from './components/Navbar'
import { Pricing } from './components/Pricing'
import { TrustSafety } from './components/TrustSafety'
import { TutorApplyModal } from './components/TutorApplyModal'
import { TutorGrid } from './components/TutorGrid'
import { WhatsAppFloat } from './components/WhatsAppFloat'
import type { Tutor } from './data/tutors'

export default function App() {
  const [jobs,showJobs]=useState(location.hash.startsWith('#jobs'))
  const [desk,setDesk]=useState((location.hash.startsWith('#dashboard')||location.hash.startsWith('#academy')))
  useEffect(()=>{function changed(){showJobs(location.hash.startsWith('#jobs'));setDesk((location.hash.startsWith('#dashboard')||location.hash.startsWith('#academy')));requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView())}window.addEventListener('hashchange',changed);return()=>window.removeEventListener('hashchange',changed)},[])
  // Unknown until the first answer from the server, so requests do not flash the signed-out page.
  const [signedIn,setSession]=useState<boolean>()
  const shell=desk||jobs&&signedIn!==false
  const [assessmentOpen, setAssessmentOpen] = useState(false)
  const [applyOpen, setApplyOpen] = useState(false)
  const [selectedTutor, setSelectedTutor] = useState<Tutor | null>(null)

  function openAssessment(tutor?: Tutor) {
    setSelectedTutor(tutor ?? null)
    setAssessmentOpen(true)
  }

  return (
    <div className="min-h-screen bg-[var(--vz-bg)]">
      <Workspace onSession={setSession} />
      {!shell&&<>
      <Navbar signedIn={!!signedIn} />
      {jobs?<Market/>:<>
      <Hero />
      <HowItWorks />
      <div className="mx-auto max-w-6xl px-4 sm:px-6" id="finder"><TutorFinder /></div>
      <TutorGrid onBook={(tutor) => openAssessment(tutor)} />

      <Pricing onBook={() => openAssessment()} />
      <div className="h-16" />
      <Bootcamp onBook={() => openAssessment()} />
      <TrustSafety />
      <ApplySection onApply={() => setApplyOpen(true)} />
      <Footer />
      <WhatsAppFloat />
      </>}
      <AssessmentModal
        open={assessmentOpen}
        tutor={selectedTutor}
        onClose={() => {
          setAssessmentOpen(false)
          setSelectedTutor(null)
        }}
      />
      <TutorApplyModal open={applyOpen} onClose={() => setApplyOpen(false)} />
      </>}
    </div>
  )
}

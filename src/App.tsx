import { Market } from './components/Market'
import { Workspace } from './components/Workspace'
import { useState,useEffect } from 'react'
import { ApplySection } from './components/ApplySection'
import { AssessmentModal } from './components/AssessmentModal'
import { Footer } from './components/Footer'
import { Hero } from './components/Hero'
import { Bootcamp } from './components/Bootcamp'
import { ReportProof } from './components/ReportProof'
import { TrustBar } from './components/TrustBar'
import { HowItWorks } from './components/HowItWorks'
import { LandingPage, type LandingPageData } from './components/LandingPage'
import { NotFound } from './components/NotFound'
import { TutorFinder } from './components/TutorFinder'
import { TutorPage } from './components/TutorPage'
import { BackToTop, Motion } from './components/Motion'
import { Navbar } from './components/Navbar'
import { Pricing } from './components/Pricing'
import { TrustSafety } from './components/TrustSafety'
import { TutorApplyModal } from './components/TutorApplyModal'
import { TutorGrid } from './components/TutorGrid'
import { WhatsAppFloat } from './components/WhatsAppFloat'
import { brand } from './config/brand'
import { useApp } from './context/AppContext'
import type { Tutor } from './data/tutors'
import { landingPages } from './lib/route'
import { useHead, useRoute } from './lib/useRoute'
import { authView } from './lib/signin'

export default function App() {
  const { language } = useApp()
  const ar = language === 'ar'
  const route = useRoute()
  const { view, hash, page, slug, path } = route
  useEffect(() => {
    const id = location.hash.slice(1)
    if (!id) return
    const show = () => document.getElementById(id)?.scrollIntoView()
    // The tutor cards load after the page is drawn and push the sections below them down.
    // Stay on the section until the page stops growing or the visitor moves.
    const grown = new ResizeObserver(show)
    grown.observe(document.body)
    const moves = ['wheel', 'touchstart', 'pointerdown', 'keydown']
    const stop = () => { grown.disconnect(); clearTimeout(timer); moves.forEach((m) => window.removeEventListener(m, stop)) }
    const timer = setTimeout(stop, 6000)
    moves.forEach((m) => window.addEventListener(m, stop, { passive: true }))
    return stop
  }, [route])
  // Unknown until the first answer from the server, so requests do not flash the signed-out page.
  const [signedIn,setSession]=useState<boolean>()
  const auth=!!authView(hash),jobs=view==='home'&&hash.startsWith('#jobs'),desk=view==='home'&&hash.startsWith('#dashboard')
  // The dashboard and the sign-in page fill the screen. Nothing of the public page stays behind them.
  const covered=auth||desk||jobs&&signedIn!==false
  const [assessmentOpen, setAssessmentOpen] = useState(false)
  const [applyOpen, setApplyOpen] = useState(false)
  const [selectedTutor, setSelectedTutor] = useState<Tutor | null>(null)
  // A signed-in tutor opens the form from the dashboard.
  useEffect(() => {
    const start = () => setApplyOpen(true)
    window.addEventListener('apply-open', start)
    return () => window.removeEventListener('apply-open', start)
  }, [])

  const name = brand.name[language]
  const screen = auth ? (ar ? 'الحساب' : 'Account') : desk ? (ar ? 'لوحة التحكم' : 'Dashboard') : jobs ? (ar ? 'الطلبات والعروض' : 'Requests and bids') : view === 'missing' ? (ar ? 'الصفحة غير موجودة' : 'Page not found') : ''
  useHead(view === 'tutor' ? null : screen ? `${screen} | ${name}` : page?.title[language] ?? name, page?.description[language], view === 'missing')

  function openAssessment(tutor?: Tutor) {
    setSelectedTutor(tutor ?? null)
    setAssessmentOpen(true)
  }
  const landing = landingPages.find((p) => p.path === path)

  return (
    <div className={'min-h-screen bg-[var(--vz-bg)]' + (covered || jobs ? '' : ' site-live')}>
      {!covered&&<Navbar signedIn={!!signedIn} />}
      <Workspace onSession={setSession} />
      {!covered&&<>
      {jobs?<Market/>:view==='home'?<>
      <Hero />
      <TrustBar />
      <HowItWorks />
      <ReportProof onBook={() => openAssessment()} />
      <div data-reveal className="mx-auto max-w-6xl px-4 pt-16 sm:px-6" id="finder"><TutorFinder /></div>
      <TutorGrid onBook={(tutor) => openAssessment(tutor)} />

      <Pricing onBook={() => openAssessment()} />
      <div className="h-16" />
      <Bootcamp onBook={() => openAssessment()} />
      <TrustSafety />
      <ApplySection onApply={() => setApplyOpen(true)} />
      </>:view==='tutors'?<div className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
        <h1 className="mb-6 text-3xl font-bold text-[var(--vz-text)]">{ar ? 'ابحث عن معلم' : 'Find a tutor'}</h1>
        <TutorFinder />
        <div className="-mx-4 sm:-mx-6"><TutorGrid onBook={openAssessment} /></div>
      </div>:view==='tutor'?<TutorPage key={slug} slug={slug!} onBook={openAssessment}/>
      :view==='landing'&&landing?<LandingPage page={landing as unknown as LandingPageData} />
      :view==='missing'?<NotFound />:null}
      {!jobs&&<Footer />}
      {!jobs&&<WhatsAppFloat key={path} />}
      {!jobs&&<><BackToTop /><Motion page={path} /></>}
      <AssessmentModal
        open={assessmentOpen}
        tutor={selectedTutor}
        onClose={() => {
          setAssessmentOpen(false)
          setSelectedTutor(null)
        }}
      />
      </>}
      <TutorApplyModal open={applyOpen} onClose={() => setApplyOpen(false)} />
    </div>
  )
}

import { useEffect, useState } from 'react'
import type { CurriculumId, GradeId, SubjectId, Tutor } from '../data/tutors'
import { useApp } from '../context/AppContext'
import { fetchApiTutors } from '../lib/api'
import { mapApiTutor } from '../lib/mapTutor'
import { tutorCardId, visibleTutors } from '../lib/tutorSearch'
import { TutorCard } from './TutorCard'

type TutorGridProps = {
  onBook: (tutor: Tutor) => void
}

export function TutorGrid({ onBook }: TutorGridProps) {
  const { t, finder, resetFinder, language, currency } = useApp()
  type Match={slug:string,saved:boolean,soon:boolean,familiar:boolean}
  const [matches,update]=useState<Match[]>([]),[parent,allow]=useState(false),[only,filter]=useState(false),[notice,note]=useState('')
  const ar=language==='ar'
  const match=(id:string)=>matches.find(m=>m.slug===id)
  const score=(id:string)=>Number(!!match(id)?.familiar)*2+Number(!!match(id)?.soon)
  async function discover(){
   try{const r=await fetch('/api/discover');const d=await r.json();update(d.items);allow(d.parent)}catch{update([]);allow(false)}
  }
  async function save(slug:string){
   try{
    const r=await fetch('/api/favourite',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slug,save:!match(slug)?.saved})})
    if(!r.ok)throw Error()
    await discover();note('')
   }catch{note(ar?'تعذر الحفظ':'Could not save tutor')}
  }
  useEffect(()=>{void discover();window.addEventListener('session-change',discover);return()=>window.removeEventListener('session-change',discover)},[])
  const [state,settle]=useState<'loading'|'ready'|'error'>('loading')
  // Six tutors first, so the landing page stays short. A search always shows every match.
  const [every,showEvery]=useState(false)
  // A link to one card (#tutor-name, from the site search) must find it, so no filter may hide it.
  useEffect(()=>{const all=()=>{if(!location.hash.startsWith('#tutor-'))return;showEvery(true);filter(false);resetFinder()};all();window.addEventListener('hashchange',all);return()=>window.removeEventListener('hashchange',all)},[resetFinder])
  const [published, setTutors] = useState<Tutor[]>([])
  // Sample cards fill the section only while the server says that no tutor is published.
  const samples = state === 'ready' && published.length === 0
  const tutors = samples ? visibleTutors(published) : published

  useEffect(() => {
    let cancelled = false
    const refresh=()=>fetchApiTutors().then((rows) => {
      if (cancelled) return
      settle(rows ? 'ready' : 'error')
      if (rows) setTutors(rows.map(mapApiTutor))
    })
    refresh();window.addEventListener("session-change",refresh)
    return () => {
      window.removeEventListener("session-change",refresh)
      cancelled = true
    }
  }, [])

  const filtered = tutors.filter((tutor) => {
    if (finder.curriculum && !tutor.curricula.includes(finder.curriculum as CurriculumId)) return false
    if (finder.subject && !tutor.subjects.includes(finder.subject as SubjectId)) return false
    if (finder.grade && !tutor.grades.includes(finder.grade as GradeId)) return false
    if (finder.femaleOnly && tutor.gender !== 'female') return false
    if (finder.from && !tutor.origin.en.toLowerCase().includes(finder.from.toLowerCase())) return false
    const price = currency === 'SAR' ? tutor.monthlyFromSar : tutor.monthlyFromAed
    if (finder.priceMin && price < Number(finder.priceMin)) return false
    if (finder.priceMax && price > Number(finder.priceMax)) return false
    if (finder.when && !tutor.open?.includes(finder.when)) return false
    return !parent||!only||!!match(tutor.id)?.saved
  }).sort((a,b)=>score(b.id)-score(a.id))

  const searching=!!(finder.curriculum||finder.subject||finder.grade||finder.femaleOnly||finder.from||finder.priceMin||finder.priceMax||finder.when||only)
  const shown=every||searching?filtered:filtered.slice(0,6)

  return (
    <section data-reveal id="tutors" className="mx-auto max-w-6xl px-4 py-16 pb-24 sm:px-6">
      <div className="max-w-2xl">
        <h2 className="text-3xl font-bold tracking-tight text-[var(--vz-text)]">{t.tutors.heading}</h2>
        {published.length>0&&<p className="mt-3 text-[var(--vz-text-2)]">{language==='ar'?'اختر معلماً واحجز تقييماً':'Choose a tutor to request an assessment.'}</p>}
      </div>
      {(samples||state==='error')&&(
        <div className="mt-6 rounded-[20px] border border-[var(--vz-border)] bg-[var(--vz-surface)] p-6 sm:p-8">
          <p className="max-w-2xl leading-7 text-[var(--vz-text-2)]">{state === 'error'
            ? (ar ? 'تعذر تحميل قائمة المعلمين الآن. يمكنك إضافة طلبك وسيصلك الرد.' : 'The tutor list could not be loaded right now. You can still post your request.')
            : (ar ? 'نراجع حالياً ملفات المعلمين قبل نشرها. أضف طلبك وسيرسل لك المعلمون المعتمدون عروضهم.' : 'We are checking tutor profiles before we publish them. Post your request and approved tutors will send you their bids.')}</p>
          <a href="#jobs/new" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[var(--vz-pop)] px-5 font-semibold text-[var(--vz-pop-text)] hover:bg-[var(--vz-pop-hover)]">{ar ? 'أضف طلباً' : 'Post a request'}</a>
        </div>
      )}
      {samples&&<p className="mt-8 leading-7 text-[var(--vz-text-2)]">{ar?'الملفات أدناه أمثلة. اختر موعداً في أي منها وسنبحث لك عن معلم حقيقي.':'The profiles below are samples. Pick a time on any of them and we will look for a real tutor for you.'}</p>}
      {parent&&published.length>0&&<div className="mt-4"><button className="min-h-11 rounded-xl bg-[var(--vz-accent)] px-5 py-2 text-[var(--vz-accent-text)]" aria-pressed={only} onClick={()=>filter(!only)}>{only?(ar?'جميع المعلمين':'Show all tutors'):(ar?'المفضلة':'♥ Favourites')+' · '+matches.filter(m=>m.saved).length}</button><p role="status">{notice}</p></div>}
      {state === 'loading' ? (
        <p role="status" className="mt-10 text-[var(--vz-text-2)]">{ar ? 'جارٍ تحميل المعلمين…' : 'Loading tutors…'}</p>
      ) : tutors.length === 0 ? null : filtered.length === 0 ? (
        <div className="mt-10 rounded-[20px] border border-[var(--vz-border)] bg-[var(--vz-surface)] p-6">
          <p className="text-[var(--vz-text-2)]">{t.tutors.empty}</p>
          <a href="#jobs/new" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-[var(--vz-accent)] px-5 font-semibold text-[var(--vz-accent-text)] hover:bg-[var(--vz-accent-hover)]">{ar ? 'أضف طلباً' : 'Post a request'}</a>
        </div>
      ) : (
        <div className={(samples ? 'mt-4' : 'mt-10') + ' grid gap-5 md:grid-cols-2'}>
          {shown.map((tutor) => (
            <div key={tutor.id} id={tutorCardId(tutor.id)} className="flex flex-col scroll-mt-28 rounded-3xl transition-shadow">{parent&&!tutor.preview&&<div className="flex items-center justify-between gap-2 p-2 text-sm text-[var(--vz-accent-2)]"><span>{match(tutor.id)?.familiar?(ar?'نفس المنهج والصف':'Matches a previous grade and curriculum'):''} {match(tutor.id)?.soon?(ar?' · متاح هذا الأسبوع':' · Available within 7 days'):''}</span><button aria-pressed={!!match(tutor.id)?.saved} onClick={()=>save(tutor.id)} className="rounded-full border px-3 py-2 font-bold">{match(tutor.id)?.saved?(ar?'♥ محفوظ':'♥ Saved'):(ar?'♡ حفظ':'♡ Save')}</button></div>}<TutorCard sample={!!tutor.sample} tutor={tutor} onBook={onBook} /></div>
          ))}
        </div>
      )}
      {shown.length<filtered.length&&<div className="mt-8 text-center"><button type="button" onClick={()=>showEvery(true)} className="min-h-11 rounded-xl border border-[var(--vz-border-strong)] px-6 font-semibold text-[var(--vz-text)]">{ar?'عرض جميع المعلمين':'Show all tutors'} ({filtered.length})</button></div>}
    </section>
  )
}

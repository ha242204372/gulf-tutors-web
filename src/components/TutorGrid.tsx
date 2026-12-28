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
  const { t, finder, language } = useApp()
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
  const [sample,mark]=useState(true)
  const [tutors, setTutors] = useState<Tutor[]>(fallbackTutors)

  useEffect(() => {
    let cancelled = false
    const refresh=()=>fetchApiTutors().then((rows) => {
      if(!cancelled&&rows?.length===0){mark(true);setTutors(fallbackTutors)}
      if (!cancelled && rows && rows.length > 0) {
        mark(false);setTutors(rows.map(mapApiTutor))
      }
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
    return !parent||!only||!!match(tutor.id)?.saved
  }).sort((a,b)=>score(b.id)-score(a.id))

  return (
    <section id="tutors" className="mx-auto max-w-6xl px-4 py-16 pb-24 sm:px-6">
      <div className="max-w-2xl">
        <h2 className="text-3xl font-bold tracking-tight text-[var(--vz-text)]">{t.tutors.heading}</h2>
        {sample&&<p className="mt-2 text-sm text-[var(--vz-text-2)]">{language==="ar"?"نماذج تجريبية فقط":"Illustrative profiles and results · Request a verified match"}</p>}
        {!sample&&<p className="mt-3 text-[var(--vz-text-2)]">{language==='ar'?'اختر معلماً واحجز تقييماً':'Choose a tutor to request an assessment.'}</p>}
      </div>
      {parent&&!sample&&<div className="mt-4"><button className="rounded-full bg-[var(--vz-accent)] px-5 py-2 text-[var(--vz-accent-text)]" aria-pressed={only} onClick={()=>filter(!only)}>{only?(ar?'جميع المعلمين':'Show all tutors'):(ar?'المفضلة':'♥ Favourites')+' · '+matches.filter(m=>m.saved).length}</button><p role="status">{notice}</p></div>}
      {filtered.length === 0 ? (
        <p className="mt-10 rounded-3xl border border-[var(--vz-border)] bg-[var(--vz-surface)] p-6 text-[var(--vz-text-2)]">{t.tutors.empty}</p>
      ) : (
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {filtered.map((tutor) => (
            <div key={tutor.id} id={`tutor-${tutor.id}`} className="flex flex-col scroll-mt-28 rounded-3xl transition-shadow">{parent&&!sample&&<div className="flex items-center justify-between gap-2 p-2 text-sm text-emerald"><span>{match(tutor.id)?.familiar?(ar?'نفس المنهج والصف':'Matches a previous grade and curriculum'):''} {match(tutor.id)?.soon?(ar?' · متاح هذا الأسبوع':' · Available within 7 days'):''}</span><button aria-pressed={!!match(tutor.id)?.saved} onClick={()=>save(tutor.id)} className="rounded-full border px-3 py-2 font-bold">{match(tutor.id)?.saved?(ar?'♥ محفوظ':'♥ Saved'):(ar?'♡ حفظ':'♡ Save')}</button></div>}<TutorCard sample={sample} tutor={tutor} onBook={onBook} /></div>
          ))}
        </div>
      )}
    </section>
  )
}

import {useEffect, useMemo, useState} from 'react'
import {Search, X} from 'lucide-react'
import {useApp} from '../context/AppContext'
import {tutors as fallbackTutors, type Tutor} from '../data/tutors'
import {fetchApiTutors} from '../lib/api'
import {mapApiTutor} from '../lib/mapTutor'
import {normalise, search, type Hit} from '../lib/search'

// Site pages that can be found from the search box, in both languages.
const PAGES = [
 {href: '#tutors', en: 'Tutors', ar: 'المعلمون'},
 {href: '#academy', en: 'Live courses', ar: 'دورات مباشرة'},
 {href: '#jobs', en: 'Marketplace Hub', ar: 'مركز السوق'},
 {href: '#packages', en: 'Packages', ar: 'الباقات'},
 {href: '#safety', en: 'Trust & safety', ar: 'الثقة والأمان'},
 {href: '#apply', en: 'Teach with us', ar: 'درّس معنا'},
 {href: '#dashboard/home', en: 'Dashboard', ar: 'لوحة التحكم'},
]

export function GlobalSearch() {
 const {language, t} = useApp()
 const ar = language === 'ar'
 const [open, setOpen] = useState(false)
 const [query, setQuery] = useState('')
 const [apiTutors, setApiTutors] = useState<Tutor[] | null>(null)

 useEffect(() => {
  let alive = true
  fetchApiTutors().then((rows) => {
   if (alive && rows?.length) setApiTutors(rows.map(mapApiTutor))
  }).catch(() => {})
  return () => { alive = false }
 }, [])

 useEffect(() => {
  const onKey = (e: KeyboardEvent) => {
   const typing = (e.target as HTMLElement)?.closest?.('input,textarea,select,[contenteditable=true]')
   if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
    e.preventDefault()
    setOpen(true)
   }
   if (e.key === 'Escape') setOpen(false)
  }
  window.addEventListener('keydown', onKey)
  return () => window.removeEventListener('keydown', onKey)
 }, [])

 const hits = useMemo<Hit[]>(() => {
  const list = apiTutors ?? fallbackTutors
  const tutorHits: Hit[] = list.map((tu) => {
   const name = tu.name[language]
   const subjects = tu.subjects.map((s) => t.subjects[s]).join(' ')
   const curricula = tu.curricula.map((c) => t.curricula[c]).join(' ')
   const origin = tu.origin[language]
   return {
    group: ar ? 'المعلمون' : 'Tutors',
    title: name,
    subtitle: `${subjects} · ${curricula}`,
    href: '#tutors',
    text: normalise([tu.name.en, tu.name.ar, subjects, curricula, origin, tu.bio ?? '', tu.result?.[language] ?? ''].join(' ')),
   }
  })
  const pageHits: Hit[] = PAGES.map((p) => ({
   group: ar ? 'الصفحات' : 'Pages',
   title: ar ? p.ar : p.en,
   href: p.href,
   text: normalise(`${p.en} ${p.ar}`),
  }))
  return [...tutorHits, ...pageHits]
 }, [apiTutors, language, ar, t])

 const results = useMemo(() => search(hits, query), [hits, query])
 const grouped = results.reduce<Record<string, Hit[]>>((acc, h) => {
  ;(acc[h.group] ||= []).push(h)
  return acc
 }, {})

 function go(href: string) {
  setOpen(false)
  setQuery('')
  location.hash = href.slice(1)
 }

 return <>
  <button type="button" onClick={() => setOpen(true)} aria-label={ar ? 'بحث' : 'Search'} className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-[var(--vz-nav-text)] hover:bg-white/10">
   <Search size={16} aria-hidden="true" />
        </button>
  {open && (
   <div className="fixed inset-0 z-[90] flex items-start justify-center bg-slate-900/40 p-4 pt-[10vh]" onClick={() => setOpen(false)}>
    <div role="dialog" aria-modal="true" aria-label={ar ? 'بحث في الموقع' : 'Search the site'} className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--vz-border)] bg-[var(--vz-surface)] text-[var(--vz-text)] shadow-2xl" onClick={(e) => e.stopPropagation()}>
     <div className="flex items-center gap-3 border-b border-[var(--vz-border)] px-4">
      <Search size={18} aria-hidden="true" className="text-[var(--vz-text-2)]" />
      <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder={ar ? 'ابحث عن معلم، مادة، أو صفحة' : 'Search tutors, subjects or pages'} className="min-h-12 flex-1 bg-transparent text-base outline-none placeholder:text-[var(--vz-text-2)]" />
      <button type="button" onClick={() => setOpen(false)} aria-label={ar ? 'إغلاق' : 'Close'} className="rounded-full p-1 hover:bg-[var(--vz-surface-2)]"><X size={18} /></button>
     </div>
     <div className="max-h-[60vh] overflow-y-auto p-2">
      {!query.trim() && <p className="px-3 py-6 text-center text-sm text-[var(--vz-text-2)]">{ar ? 'اكتب اسم معلم أو مادة أو صفحة' : 'Type a tutor name, a subject or a page'}</p>}
      {query.trim() && !results.length && <p className="px-3 py-6 text-center text-sm text-[var(--vz-text-2)]">{ar ? 'لا توجد نتائج' : 'No results'}</p>}
      {Object.entries(grouped).map(([group, items]) => (
       <div key={group} className="mb-2">
        <p className="px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-wider" style={{color:"#4a5878"}}>{group}</p>
        {items.map((h, i) => (
         <button key={group + i + h.title} type="button" onClick={() => go(h.href)} className="flex w-full flex-col items-start rounded-xl px-3 py-2.5 text-start text-[var(--vz-text)] hover:bg-[var(--vz-surface-2)]">
          <span className="font-semibold text-[var(--vz-text)]">{h.title}</span>
          {h.subtitle && <span className="text-sm" style={{color:"#4a5878"}}>{h.subtitle}</span>}
         </button>
        ))}
       </div>
      ))}
     </div>
    </div>
   </div>
  )}
 </>
}

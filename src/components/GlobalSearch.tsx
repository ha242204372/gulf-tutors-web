import {useDeferredValue, useEffect, useMemo, useRef, useState} from 'react'
import {Search, X, CornerDownLeft} from 'lucide-react'
import {useApp} from '../context/AppContext'
import type {Tutor} from '../data/tutors'
import {messages} from '../i18n/messages'
import {useDialogFocus} from '../lib/useDialogFocus'
import {fetchApiTutors} from '../lib/api'
import {mapApiTutor} from '../lib/mapTutor'
import {go as openPage} from '../lib/route'
import {buildIndex, highlight, search, type Entry} from '../lib/search'

const PAGES = [
 {href: '#how', en: 'How it works', ar: 'كيف يعمل'},
 {href: '#tutors', en: 'Tutors', ar: 'المعلمون'},
 {href: '/academy', en: 'Live courses', ar: 'دورات مباشرة'},
 {href: '/level-check', en: 'Level check', ar: 'فحص المستوى'},
 {href: '#jobs', en: 'Requests and bids', ar: 'الطلبات والعروض'},
 {href: '#packages', en: 'Packages', ar: 'الباقات'},
 {href: '#safety', en: 'Trust & safety', ar: 'الثقة والأمان'},
 {href: '#apply', en: 'Teach with us', ar: 'درّس معنا'},
 {href: '#dashboard/home', en: 'Dashboard', ar: 'لوحة التحكم'},
]
const RECENT_KEY = 'vz-search-recent'

function readRecent(): string[] {
 try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').slice(0, 5) } catch { return [] }
}
function saveRecent(q: string) {
 try {
  const next = [q, ...readRecent().filter((x) => x !== q)].slice(0, 5)
  localStorage.setItem(RECENT_KEY, JSON.stringify(next))
 } catch { /* storage can be blocked */ }
}

export function GlobalSearch() {
 const {language, t} = useApp()
 const ar = language === 'ar'
 const [open, setOpen] = useState(false)
 const [query, setQuery] = useState('')
 const deferred = useDeferredValue(query)
 const [apiTutors, setApiTutors] = useState<Tutor[] | null>(null)
 const [active, setActive] = useState(0)
 const [recent, setRecent] = useState<string[]>([])
 const inputRef = useRef<HTMLInputElement>(null)
 const box = useRef<HTMLDivElement>(null)
 useDialogFocus(box, open)

 useEffect(() => {
  let alive = true
  fetchApiTutors().then((rows) => { if (alive && rows?.length) setApiTutors(rows.map(mapApiTutor)) }).catch(() => {})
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

 useEffect(() => {
  if (open) { setRecent(readRecent()); setTimeout(() => inputRef.current?.focus(), 0) }
  else { setQuery(''); setActive(0) }
 }, [open])

 // The index is built once per language and data change, not on every keystroke.
 const index = useMemo(() => {
  const list = apiTutors ?? []
  const tutorEntries = list.map((tu) => {
   const subjects = tu.subjects.map((s) => t.subjects[s]).join(' · ')
   const curricula = tu.curricula.map((c) => t.curricula[c]).join(' · ')
   return {
    id: 'tutor-' + tu.name.en,
    group: ar ? 'المعلمون' : 'Tutors',
    title: tu.name[language],
    subtitle: [subjects, curricula, tu.origin[language]].filter(Boolean).join(' · '),
    // Words in the other language find the tutor too: "رياضيات" on the English page, "math" on the Arabic one.
    also: (['en', 'ar'] as const).map((l) => [tu.name[l], tu.origin[l], ...tu.subjects.map((s) => messages[l].subjects[s]), ...tu.curricula.map((c) => messages[l].curricula[c]), ...tu.subjects].join(' ')).join(' '),
    href: '#tutors',
    target: `tutor-${tu.id}`,
    rank: 2,
   }
  })
  const pageEntries = PAGES.map((p) => ({
   id: 'page-' + p.href,
   group: ar ? 'الصفحات' : 'Pages',
   title: ar ? p.ar : p.en,
   also: p.en + ' ' + p.ar,
   href: p.href,
   rank: 1,
  }))
  return buildIndex([...tutorEntries, ...pageEntries])
 }, [apiTutors, language, ar, t])

 const results = useMemo(() => search(index, deferred), [index, deferred])
 const flat: Entry[] = results
 const groups = useMemo(() => {
  const map = new Map<string, Entry[]>()
  for (const r of results) map.set(r.group, [...(map.get(r.group) || []), r])
  return [...map.entries()]
 }, [results])

 useEffect(() => { setActive(0) }, [deferred])

 function go(href: string, q?: string, target?: string) {
  if (q?.trim()) saveRecent(q.trim())
  setOpen(false)
  openPage(href)
  // Scroll to the chosen tutor card and flash it, so the user lands on that tutor.
  if (target) window.dispatchEvent(new Event('show-all-tutors'))
  setTimeout(() => {
   const el = target ? document.getElementById(target) : null
   if (!el) return
   el.scrollIntoView({block: 'center'})
   el.classList.add('ring-4', 'ring-[var(--vz-highlight)]')
   setTimeout(() => el.classList.remove('ring-4', 'ring-[var(--vz-highlight)]'), 1800)
  }, 350)
 }

 function onInputKey(e: React.KeyboardEvent) {
  if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, flat.length - 1)) }
  if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
  if (e.key === 'Enter' && flat[active]) { e.preventDefault(); go(flat[active].href, query, flat[active].target) }
 }

 return <>
  <button type="button" onClick={() => setOpen(true)} aria-label={ar ? 'بحث' : 'Search'} title={ar ? 'بحث (/)' : 'Search (/)'} className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--vz-border-strong)] text-[var(--vz-text)] hover:bg-[var(--vz-surface-2)]">
   <Search size={16} aria-hidden="true" />
  </button>
  {open && (
   <div className="fixed inset-0 z-[90] flex items-start justify-center bg-slate-900/40 p-4 pt-[10vh] backdrop-blur-[2px]" onClick={() => setOpen(false)}>
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={ar ? 'بحث في الموقع' : 'Search the site'} className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--vz-border)] bg-[var(--vz-surface)] text-[var(--vz-text)] shadow-2xl" onClick={(e) => e.stopPropagation()}>
     <div className="flex items-center gap-3 border-b border-[var(--vz-border)] px-4">
      <Search size={18} aria-hidden="true" className="text-[var(--vz-text-2)]" />
      <input ref={inputRef} role="combobox" aria-expanded={flat.length > 0} aria-controls="vz-search-list" aria-activedescendant={flat[active] ? 'vz-hit-' + active : undefined} value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={onInputKey} placeholder={ar ? 'ابحث عن معلم، مادة، أو صفحة' : 'Search tutors, subjects or pages'} className="min-h-12 flex-1 bg-transparent text-base outline-none placeholder:text-[var(--vz-text-2)]" />
      <button type="button" onClick={() => setOpen(false)} aria-label={ar ? 'إغلاق' : 'Close'} className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-[var(--vz-surface-2)]"><X size={18} /></button>
     </div>

     <div id="vz-search-list" role="listbox" className="max-h-[60vh] overflow-y-auto p-2">
      {!deferred.trim() && (
       <div className="px-3 py-4">
        {recent.length > 0 && <>
         <p className="pb-2 text-xs font-bold uppercase tracking-wider" style={{color: 'var(--vz-text-2)'}}>{ar ? 'بحث سابق' : 'Recent'}</p>
         <div className="flex flex-wrap gap-2">{recent.map((r) => <button key={r} type="button" onClick={() => setQuery(r)} className="rounded-full border border-[var(--vz-border-strong)] bg-[var(--vz-surface-2)] px-3 py-1 text-sm font-medium hover:bg-[var(--vz-border)]" style={{color: "var(--vz-text)"}}>{r}</button>)}</div>
        </>}
        <p className="pt-4 text-sm" style={{color: 'var(--vz-text-2)'}}>{ar ? 'اكتب اسم معلم أو مادة أو صفحة. استخدم الأسهم و Enter.' : 'Type a tutor, subject or page. Use arrow keys and Enter.'}</p>
       </div>
      )}
      {deferred.trim() && !results.length && <p className="px-3 py-6 text-center text-sm" style={{color: 'var(--vz-text-2)'}}>{ar ? 'لا توجد نتائج' : 'No results'}</p>}
      {groups.map(([group, items]) => (
       <div key={group} className="mb-2" role="group" aria-label={group}>
        <p className="px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-wider" style={{color: 'var(--vz-text-2)'}}>{group} · {items.length}</p>
        {items.map((h) => {
         const i = flat.indexOf(h)
         const isActive = i === active
         return <button key={h.id} id={'vz-hit-' + i} role="option" aria-selected={isActive} type="button" onMouseEnter={() => setActive(i)} onClick={() => go(h.href, query, h.target)} className={'flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-start text-[var(--vz-text)] ' + (isActive ? 'bg-[var(--vz-highlight)]/25' : 'hover:bg-[var(--vz-surface-2)]')}>
          <span className="min-w-0">
           <span className="block font-semibold" style={{color: "var(--vz-text)"}}>{highlight(h.title, deferred).map((seg, k) => seg.hit ? <mark key={k} className="rounded bg-[var(--vz-highlight)]/50 px-0.5" style={{color: "inherit"}}>{seg.text}</mark> : <span key={k}>{seg.text}</span>)}</span>
           {h.subtitle && <span className="block truncate text-sm" style={{color: 'var(--vz-text-2)'}}>{h.subtitle}</span>}
          </span>
          {isActive && <CornerDownLeft size={14} aria-hidden="true" className="shrink-0 text-[var(--vz-text-2)]" />}
         </button>
        })}
       </div>
      ))}
     </div>

     <div className="flex items-center justify-between border-t border-[var(--vz-border)] px-4 py-2 text-xs" style={{color: 'var(--vz-text-2)'}}>
      <span>{ar ? '↑ ↓ للتنقل · Enter للفتح' : '↑ ↓ to move · Enter to open'}</span>
      <span>{flat.length ? `${flat.length} ${ar ? 'نتيجة' : 'results'}` : ''}</span>
     </div>
    </div>
   </div>
  )}
 </>
}

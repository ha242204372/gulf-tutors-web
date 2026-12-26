import {useState} from 'react'
import {Palette} from 'lucide-react'
import {useApp} from '../context/AppContext'
import {THEMES, resolveTheme, type ThemeId} from '../theme/library'

// The choice is saved in this browser only. Default is the first theme in the library.
const KEY = 'vz-theme'

export function readTheme(): ThemeId {
 try {
  return resolveTheme(localStorage.getItem(KEY))
 } catch {
  return 'royal'
 }
}

export function applyTheme(theme: ThemeId) {
 const root = document.documentElement
 root.classList.add('theme-transition')
 root.dataset.theme = theme
 window.setTimeout(() => root.classList.remove('theme-transition'), 400)
}

// Fixed button that opens the theme library. Choosing a theme applies it at once.
export function ThemeSwitch() {
 const {language} = useApp()
 const ar = language === 'ar'
 const [current, setCurrent] = useState<ThemeId>(readTheme)
 const [open, setOpen] = useState(false)
 function choose(id: ThemeId) {
  applyTheme(id)
  try {
   localStorage.setItem(KEY, id)
  } catch {
   // Storage can be blocked; the theme still applies for this visit.
  }
  setCurrent(id)
  setOpen(false)
 }
 const name = (id: ThemeId) => {
  const t = THEMES.find((x) => x.id === id)!
  return ar ? t.name.ar : t.name.en
 }
 return (
  <div className="fixed bottom-4 end-4 z-[80]">
   {open && (
    <div role="dialog" aria-label={ar ? 'مكتبة الثيمات' : 'Theme library'} className="mb-2 grid w-64 gap-1 rounded-2xl border border-[var(--vz-border)] bg-[var(--vz-surface)] p-3 shadow-xl">
     <p className="px-1 pb-1 text-xs font-bold uppercase tracking-wider text-[var(--vz-text-2)]">{ar ? 'اختر الثيم' : 'Choose a theme'}</p>
     {THEMES.map((t) => (
      <button
       key={t.id}
       type="button"
       aria-pressed={current === t.id}
       onClick={() => choose(t.id)}
       className="flex min-h-11 items-center gap-3 rounded-xl px-2 py-1.5 text-start text-sm font-semibold text-[var(--vz-text)] hover:bg-[var(--vz-surface-2)] aria-pressed:bg-[var(--vz-surface-2)]"
      >
       <span aria-hidden="true" className="flex h-7 w-10 shrink-0 overflow-hidden rounded-lg border border-[var(--vz-border-strong)]">
        <span className="w-1/2" style={{background: t.swatch[0]}} />
        <span className="w-1/2" style={{background: t.swatch[1]}} />
       </span>
       <span className="min-w-0 flex-1 truncate">{ar ? t.name.ar : t.name.en}</span>
       {current === t.id && <span aria-hidden="true" className="text-[var(--vz-accent)]">✓</span>}
      </button>
     ))}
    </div>
   )}
   <button
    type="button"
    onClick={() => setOpen((v) => !v)}
    aria-expanded={open}
    aria-label={`${ar ? 'الثيم' : 'Theme'}: ${name(current)}`}
    className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--vz-border-strong)] bg-[var(--vz-surface)] text-[var(--vz-text)] shadow-lg sm:h-auto sm:w-auto sm:px-4 sm:py-2.5 sm:text-sm sm:font-bold"
   >
    <Palette aria-hidden="true" size={18} className="sm:hidden" />
    <span className="hidden sm:inline">{ar ? 'الثيم' : 'Theme'}: {name(current)}</span>
   </button>
  </div>
 )
}

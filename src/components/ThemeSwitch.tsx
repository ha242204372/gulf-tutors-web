import {useState} from 'react'
import {useApp} from '../context/AppContext'

// Light is the default. The choice is saved in this browser only.
const KEY = 'vz-theme'

export function readTheme(): 'light' | 'dark' {
 try {
  return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light'
 } catch {
  return 'light'
 }
}

export function applyTheme(theme: 'light' | 'dark') {
 document.documentElement.dataset.theme = theme
}

// Fixed button that switches between the light and dark themes.
export function ThemeSwitch() {
 const {language} = useApp()
 const ar = language === 'ar'
 const [theme, setTheme] = useState<'light' | 'dark'>(readTheme)
 function toggle() {
  const next = theme === 'light' ? 'dark' : 'light'
  applyTheme(next)
  try {
   localStorage.setItem(KEY, next)
  } catch {
   // Storage can be blocked; the switch still works for this visit.
  }
  setTheme(next)
 }
 const label = theme === 'light' ? (ar ? 'الوضع الداكن' : 'Dark theme') : (ar ? 'الوضع الفاتح' : 'Light theme')
 return (
  <button
   type="button"
   onClick={toggle}
   aria-label={label}
   className="fixed bottom-4 end-4 z-[80] min-h-11 rounded-full border border-[var(--vz-border-strong)] bg-[var(--vz-surface)] px-4 text-sm font-bold text-[var(--vz-text)] shadow-lg"
  >
   {label}
  </button>
 )
}

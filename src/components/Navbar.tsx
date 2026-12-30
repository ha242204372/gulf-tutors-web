import { useEffect, useState } from 'react'
import { brand } from '../config/brand'
import { useApp } from '../context/AppContext'
import { GlobalSearch } from './GlobalSearch'

type NavbarProps = {
  signedIn: boolean
}

const accountStyle = 'inline-flex min-h-11 items-center whitespace-nowrap rounded-xl border border-[var(--vz-border-strong)] px-3 text-sm font-semibold sm:px-4'

/** Two choices in one pill, such as EN and AR. */
function Toggle<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (next: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex rounded-full border border-[var(--vz-border-strong)] p-0.5 text-xs font-semibold">
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={`min-h-10 min-w-10 rounded-full px-2 ${value === key ? 'bg-[var(--vz-accent)] text-[var(--vz-accent-text)]' : 'text-[var(--vz-text-2)] hover:text-[var(--vz-text)]'}`}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

export function Navbar({ signedIn }: NavbarProps) {
  const { language, setLanguage, currency, setCurrency, t } = useApp()
  const [open, setOpen] = useState(false)
  const name = brand.name[language]

  const ar = language === 'ar'
  const links = [
    { href: '/#how', label: ar ? 'كيف يعمل' : 'How it works' },
    { href: '/#tutors', label: t.nav.tutors },
    { href: '/academy', label: ar ? 'دورات مباشرة' : 'Live courses' },
    { href: '/#packages', label: t.nav.packages },
    { href: '/#apply', label: t.nav.apply },
  ]
  // Any move to another page or section closes the menu, however it was started.
  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('hashchange', close)
    document.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('hashchange', close)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const toggles = <>
    <Toggle label={ar ? 'اللغة' : 'Language'} value={language} onChange={setLanguage} options={[['en', 'EN'], ['ar', 'AR']]} />
    <Toggle label={ar ? 'العملة' : 'Currency'} value={currency} onChange={setCurrency} options={[['SAR', 'SAR'], ['AED', 'AED']]} />
  </>
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--vz-border)] bg-[var(--vz-surface)] text-[var(--vz-text)]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <a href="/" className="flex min-h-11 items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--vz-accent)] text-[var(--vz-accent-text)]" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4 19V7.5A2.5 2.5 0 0 1 6.5 5H20v14H6.5A2.5 2.5 0 0 1 4 16.5" />
              <path d="M8 9h8M8 13h6" />
            </svg>
          </span>
          <span className="text-base font-semibold tracking-tight">{name}</span>
        </a>

        <nav className="hidden items-center gap-4 whitespace-nowrap text-sm text-[var(--vz-text-2)] xl:flex">
          {links.map((link) => (
            <a key={link.href} href={link.href} className="inline-flex min-h-11 items-center hover:text-[var(--vz-accent)]">
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 md:flex">{toggles}</div>
          <div className="hidden sm:block"><GlobalSearch /></div>
          {signedIn
            ? <a href="#dashboard/home" className={accountStyle}>{ar ? 'لوحة التحكم' : 'Dashboard'}</a>
            : <button type="button" onClick={() => window.dispatchEvent(new Event('account-open'))} className={accountStyle}>{ar ? 'تسجيل الدخول' : 'Sign in'}</button>}
          <a href="#jobs/new" className="hidden min-h-11 items-center whitespace-nowrap rounded-xl bg-[var(--vz-pop)] px-4 text-sm font-semibold text-[var(--vz-pop-text)] hover:bg-[var(--vz-pop-hover)] md:inline-flex">
            {ar ? 'أضف طلباً' : 'Post a request'}
          </a>
          <button
            type="button"
            className="min-h-11 min-w-[4.75rem] rounded-xl border border-[var(--vz-border-strong)] px-3 text-sm xl:hidden"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="site-menu"
          >
            {open ? t.nav.close : t.nav.menu}
          </button>
        </div>
      </div>

      {/* The menu lies over the page. In the page flow, closing it moved the section the link had just scrolled to. */}
      {open ? (
        <div id="site-menu" className="absolute inset-x-0 top-full max-h-[calc(100dvh-69px)] overflow-y-auto border-y border-[var(--vz-border)] bg-[var(--vz-surface)] px-4 py-3 shadow-lg xl:hidden">
          <div className="flex flex-col text-base" onClick={(event) => { if ((event.target as Element).closest('a')) setOpen(false) }}>
            {[{ href: '/', label: ar ? 'الرئيسية' : 'Home' }, ...links].map((link) => (
              <a key={link.href} href={link.href} className="flex min-h-12 items-center border-b border-[var(--vz-border)]">
                {link.label}
              </a>
            ))}
            <div className="flex flex-wrap gap-2 py-3 md:hidden">{toggles}</div>
            <a href="#jobs/new" className="mt-2 flex min-h-12 items-center justify-center rounded-xl bg-[var(--vz-pop)] px-4 font-semibold text-[var(--vz-pop-text)] md:hidden">
              {ar ? 'أضف طلباً' : 'Post a request'}
            </a>
          </div>
        </div>
      ) : null}
    </header>
  )
}

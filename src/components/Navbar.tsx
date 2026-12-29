import { useState } from 'react'
import { brand } from '../config/brand'
import { useApp } from '../context/AppContext'
import { GlobalSearch } from './GlobalSearch'

type NavbarProps = {
  signedIn: boolean
}

const accountStyle = 'inline-flex min-h-11 items-center whitespace-nowrap rounded-xl border border-[var(--vz-border-strong)] px-4 text-sm font-semibold'

export function Navbar({ signedIn }: NavbarProps) {
  const { language, setLanguage, currency, setCurrency, t } = useApp()
  const [open, setOpen] = useState(false)
  const name = brand.name[language]

  const ar = language === 'ar'
  const links = [
    { href: '#top', label: ar ? 'الرئيسية' : 'Home' },
    { href: '#how', label: ar ? 'كيف يعمل' : 'How it works' },
    { href: '#tutors', label: t.nav.tutors },
    { href: '#academy', label: ar ? 'دورات مباشرة' : 'Live courses' },
    { href: '#packages', label: t.nav.packages },
    { href: '#apply', label: t.nav.apply },
  ]
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--vz-border)] bg-[var(--vz-surface)] text-[var(--vz-text)]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <a href="#top" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--vz-accent)] text-[var(--vz-accent-text)]" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4 19V7.5A2.5 2.5 0 0 1 6.5 5H20v14H6.5A2.5 2.5 0 0 1 4 16.5" />
              <path d="M8 9h8M8 13h6" />
            </svg>
          </span>
          <span className="text-base font-semibold tracking-tight">{name}</span>
        </a>

        <nav className="hidden items-center gap-5 whitespace-nowrap text-sm text-[var(--vz-text-2)] lg:flex">
          {links.map((link) => (
            <a key={link.href} href={link.href} className="hover:text-[var(--vz-accent)]">
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex rounded-full border border-[var(--vz-border-strong)] p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`rounded-full px-2.5 py-1 ${language === 'en' ? 'bg-[var(--vz-accent)] text-[var(--vz-accent-text)]' : 'text-[var(--vz-text-2)]'}`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage('ar')}
              className={`rounded-full px-2.5 py-1 ${language === 'ar' ? 'bg-[var(--vz-accent)] text-[var(--vz-accent-text)]' : 'text-[var(--vz-text-2)]'}`}
            >
              AR
            </button>
          </div>
          <div className="hidden rounded-full border border-[var(--vz-border-strong)] p-0.5 text-xs font-semibold sm:flex">
            <button
              type="button"
              onClick={() => setCurrency('SAR')}
              className={`rounded-full px-2.5 py-1 ${currency === 'SAR' ? 'bg-[var(--vz-accent)] text-[var(--vz-accent-text)]' : 'text-[var(--vz-text-2)]'}`}
            >
              SAR
            </button>
            <button
              type="button"
              onClick={() => setCurrency('AED')}
              className={`rounded-full px-2.5 py-1 ${currency === 'AED' ? 'bg-[var(--vz-accent)] text-[var(--vz-accent-text)]' : 'text-[var(--vz-text-2)]'}`}
            >
              AED
            </button>
          </div>
          <div className="hidden sm:block"><GlobalSearch /></div>
          {signedIn
            ? <a href="#dashboard/home" className={accountStyle}>{ar ? 'لوحة التحكم' : 'Dashboard'}</a>
            : <button type="button" onClick={() => window.dispatchEvent(new Event('account-open'))} className={accountStyle}>{ar ? 'تسجيل الدخول' : 'Sign in'}</button>}
          <a href="#jobs/new" className="hidden min-h-11 items-center whitespace-nowrap rounded-xl bg-[var(--vz-accent)] px-4 text-sm font-semibold text-[var(--vz-accent-text)] hover:bg-[var(--vz-accent-hover)] md:inline-flex">
            {ar ? 'أضف طلباً' : 'Post a request'}
          </a>
          <button
            type="button"
            className="min-w-[4.75rem] rounded-xl border border-[var(--vz-border-strong)] px-3 py-2 text-sm lg:hidden"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
          >
            {open ? t.nav.close : t.nav.menu}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-[var(--vz-border)] px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-3 text-sm">
            {links.map((link) => (
              <a key={link.href} href={link.href} onClick={() => setOpen(false)}>
                {link.label}
              </a>
            ))}
            <div className="flex gap-2 pt-2 sm:hidden">
              <button type="button" onClick={() => setLanguage(ar ? 'en' : 'ar')} className="rounded-full border border-[var(--vz-border-strong)] px-3 py-1">
                {ar ? 'English' : 'العربية'}
              </button>
              <button
                type="button"
                onClick={() => setCurrency('SAR')}
                className={`rounded-full px-3 py-1 ${currency === 'SAR' ? 'bg-[var(--vz-accent)] text-[var(--vz-accent-text)]' : 'border border-[var(--vz-border-strong)]'}`}
              >
                SAR
              </button>
              <button
                type="button"
                onClick={() => setCurrency('AED')}
                className={`rounded-full px-3 py-1 ${currency === 'AED' ? 'bg-[var(--vz-accent)] text-[var(--vz-accent-text)]' : 'border border-[var(--vz-border-strong)]'}`}
              >
                AED
              </button>
            </div>
            <a href="#jobs/new" onClick={() => setOpen(false)} className="rounded-xl bg-[var(--vz-accent)] px-4 py-3 text-center font-semibold text-[var(--vz-accent-text)]">
              {ar ? 'أضف طلباً' : 'Post a request'}
            </a>
          </div>
        </div>
      ) : null}
    </header>
  )
}

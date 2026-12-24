import { useState } from 'react'
import { brand } from '../config/brand'
import { useApp } from '../context/AppContext'

type NavbarProps = {
  onBook: () => void
}

export function Navbar({ onBook }: NavbarProps) {
  const { language, setLanguage, currency, setCurrency, t } = useApp()
  const [open, setOpen] = useState(false)
  const name = brand.name[language]

  const links = [
    { href: '#tutors', label: t.nav.tutors },
    { href: '#academy', label: language==='ar'?'دورات مباشرة':'Live courses' },
    { href: '#jobs', label: language==='ar'?'مركز السوق':'Marketplace Hub' },
    { href: '#packages', label: t.nav.packages },
    { href: '#safety', label: t.nav.safety },
    { href: '#apply', label: t.nav.apply },
  ]

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-navy/95 text-sand backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <a href="#top" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald text-white" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4 19V7.5A2.5 2.5 0 0 1 6.5 5H20v14H6.5A2.5 2.5 0 0 1 4 16.5" />
              <path d="M8 9h8M8 13h6" />
            </svg>
          </span>
          <span className="text-base font-semibold tracking-tight">{name}</span>
        </a>

        <nav className="hidden items-center gap-6 text-sm text-sand/80 lg:flex">
          {links.map((link) => (
            <a key={link.href} href={link.href} className="hover:text-white">
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="flex rounded-full border border-white/15 p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`rounded-full px-2.5 py-1 ${language === 'en' ? 'bg-gold text-navy' : 'text-sand/80'}`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage('ar')}
              className={`rounded-full px-2.5 py-1 ${language === 'ar' ? 'bg-gold text-navy' : 'text-sand/80'}`}
            >
              AR
            </button>
          </div>
          <div className="hidden rounded-full border border-white/15 p-0.5 text-xs font-semibold sm:flex">
            <button
              type="button"
              onClick={() => setCurrency('SAR')}
              className={`rounded-full px-2.5 py-1 ${currency === 'SAR' ? 'bg-white text-navy' : 'text-sand/80'}`}
            >
              SAR
            </button>
            <button
              type="button"
              onClick={() => setCurrency('AED')}
              className={`rounded-full px-2.5 py-1 ${currency === 'AED' ? 'bg-white text-navy' : 'text-sand/80'}`}
            >
              AED
            </button>
          </div>
          <button
            type="button"
            onClick={onBook}
            className="hidden rounded-full bg-emerald px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-dark md:inline-flex"
          >
            {t.nav.book}
          </button>
          <button
            type="button"
            className="min-w-[4.75rem] rounded-full border border-white/20 px-3 py-2 text-sm lg:hidden"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
          >
            {open ? t.nav.close : t.nav.menu}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-white/10 px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-3 text-sm">
            {links.map((link) => (
              <a key={link.href} href={link.href} onClick={() => setOpen(false)}>
                {link.label}
              </a>
            ))}
            <div className="flex gap-2 pt-2 sm:hidden">
              <button
                type="button"
                onClick={() => setCurrency('SAR')}
                className={`rounded-full px-3 py-1 ${currency === 'SAR' ? 'bg-white text-navy' : 'border border-white/20'}`}
              >
                SAR
              </button>
              <button
                type="button"
                onClick={() => setCurrency('AED')}
                className={`rounded-full px-3 py-1 ${currency === 'AED' ? 'bg-white text-navy' : 'border border-white/20'}`}
              >
                AED
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                onBook()
              }}
              className="rounded-full bg-emerald px-4 py-2 font-semibold text-white"
            >
              {t.nav.book}
            </button>
          </div>
        </div>
      ) : null}
    </header>
  )
}

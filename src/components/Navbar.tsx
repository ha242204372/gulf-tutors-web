import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { GlobalSearch } from './GlobalSearch'
import { Logo } from './Logo'
import { pageName } from './LandingPage'
import { localPath } from '../lib/route'
import './motion.css'

type NavItem = { href: string; label: string; section?: string; items?: { href: string; label: string }[] }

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

/** Opens under the mouse, and with a click, Enter or Space. Escape closes it and puts the focus back on its button. */
function Dropdown({ item, current }: { item: NavItem; current: boolean }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  // A mouse has already opened the menu when it clicks, so that click must not close it.
  const hovered = useRef(false)
  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (box.current?.contains(document.activeElement)) box.current.querySelector('button')?.focus()
      close()
    }
    const outside = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) close()
    }
    window.addEventListener('hashchange', close)
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', outside)
    return () => {
      window.removeEventListener('hashchange', close)
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', outside)
    }
  }, [open])
  return (
    <div
      ref={box}
      className="nav-drop"
      onPointerEnter={(event) => { if (event.pointerType === 'mouse') { hovered.current = true; setOpen(true) } }}
      onPointerLeave={(event) => { if (event.pointerType === 'mouse') { hovered.current = false; setOpen(false) } }}
      onBlur={(event) => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}
    >
      <button type="button" className="nav-link" aria-expanded={open} aria-current={current ? 'location' : undefined}
        onClick={(event) => setOpen((value) => (hovered.current && event.detail > 0) || !value)}>
        {item.label}
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="nav-panel" onClick={(event) => { if ((event.target as Element).closest('a')) setOpen(false) }}>
          <ul>{item.items!.map((link) => <li key={link.href}><a href={link.href}>{link.label}</a></li>)}</ul>
        </div>
      )}
    </div>
  )
}

export function Navbar({ signedIn }: NavbarProps) {
  const { language, setLanguage, currency, setCurrency, t } = useApp()
  const [open, setOpen] = useState(false)

  const ar = language === 'ar'
  const pageLinks = (paths: string[]) => paths.map((path) => ({ href: localPath(path, language), label: pageName(path, ar) }))
  const links: NavItem[] = [
    { href: '/#how', section: 'how', label: ar ? 'كيف يعمل' : 'How it works' },
    { href: '/#tutors', section: 'tutors', label: t.nav.tutors, items: [
      { href: localPath('/tutors', language), label: ar ? 'كل المعلمين' : 'All tutors' },
      ...pageLinks(['/igcse-tutors', '/ib-tutors', '/qudurat-tutors', '/tahsili-tutors', '/pakistani-tutors']),
    ] },
    { href: '/academy', label: ar ? 'دورات مباشرة' : 'Live courses' },
    { href: '/#packages', section: 'packages', label: t.nav.packages, items: [
      { href: '/#packages', label: ar ? 'كل الباقات' : 'All packages' },
      ...pageLinks(['/mock-bootcamp', '/ksa', '/uae', '/qatar', '/kuwait', '/oman', '/bahrain']),
    ] },
    { href: '/#apply', section: 'apply', label: t.nav.apply },
  ]
  const [scrolled, setScrolled] = useState(false)
  const [here, setHere] = useState('')
  // The last of these sections whose top has passed the middle of the screen is the one being read.
  useEffect(() => {
    const read = () => {
      setScrolled(scrollY > 8)
      setHere(['how', 'tutors', 'packages', 'apply'].filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < innerHeight / 2).pop() ?? '')
    }
    read()
    window.addEventListener('scroll', read, { passive: true })
    return () => window.removeEventListener('scroll', read)
  }, [])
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
    <header data-scrolled={scrolled || undefined} className="site-header sticky top-0 z-40 border-b border-[var(--vz-border)] bg-[var(--vz-surface)] text-[var(--vz-text)]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <a href="/" className="flex min-h-11 shrink-0 items-center">
          <Logo mark className="h-7 min-[360px]:hidden" />
          <Logo className="hidden h-[clamp(20px,5.8vw,28px)] min-[360px]:block" />
        </a>

        <nav className="hidden items-center gap-4 whitespace-nowrap text-sm text-[var(--vz-text-2)] xl:flex">
          {links.map((link) => link.items ? <Dropdown key={link.href} item={link} current={here === link.section} /> : (
            <a key={link.href} href={link.href} className="nav-link" aria-current={link.section && here === link.section ? 'location' : undefined}>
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
            {[{ href: '/', label: ar ? 'الرئيسية' : 'Home' } as NavItem, ...links].map((link) => link.items ? (
              <details key={link.href} name="site-menu" className="group border-b border-[var(--vz-border)]">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden">{link.label}<ChevronDown size={18} aria-hidden="true" className="transition-transform group-open:rotate-180" /></summary>
                <ul className="pb-2 ps-4">{link.items.map((sub) => <li key={sub.href}><a href={sub.href} className="flex min-h-11 items-center text-[var(--vz-text-2)]">{sub.label}</a></li>)}</ul>
              </details>
            ) : (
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

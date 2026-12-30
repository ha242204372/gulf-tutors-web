import { brand } from '../config/brand'
import { useApp } from '../context/AppContext'
import { Logo } from './Logo'
import { pageName } from './LandingPage'
import { landingPages, localPath } from '../lib/route'
import { numberNames, useSiteFacts } from '../lib/siteFacts'
import { whatsappUrl } from '../lib/whatsapp'

export function Footer() {
  const { language, t } = useApp()
  const ar = language === 'ar'
  const { numbers } = useSiteFacts()

  return (
    <footer className="bg-[var(--vz-accent)] text-[var(--vz-accent-text)]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div>
          <Logo onDark className="h-10" />
          <p className="mt-4 max-w-md text-sm opacity-85">{t.footer.blurb}</p>
          {(Object.keys(numberNames) as (keyof typeof numberNames)[]).filter((k) => numbers[k]).map((k) => <p key={k} className="mt-2 text-sm">{numberNames[k][ar ? 1 : 0]}: <bdi>{numbers[k]}</bdi></p>)}
        </div>
        <nav className="grid gap-x-8 text-sm grid-cols-2 sm:grid-cols-3" aria-label={ar ? 'صفحات الموقع' : 'Site pages'}>
          {[{ path: '/tutors', label: ar ? 'المعلمون' : 'Tutors' }, { path: '/academy', label: ar ? 'دورات مباشرة' : 'Live courses' }, { path: '/level-check', label: ar ? 'فحص المستوى' : 'Level check' }, ...landingPages.map((p) => ({ path: p.path, label: pageName(p.path, ar) }))].map((p) => (
            <a key={p.path} href={localPath(p.path, language)} className="flex min-h-11 items-center opacity-85 hover:underline hover:opacity-100">{p.label}</a>
          ))}
        </nav>
        <div className="text-sm">
          <p className="font-semibold">{t.footer.contact}</p>
          {brand.supportEmail && <a className="ltr-isolate flex min-h-11 items-center opacity-85 hover:opacity-100 hover:underline" href={`mailto:${brand.supportEmail}`} dir="ltr">
            {brand.supportEmail}
          </a>}
          {brand.whatsappNumber && <a className="ltr-isolate flex min-h-11 items-center opacity-85 hover:opacity-100 hover:underline"
            href={whatsappUrl(t.whatsapp.defaultMessage)}
            target="_blank"
            rel="noreferrer"
          >
            {brand.whatsappDisplay}
          </a>}
        </div>
      </div>
      <div className="border-t border-white/20 px-4 py-4 text-center text-xs">
        © {new Date().getFullYear()} {brand.name[language]}. {t.footer.rights}
      </div>
    </footer>
  )
}

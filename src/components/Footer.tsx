import { brand } from '../config/brand'
import { useApp } from '../context/AppContext'
import { whatsappUrl } from '../lib/whatsapp'

export function Footer() {
  const { language, t } = useApp()

  return (
    <footer className="bg-[var(--vz-accent)] text-[var(--vz-accent-text)]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div>
          <p className="text-lg font-semibold">{brand.name[language]}</p>
          <p className="mt-2 max-w-md text-sm opacity-85">{t.footer.blurb}</p>
        </div>
        <div className="text-sm">
          <p className="font-semibold">{t.footer.contact}</p>
          {brand.supportEmail && <a className="ltr-isolate mt-2 block opacity-85 hover:opacity-100 hover:underline" href={`mailto:${brand.supportEmail}`} dir="ltr">
            {brand.supportEmail}
          </a>}
          {brand.whatsappNumber && <a className="ltr-isolate mt-1 block opacity-85 hover:opacity-100 hover:underline"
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

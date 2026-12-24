import { brand } from '../config/brand'
import { useApp } from '../context/AppContext'
import { whatsappUrl } from '../lib/whatsapp'

export function WhatsAppFloat() {
  const { t } = useApp()

  if (!brand.whatsappNumber) return null
  return (
    <a
      href={whatsappUrl(t.whatsapp.defaultMessage)}
      target="_blank"
      rel="noreferrer"
      className="fixed bottom-4 end-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#128C7E] text-lg text-white shadow-lg hover:bg-[#0e7368]"
      aria-label={t.whatsapp.float}
      title={t.whatsapp.float}
    >
      <span aria-hidden="true">✆</span>
    </a>
  )
}

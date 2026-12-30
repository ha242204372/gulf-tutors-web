import { useEffect, useState } from 'react'
import { brand } from '../config/brand'
import { useApp } from '../context/AppContext'
import { whatsappUrl } from '../lib/whatsapp'

export function WhatsAppFloat() {
  const { t } = useApp()
  // On a phone the button would sit on the slider's cards, so it waits until the slider is scrolled away.
  const [overHero, setOverHero] = useState(true)
  useEffect(() => {
    const hero = document.getElementById('top')
    if (!hero) return setOverHero(false)
    const seen = new IntersectionObserver(([entry]) => setOverHero(entry.isIntersecting), { rootMargin: '-80px 0px 0px' })
    seen.observe(hero)
    return () => seen.disconnect()
  }, [])

  if (!brand.whatsappNumber) return null
  return (
    <a
      href={whatsappUrl(t.whatsapp.defaultMessage)}
      target="_blank"
      rel="noreferrer"
      className={`${overHero ? 'hidden sm:flex' : 'flex'} fixed bottom-4 end-4 z-40 h-12 w-12 items-center justify-center rounded-full bg-[#128C7E] text-lg text-white shadow-lg hover:bg-[#0e7368]`}
      aria-label={t.whatsapp.float}
      title={t.whatsapp.float}
    >
      <span aria-hidden="true">✆</span>
    </a>
  )
}

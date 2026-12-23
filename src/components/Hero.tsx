import { brand } from '../config/brand'
import { useApp } from '../context/AppContext'
import { TutorFinder } from './TutorFinder'

export function Hero() {
  const { language, t } = useApp()

  return (
    <section id="top" className="hero-grid text-sand">
      <div className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6 sm:pb-24 sm:pt-16">
        <p className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-gold">{t.hero.eyebrow}</p>
        <h1 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
          {t.hero.title}
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-sand/80 sm:text-lg">{t.hero.subtitle}</p>
        <p className="mt-3 text-sm text-gold">{brand.tagline[language]}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="#finder"
            className="rounded-full bg-emerald px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-dark"
          >
            {t.hero.ctaPrimary}
          </a>
          <a
            href="#packages"
            className="rounded-full border border-white/20 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"
          >
            {t.hero.ctaSecondary}
          </a>
        </div>
        <dl className="mt-8 grid gap-3 pe-14 sm:grid-cols-3 sm:pe-0">
          {[t.hero.stat1, t.hero.stat2, t.hero.stat3].map((stat) => (
            <div key={stat} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-sand">
              {stat}
            </div>
          ))}
        </dl>
        <div id="finder" className="relative mt-8">
          <TutorFinder />
        </div>
      </div>
    </section>
  )
}

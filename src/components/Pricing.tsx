import { useApp } from '../context/AppContext'
import { formatMoney } from '../lib/format'

type PricingProps = {
  onBook: () => void
}

export function Pricing({ onBook }: PricingProps) {
  const { t, currency, setCurrency, language } = useApp()

  return (
    <section id="packages" className="bg-[var(--vz-accent)] py-16 text-sand">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight text-white">{t.pricing.heading}</h2>
            <p className="mt-3 text-sand/75">{t.pricing.sub}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-sand/70">{t.pricing.currency}</span>
            <div className="flex rounded-full border border-white/15 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setCurrency('SAR')}
                className={`rounded-full px-3 py-1.5 ${currency === 'SAR' ? 'bg-gold text-[var(--vz-text)]' : 'text-sand/80'}`}
              >
                SAR
              </button>
              <button
                type="button"
                onClick={() => setCurrency('AED')}
                className={`rounded-full px-3 py-1.5 ${currency === 'AED' ? 'bg-gold text-[var(--vz-text)]' : 'text-sand/80'}`}
              >
                AED
              </button>
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          {t.pricing.plans.map((plan) => {
            const amount = currency === 'SAR' ? plan.sar : plan.aed
            const featured = 'featured' in plan && plan.featured
            return (
              <article
                key={plan.id}
                className={`flex flex-col rounded-3xl p-6 ${
                  featured ? 'bg-[var(--vz-surface)] text-[var(--vz-text)]' : 'border border-white/10 bg-[var(--vz-surface)]/5 text-sand'
                }`}
              >
                {featured ? (
                  <span className="mb-3 w-fit rounded-full bg-[var(--vz-accent)] px-3 py-1 text-xs font-semibold text-[var(--vz-accent-text)]">
                    {t.pricing.popular}
                  </span>
                ) : (
                  <span className="mb-3 h-6" />
                )}
                <h3 className="min-h-14 text-xl font-semibold">{plan.name}</h3>
                <p className={`mt-1 text-sm ${featured ? 'text-[var(--vz-text-2)]' : 'text-sand/70'}`}>{plan.sessions}</p>
                <p className="mt-5 text-3xl font-extrabold">{formatMoney(amount, currency, language)}</p>
                <ul className={`mt-5 mb-6 space-y-2 text-sm ${featured ? 'text-ink' : 'text-sand/80'}`}>
                  {plan.points.map((point) => (
                    <li key={point} className="flex gap-2">
                      <span className={featured ? 'text-[var(--vz-accent)]' : 'text-gold'}>●</span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={onBook}
                  className={`mt-auto pt-6 rounded-2xl px-4 py-3 text-sm font-semibold ${
                    featured ? 'bg-[var(--vz-accent)] text-[var(--vz-accent-text)] hover:bg-[var(--vz-accent-hover)]' : 'bg-white text-[var(--vz-accent)] hover:bg-[var(--vz-surface-2)]'
                  }`}
                >
                  {t.pricing.cta}
                </button>
              </article>
            )
          })}
        </div>
        <a className="mt-6 inline-block font-bold text-gold" href="#dashboard/orders">{language==="ar"?"الباقات والمدفوعات":"Packages & payments"} ↗</a><p className="mt-6 text-sm text-sand/60">{t.pricing.note}</p>
      </div>
    </section>
  )
}

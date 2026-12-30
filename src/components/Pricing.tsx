import { ShieldCheck } from 'lucide-react'
import { payNames, useSiteFacts } from '../lib/siteFacts'
import { useApp } from '../context/AppContext'
import { formatMoney, localGuide, type LocalCurrency } from '../lib/format'

type PricingProps = {
  onBook: () => void
  /** Shows a guide amount in this currency under each price. */
  local?: LocalCurrency
}

export function Pricing({ onBook, local }: PricingProps) {
  const { t, currency, setCurrency, language } = useApp()
  const { pay } = useSiteFacts()

  return (
    <section data-reveal id="packages" className="bg-[var(--vz-surface-2)] py-16 text-[var(--vz-text)]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight">{t.pricing.heading}</h2>
            <p className="mt-3 text-[var(--vz-text-2)]">{t.pricing.sub}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-[var(--vz-text-2)]">{t.pricing.currency}</span>
            <div className="flex rounded-full border border-[var(--vz-border-strong)] bg-[var(--vz-surface)] p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setCurrency('SAR')}
                className={`min-h-10 rounded-full px-4 py-1.5 ${currency === 'SAR' ? 'bg-[var(--vz-accent)] text-[var(--vz-accent-text)]' : 'text-[var(--vz-text-2)]'}`}
              >
                SAR
              </button>
              <button
                type="button"
                onClick={() => setCurrency('AED')}
                className={`min-h-10 rounded-full px-4 py-1.5 ${currency === 'AED' ? 'bg-[var(--vz-accent)] text-[var(--vz-accent-text)]' : 'text-[var(--vz-text-2)]'}`}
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
                data-tilt
                key={plan.id}
                className={`flex flex-col rounded-[20px] p-6 ${
                  featured ? 'bg-[var(--vz-accent)] text-[var(--vz-accent-text)]' : 'border border-[var(--vz-border)] bg-[var(--vz-surface)]'
                }`}
              >
                {featured ? (
                  <span className="mb-3 w-fit rounded-full bg-[var(--vz-pop)] px-3 py-1 text-xs font-semibold text-[var(--vz-pop-text)]">
                    {t.pricing.popular}
                  </span>
                ) : (
                  <span className="mb-3 h-6" />
                )}
                <h3 className="min-h-14 text-xl font-semibold">{plan.name}</h3>
                <p className={`mt-1 text-sm ${featured ? 'opacity-85' : 'text-[var(--vz-text-2)]'}`}>{plan.sessions}</p>
                <p className="mt-5 text-3xl font-extrabold">{formatMoney(amount, currency, language)}</p>
                {local && <p className={`mt-1 text-sm ${featured ? 'opacity-85' : 'text-[var(--vz-text-2)]'}`}>{localGuide(plan.sar, local, language)}</p>}
                <ul className={"mt-5 mb-6 space-y-2 text-sm"}>
                  {plan.points.map((point) => (
                    <li key={point} className="flex gap-2">
                      <span aria-hidden="true" className={featured ? 'text-[var(--vz-highlight)]' : 'text-[var(--vz-accent-2)]'}>✓</span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={onBook}
                  className={`mt-auto min-h-12 rounded-xl px-4 py-3 text-sm font-semibold ${
                    featured ? 'bg-[var(--vz-pop)] text-[var(--vz-pop-text)] hover:bg-[var(--vz-pop-hover)]' : 'border border-[var(--vz-accent)] text-[var(--vz-accent)] hover:bg-[var(--vz-surface-2)]'
                  }`}
                >
                  {t.pricing.cta}
                </button>
              </article>
            )
          })}
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
          <a href="#safety" className="inline-flex min-h-11 items-center gap-2 font-bold hover:underline"><ShieldCheck aria-hidden="true" className="h-6 w-6 text-[var(--vz-accent-2)]" />{t.trust.guaranteeTitle}</a>
          {pay.length > 0 && <ul aria-label={language === 'ar' ? 'طرق الدفع' : 'Payment methods'} className="flex flex-wrap gap-2">{pay.map((id) => <li key={id} className="rounded-lg border border-[var(--vz-border-strong)] bg-[var(--vz-surface)] px-3 py-1.5 text-sm font-semibold">{payNames[id]?.[language === 'ar' ? 1 : 0]}</li>)}</ul>}
        </div>
        <a className="mt-6 inline-block font-bold text-[var(--vz-accent-2)]" href="#dashboard/orders">{language==="ar"?"الباقات والمدفوعات":"Packages & payments"} ↗</a><p className="mt-6 text-sm text-[var(--vz-text-2)]">{t.pricing.note}</p>
      </div>
    </section>
  )
}

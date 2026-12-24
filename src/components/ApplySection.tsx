import { useApp } from '../context/AppContext'

type ApplySectionProps = {
  onApply: () => void
}

export function ApplySection({ onApply }: ApplySectionProps) {
  const { t } = useApp()

  return (
    <section id="apply" className="px-4 pb-16 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 rounded-[2rem] bg-sand px-6 py-10 sm:px-10 lg:flex-row lg:items-center">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-navy">{t.apply.heading}</h2>
          <p className="mt-3 text-muted">{t.apply.sub}</p>
        </div>
        <button
          type="button"
          onClick={onApply}
          className="rounded-full bg-navy px-6 py-3 text-sm font-semibold text-white hover:bg-navy-soft"
        >
          {t.apply.cta}
        </button>
      </div>
    </section>
  )
}

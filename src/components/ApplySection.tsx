import { useApp } from '../context/AppContext'

type ApplySectionProps = {
  onApply: () => void
}

export function ApplySection({ onApply }: ApplySectionProps) {
  const { t } = useApp()

  return (
    <section id="apply" className="px-4 pb-16 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 rounded-[2rem] bg-[var(--vz-surface-2)] px-6 py-10 sm:px-10 lg:flex-row lg:items-center">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-[var(--vz-text)]">{t.apply.heading}</h2>
          <p className="mt-3 text-[var(--vz-text-2)]">{t.apply.sub}</p>
        </div>
        <button
          type="button"
          onClick={onApply}
          className="min-h-12 rounded-xl bg-[var(--vz-accent)] px-6 py-3 text-sm font-semibold text-[var(--vz-accent-text)] hover:bg-[var(--vz-accent-hover)]"
        >
          {t.apply.cta}
        </button>
      </div>
    </section>
  )
}

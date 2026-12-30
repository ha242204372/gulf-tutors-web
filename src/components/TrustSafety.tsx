import { CalendarDays, ClipboardList, Files, ShieldCheck, UserCheck, Video } from 'lucide-react'
import { useApp } from '../context/AppContext'

/** One for each item of t.trust.items, in the same order. */
const icons = [UserCheck, Video, ClipboardList, ShieldCheck, Files, CalendarDays]

export function TrustSafety() {
  const { t } = useApp()

  return (
    <section id="safety" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="max-w-2xl">
        <h2 className="text-3xl font-bold tracking-tight text-[var(--vz-text)]">{t.trust.heading}</h2>
        <p className="mt-3 text-[var(--vz-text-2)]">{t.trust.sub}</p>
      </div>
      <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {t.trust.items.map((item, i) => {
          const Icon = icons[i] ?? ShieldCheck
          return (
          <article key={item.title} className="rounded-[20px] border border-[var(--vz-border)] bg-[var(--vz-surface)] p-6">
            <span className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-[var(--vz-highlight-soft)] text-[var(--vz-accent)]" aria-hidden="true"><Icon className="h-6 w-6" /></span>
            <h3 className="text-lg font-semibold text-[var(--vz-text)]">{item.title}</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--vz-text-2)]">{item.body}</p>
          </article>
          )
        })}
      </div>
    </section>
  )
}

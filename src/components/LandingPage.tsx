import { useApp } from '../context/AppContext'
import type { PageInfo } from '../lib/route'

/** A country or exam page. Its text comes from src/config/landingPages.json. */
export function LandingPage({ page }: { page: PageInfo }) {
  const { language } = useApp()
  const ar = language === 'ar'
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold text-[var(--vz-text)]">{page.title[language].split(' | ')[0]}</h1>
      <p className="mt-4 text-lg leading-8 text-[var(--vz-text-2)]">{page.description[language]}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <a className="inline-flex min-h-11 items-center rounded-xl bg-[var(--vz-pop)] px-5 font-semibold text-[var(--vz-pop-text)]" href="#jobs/new">{ar ? 'أضف طلباً' : 'Post a request'}</a>
        <a className="inline-flex min-h-11 items-center rounded-xl border border-[var(--vz-border-strong)] px-5 font-semibold text-[var(--vz-text)]" href="/tutors">{ar ? 'تصفح المعلمين' : 'Browse tutors'}</a>
      </div>
    </main>
  )
}

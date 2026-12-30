import { useApp } from '../context/AppContext'

const pill = 'inline-flex min-h-11 items-center rounded-xl px-5 font-semibold'

/** Shown for an address or a # link that does not exist. The server answers such an address with status 404. */
export function NotFound({ tutor = false }: { tutor?: boolean }) {
  const { language } = useApp()
  const ar = language === 'ar'
  return (
    <main className="mx-auto grid min-h-[60vh] max-w-xl content-center justify-items-center gap-4 px-4 py-20 text-center">
      <h1 className="text-3xl font-bold text-[var(--vz-text)]">{tutor ? (ar ? 'هذا المعلم غير متاح' : 'This tutor is not available') : ar ? 'الصفحة غير موجودة' : 'Page not found'}</h1>
      <p className="text-[var(--vz-text-2)]">{tutor ? (ar ? 'ربما لم يعد الملف منشوراً. يمكنك تصفح المعلمين المتاحين.' : 'The profile may no longer be published. You can browse the tutors who are available.') : ar ? 'قد يكون الرابط قديماً أو مكتوباً بشكل غير صحيح.' : 'The link may be old or typed incorrectly.'}</p>
      <div className="flex flex-wrap justify-center gap-3">
        <a className={pill + ' bg-[var(--vz-accent)] text-[var(--vz-accent-text)]'} href="/">{ar ? 'الصفحة الرئيسية' : 'Go to the home page'}</a>
        <a className={pill + ' border border-[var(--vz-border-strong)] text-[var(--vz-text)]'} href="/tutors">{ar ? 'تصفح المعلمين' : 'Browse tutors'}</a>
      </div>
    </main>
  )
}

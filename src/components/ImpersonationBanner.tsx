// Shown while an admin is acting as a test account. "Back to admin" ends that session and restores the admin's.
export function ImpersonationBanner({email, ar}: {email: string; ar: boolean}) {
 const t = (en: string, a: string) => (ar ? a : en)
 async function back() {
  const res = await fetch('/api/admin/return', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: '{}'})
  if (!res.ok) return location.reload()
  location.hash = '#dashboard/users'
  location.reload()
 }
 return (
  <div role="status" className="fixed inset-x-0 top-0 z-[60] flex flex-wrap items-center justify-between gap-3 border-b border-[var(--vz-border)] bg-[var(--vz-surface-2)] px-4 py-3 text-sm text-[var(--vz-text)]">
   <span className="min-w-0 truncate">
    {t('Acting as', 'تعمل كحساب')} <strong>{email}</strong> {t('(test account)', '(حساب تجريبي)')}
   </span>
   <button type="button" onClick={() => void back()} className="min-h-10 rounded-xl bg-[var(--vz-accent)] px-4 font-bold text-[var(--vz-accent-text)] hover:bg-[var(--vz-accent-hover)]">
    {t('Back to admin', 'العودة إلى المشرف')}
   </button>
  </div>
 )
}

import {useState} from 'react'

// Shown while the account still uses a temporary password. The server accepts nothing else until it is replaced.
// Glass style, self-contained: the page behind is blurred and the fields have their own visible colours.
const field = 'w-full min-h-12 rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20'

export function ForcePasswordChange({ar, refresh}: {ar: boolean; refresh: () => void}) {
 const t = (en: string, a: string) => (ar ? a : en)
 const [current, setCurrent] = useState('')
 const [password, setPassword] = useState('')
 const [confirm, setConfirm] = useState('')
 const [error, setError] = useState('')
 const [busy, setBusy] = useState(false)

 async function submit(event: React.FormEvent) {
  event.preventDefault()
  setError('')
  if (password.length < 10) return setError(t('Use at least 10 characters.', 'استخدم 10 أحرف على الأقل.'))
  if (password !== confirm) return setError(t('The two passwords do not match.', 'كلمتا المرور غير متطابقتين.'))
  if (password === current) return setError(t('Choose a password different from the temporary one.', 'اختر كلمة مرور مختلفة عن المؤقتة.'))
  setBusy(true)
  try {
   const res = await fetch('/api/settings', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({action: 'password', current, password}),
   })
   if (!res.ok) throw Error(String(res.status))
   setCurrent('')
   setPassword('')
   setConfirm('')
   refresh()
  } catch {
   setError(t('Could not change the password. Check the temporary password and try again.', 'تعذر تغيير كلمة المرور. تحقق من كلمة المرور المؤقتة وحاول مجدداً.'))
  } finally {
   setBusy(false)
  }
 }

 return (
  <div role="dialog" aria-modal="true" aria-labelledby="force-password-title" className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4 backdrop-blur-sm">
   <form onSubmit={(event) => void submit(event)} className="grid w-full max-w-md gap-5 rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl sm:p-8">
    <div className="grid gap-2">
     <h2 id="force-password-title" className="text-2xl font-extrabold">{t('Choose a new password', 'اختر كلمة مرور جديدة')}</h2>
     <p className="text-sm leading-relaxed text-slate-600">{t('Your account uses a temporary password. Choose your own password to continue.', 'حسابك يستخدم كلمة مرور مؤقتة. اختر كلمة مرورك الخاصة للمتابعة.')}</p>
    </div>

    <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
     {t('Temporary password', 'كلمة المرور المؤقتة')}
     <input type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} className={field} />
    </label>
    <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
     {t('New password · 10 characters minimum', 'كلمة المرور الجديدة · 10 أحرف على الأقل')}
     <input type="password" autoComplete="new-password" required minLength={10} maxLength={200} value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
    </label>
    <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
     {t('Confirm new password', 'تأكيد كلمة المرور الجديدة')}
     <input type="password" autoComplete="new-password" required minLength={10} maxLength={200} value={confirm} onChange={(e) => setConfirm(e.target.value)} className={field} />
    </label>

    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

    <button type="submit" disabled={busy} className="min-h-12 rounded-xl bg-blue-700 px-5 font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">
     {busy ? t('Saving…', 'جارٍ الحفظ…') : t('Save new password', 'حفظ كلمة المرور الجديدة')}
    </button>
   </form>
  </div>
 )
}

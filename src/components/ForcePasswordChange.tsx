import {useState} from 'react'
import {Modal} from './Modal'

// Shown while the account still uses a temporary password. The server accepts nothing else until it is replaced.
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
  <Modal open onClose={() => undefined} title={t('Choose a new password', 'اختر كلمة مرور جديدة')}>
   <form onSubmit={(event) => void submit(event)} className="grid gap-3">
    <p>{t('Your account uses a temporary password. Choose your own password to continue.', 'حسابك يستخدم كلمة مرور مؤقتة. اختر كلمة مرورك الخاصة للمتابعة.')}</p>
    <label>{t('Temporary password', 'كلمة المرور المؤقتة')}
     <input type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />
    </label>
    <label>{t('New password · 10 characters minimum', 'كلمة المرور الجديدة · 10 أحرف على الأقل')}
     <input type="password" autoComplete="new-password" required minLength={10} maxLength={200} value={password} onChange={(e) => setPassword(e.target.value)} />
    </label>
    <label>{t('Confirm new password', 'تأكيد كلمة المرور الجديدة')}
     <input type="password" autoComplete="new-password" required minLength={10} maxLength={200} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
    </label>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <button type="submit" disabled={busy} className="primary">{busy ? t('Saving…', 'جارٍ الحفظ…') : t('Save new password', 'حفظ كلمة المرور الجديدة')}</button>
   </form>
  </Modal>
 )
}

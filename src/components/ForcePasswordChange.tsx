import {useState} from 'react'
import {AuthShell, SubmitButton, type Phase} from './AuthShell'
import {PasswordField} from './PasswordField'
import {Pitch} from './SignIn'

// Shown while the account still uses a temporary password. The server accepts nothing else until it is replaced.
export function ForcePasswordChange({ar, tutor, refresh, leave, leaveLabel}: {ar: boolean; tutor: boolean; refresh: () => void; leave: () => void; leaveLabel: string}) {
 const t = (en: string, a: string) => (ar ? a : en)
 const [error, setError] = useState('')
 const [phase, setPhase] = useState<Phase>('idle')

 async function submit(event: React.FormEvent<HTMLFormElement>) {
  event.preventDefault()
  const form = new FormData(event.currentTarget)
  const [current, password, confirm] = ['current', 'password', 'confirm'].map((name) => String(form.get(name)))
  setError('')
  if (password.length < 10) return setError(t('Use at least 10 characters.', 'استخدم 10 أحرف على الأقل.'))
  if (password !== confirm) return setError(t('The two passwords do not match.', 'كلمتا المرور غير متطابقتين.'))
  if (password === current.trim()) return setError(t('Choose a password different from the temporary one.', 'اختر كلمة مرور مختلفة عن المؤقتة.'))
  setPhase('busy')
  try {
   const res = await fetch('/api/settings', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({action: 'password', current: current.trim(), password}),
   })
   if (!res.ok) throw Error(String(res.status))
   setPhase('ok')
   refresh()
  } catch {
   setError(t('Could not change the password. Check the temporary password and try again.', 'تعذر تغيير كلمة المرور. تحقق من كلمة المرور المؤقتة وحاول مجدداً.'))
   setPhase('idle')
  }
 }

 return (
  <AuthShell step="first" pitch={<Pitch tutor={tutor} wide t={t} />}>
   <h1 className="si-first">{t('Choose a new password', 'اختر كلمة مرور جديدة')}</h1>
   <p className="si-lead">{t('Your account uses a temporary password. Choose your own password to continue.', 'حسابك يستخدم كلمة مرور مؤقتة. اختر كلمة مرورك الخاصة للمتابعة.')}</p>
   <form onSubmit={(event) => void submit(event)} onChange={() => { if (error) setError('') }}>
    <PasswordField name="current" current label={t('Temporary password', 'كلمة المرور المؤقتة')} />
    <PasswordField fresh label={t('New password', 'كلمة المرور الجديدة')} />
    <PasswordField name="confirm" label={t('Confirm new password', 'تأكيد كلمة المرور الجديدة')} />
    {error && <p className="si-error" role="alert">{error}</p>}
    <SubmitButton phase={phase} label={t('Save new password', 'حفظ كلمة المرور الجديدة')} wait={phase === 'ok' ? t('Done', 'تم') : t('Saving…', 'جارٍ الحفظ…')} />
   </form>
   <div className="si-more"><p><button type="button" onClick={leave}>{leaveLabel}</button></p></div>
  </AuthShell>
 )
}

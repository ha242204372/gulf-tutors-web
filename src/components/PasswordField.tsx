import {useState, type KeyboardEvent} from 'react'
import {Check, Eye, EyeOff, Lock} from 'lucide-react'
import {useApp} from '../context/AppContext'

const MIN = 10

/** Password with a show button and a Caps Lock warning. A new password also shows how many characters are still missing. */
export function PasswordField({name = 'password', label, fresh = false, current = false}: {name?: string; label: string; fresh?: boolean; current?: boolean}) {
 const {language} = useApp()
 const ar = language === 'ar'
 const t = (en: string, a: string) => (ar ? a : en)
 const [shown, show] = useState(false)
 const [length, count] = useState(0)
 const [caps, lock] = useState(false)
 const id = 'si-' + name
 const left = MIN - length
 const watch = (event: KeyboardEvent) => lock(event.getModifierState('CapsLock'))
 return (
  <div className="si-field">
   <label htmlFor={id}>{label}</label>
   <div className="si-box">
    <Lock aria-hidden="true" />
    <input id={id} type={shown ? 'text' : 'password'} name={name} dir="ltr" autoComplete={fresh || name === 'confirm' ? 'new-password' : 'current-password'} required minLength={fresh ? MIN : undefined} maxLength={200} aria-describedby={fresh ? id + '-hint' : undefined} onChange={(event) => count(event.target.value.length)} onKeyDown={watch} onKeyUp={watch} onBlur={() => lock(false)} />
    <button type="button" className="si-eye" aria-pressed={shown} aria-label={current ? t('Show temporary password', 'إظهار كلمة المرور المؤقتة') : t('Show password', 'إظهار كلمة المرور')} onClick={() => show(!shown)}><Eye aria-hidden="true" /><EyeOff aria-hidden="true" /></button>
   </div>
   {fresh && <>
    <div className="si-meter" aria-hidden="true"><i style={{transform: `scaleX(${Math.min(length / MIN, 1)})`}} /></div>
    <small id={id + '-hint'}>{left <= 0 ? <><Check aria-hidden="true" />{t('Long enough', 'الطول مناسب')}</> : length ? t(`${left} more ${left === 1 ? 'character' : 'characters'}`, `المتبقي: ${left.toLocaleString('ar-EG')}`) : t('At least 10 characters', '١٠ أحرف على الأقل')}</small>
   </>}
   {caps && <small className="si-caps" role="status">{t('Caps Lock is on', 'مفتاح الأحرف الكبيرة مفعّل')}</small>}
  </div>
 )
}

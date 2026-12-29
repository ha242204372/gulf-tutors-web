import {useApp} from '../context/AppContext'
import {phoneCodes, splitPhone} from '../lib/whatsapp'

/** Country code and number, sent as "code" and "phone". Read both with joinPhone(). */
export function PhoneField({label, hint, value, className, required}: {label: string; hint?: string; value?: string | null; className?: string; required?: boolean}) {
 const {language, currency} = useApp()
 const [code, number] = splitPhone(value, currency === 'AED' ? '971' : '966')
 return <div className={className}>
  <label htmlFor="vz-phone">{label}</label>
  <div className="vz-phone" dir="ltr">
   <select name="code" defaultValue={code} aria-label={language === 'ar' ? 'رمز الدولة' : 'Country code'} autoComplete="tel-country-code">{phoneCodes.map((c) => <option key={c} value={c}>+{c}</option>)}</select>
   <input id="vz-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel-national" required={required} maxLength={24} defaultValue={number} aria-describedby={hint ? 'vz-phone-hint' : undefined}/>
  </div>
  {hint && <small id="vz-phone-hint">{hint}</small>}
 </div>
}

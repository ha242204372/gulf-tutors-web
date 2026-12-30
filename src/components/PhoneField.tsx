import {useEffect, useRef, useState} from 'react'
import {useApp} from '../context/AppContext'
import {joinPhone, phoneCodes, splitPhone} from '../lib/whatsapp'

/** Country code and number, sent as "code" and "phone". Read both with joinPhone(). */
export function PhoneField({label, hint, value, className, required}: {label: string; hint?: string; value?: string | null; className?: string; required?: boolean}) {
 const {language, currency} = useApp()
 const [code, number] = splitPhone(value, currency === 'AED' ? '971' : '966')
 const input = useRef<HTMLInputElement>(null)
 const [typed, type] = useState(number), [country, choose] = useState(code)
 // The browser then refuses to send the form and shows this text, before the server is asked. An empty optional field is fine.
 const wrong = typed.trim() !== '' && !joinPhone(country, typed)
 useEffect(() => {
  input.current?.setCustomValidity(!wrong ? '' : language === 'ar' ? 'اكتب رقماً صحيحاً، مثل \u206650 123 4567\u2069' : 'Enter a valid number, for example 50 123 4567')
 }, [wrong, language])
 return <div className={className}>
  <label htmlFor="vz-phone">{label}</label>
  <div className="vz-phone" dir="ltr">
   <select name="code" value={country} onChange={(e) => choose(e.target.value)} aria-label={language === 'ar' ? 'رمز الدولة' : 'Country code'} autoComplete="tel-country-code">{phoneCodes.map((c) => <option key={c} value={c}>+{c}</option>)}</select>
   <input ref={input} id="vz-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel-national" required={required} maxLength={24} pattern="[0-9٠-٩+ \(\)\-]+" value={typed} onChange={(e) => type(e.target.value)} aria-describedby={hint ? 'vz-phone-hint' : undefined}/>
  </div>
  {hint && <small id="vz-phone-hint">{hint}</small>}
 </div>
}

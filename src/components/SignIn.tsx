import {WeeklyExample} from './WeeklyReport'
import {useEffect, useRef, useState, type FormEvent, type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import {ArrowLeft, Check, Eye, EyeOff, Globe2, GraduationCap, Users} from 'lucide-react'
import {brand} from '../config/brand'
import {useApp} from '../context/AppContext'
import {joinPhone, whatsappUrl} from '../lib/whatsapp'
import {PhoneField} from './PhoneField'
import {wantsCall, type AuthView} from '../lib/signin'
import './signin.css'

type Props = {
 view: AuthView
 hash: string
 expired: boolean
 /** Called after the server accepted the account. `created` is the role of a new account. */
 done: (created?: string) => Promise<void>
}
type Tr = (en: string, ar: string) => string

export function SignIn({view, hash, expired, done}: Props) {
 const {language, setLanguage} = useApp()
 const ar = language === 'ar'
 const t: Tr = (en, a) => (ar ? a : en)
 const [role, setRole] = useState(hash === '#signup/tutor' ? 'tutor' : 'parent')
 const [email, setEmail] = useState('')
 const [busy, setBusy] = useState(false)
 const [error, setError] = useState<ReactNode>('')
 const [sent, setSent] = useState(false)
 // The reset key leaves the address bar at once, so it is not kept in the browser history.
 const [token, setToken] = useState('')
 const page = useRef<HTMLDivElement>(null)
 const heading = useRef<HTMLHeadingElement>(null)

 useEffect(() => {
  setError('')
  setSent(false)
  if (hash.startsWith('#signup')) setRole(hash === '#signup/tutor' ? 'tutor' : 'parent')
  if (hash.startsWith('#reset/')) {
   setToken(hash.slice(7))
   history.replaceState(null, '', '#reset')
  }
  page.current?.scrollTo(0, 0)
  heading.current?.focus()
 }, [hash])

 // The page covers the site, so nothing behind it can scroll or take focus.
 useEffect(() => {
  const root = document.getElementById('root')
  const overflow = document.body.style.overflow
  root?.setAttribute('inert', '')
  document.body.style.overflow = 'hidden'
  return () => {
   root?.removeAttribute('inert')
   document.body.style.overflow = overflow
  }
 }, [])

 const support = brand.whatsappNumber && (
  <a href={whatsappUrl(t('Hello, I need help signing in.', 'مرحباً، أحتاج مساعدة في تسجيل الدخول.'))} target="_blank" rel="noreferrer">{t('Message support on WhatsApp', 'راسل الدعم عبر واتساب')}</a>
 )

 function explain(status: number, code?: string): ReactNode {
  if (code === 'tries') return <>{t('Too many wrong passwords for this email. Wait 15 minutes, or ', 'محاولات خاطئة كثيرة لهذا البريد. انتظر ١٥ دقيقة أو ')}<a href="#forgot">{t('reset your password', 'أعد تعيين كلمة المرور')}</a>.</>
  if (code === 'taken') return <>{t('This email already has an account. ', 'هذا البريد مسجل من قبل. ')}<a href="#signin">{t('Sign in instead', 'سجل الدخول')}</a></>
  if (code === 'disabled') return <>{t('This account is turned off. ', 'هذا الحساب موقوف. ')}{support}</>
  if (code === 'address') return t('This page was opened from an address the server does not accept. Open the site from its main address.', 'فُتحت الصفحة من عنوان لا يقبله الخادم. افتح الموقع من عنوانه الرئيسي.')
  if (status === 503) return <>{t('Reset by email is not available yet. ', 'الاستعادة بالبريد غير متاحة حالياً. ')}{support}</>
  if (status === 401) return t('The email or password is not correct.', 'البريد الإلكتروني أو كلمة المرور غير صحيحة.')
  if (status === 429) return t('Too many attempts. Wait a few minutes and try again.', 'محاولات كثيرة. انتظر بضع دقائق ثم حاول مجدداً.')
  if (status === 400) return view === 'reset' ? <>{t('This link has expired or was already used. ', 'انتهت صلاحية الرابط أو سبق استخدامه. ')}<a href="#forgot">{t('Get a new link', 'اطلب رابطاً جديداً')}</a></> : t('Check the email address and password.', 'تحقق من البريد وكلمة المرور.')
  return t('The server is not responding. Try again in a moment.', 'الخادم لا يستجيب. حاول مجدداً بعد قليل.')
 }

 async function submit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  const form = new FormData(event.currentTarget)
  const password = String(form.get('password') || '')
  const contact = view === 'signup' && role === 'parent' ? {name: String(form.get('name') || '').trim(), whatsapp: joinPhone(String(form.get('code')), String(form.get('phone')))} : {}
  if (contact.whatsapp === '') {
   setError(t('Check the WhatsApp number. Example: 50 123 4567', 'تحقق من رقم واتساب. مثال: \u206650 123 4567\u2069'))
   document.getElementById('vz-phone')?.focus()
   return
  }
  const [path, body] =
   view === 'forgot' ? ['recover', {email}]
   : view === 'reset' ? ['reset', {token, password}]
   : ['account', {email, password, action: view === 'signup' ? 'register' : 'login', ...(view === 'signup' ? {role, ...contact} : {})}]
  setBusy(true)
  setError('')
  try {
   const res = await fetch('/api/' + path, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)})
   const reply = await res.json().catch(() => null)
   if (!res.ok || !reply) setError(explain(res.ok ? 502 : res.status, reply?.code))
   else if (path === 'account') await done(view === 'signup' ? role : undefined)
   else setSent(true)
  } catch {
   setError(explain(0))
  } finally {
   setBusy(false)
  }
 }

 const title = {
  signin: t('Sign in', 'تسجيل الدخول'),
  signup: t('Create your account', 'أنشئ حسابك'),
  forgot: t('Reset your password', 'استعادة كلمة المرور'),
  reset: t('Choose a new password', 'اختر كلمة مرور جديدة'),
 }[view]
 const lead = {
  signin: t('Your requests, bids and lessons are waiting.', 'طلباتك وعروضك وحصصك بانتظارك.'),
  signup: wantsCall() ? t('Your request and the bids are kept here. Then tell us when to call.', 'هنا يُحفظ طلبك والعروض. بعدها أخبرنا متى نتصل.') : t('It is free. Each email is used for one type of account.', 'التسجيل مجاني. لكل بريد نوع حساب واحد.'),
  forgot: t('We will email you a link that works for 20 minutes.', 'سنرسل إلى بريدك رابطاً صالحاً لمدة ٢٠ دقيقة.'),
  reset: t('You will then sign in with the new password.', 'بعدها سجل الدخول بكلمة المرور الجديدة.'),
 }[view]
 const action = {
  signin: t('Sign in', 'تسجيل الدخول'),
  signup: t('Create account', 'إنشاء الحساب'),
  forgot: t('Send the link', 'إرسال الرابط'),
  reset: t('Save new password', 'حفظ كلمة المرور'),
 }[view]

 return createPortal(
  <div className="si" ref={page}>
   <Pitch tutor={view === 'signup' && role === 'tutor'} t={t} />
   <div className="si-form">
    <header className="si-top">
     <a className="si-brand" href="#top"><GraduationCap aria-hidden="true" />{brand.name[language]}</a>
     <button type="button" onClick={() => setLanguage(ar ? 'en' : 'ar')}><Globe2 aria-hidden="true" />{ar ? 'English' : 'العربية'}</button>
    </header>

    <main className="si-main">
     <a className="si-back" href="#top"><ArrowLeft aria-hidden="true" />{t('Back to home', 'العودة للرئيسية')}</a>
     <h1 ref={heading} tabIndex={-1}>{title}</h1>
     <p className="si-lead">{lead}</p>

     {view === 'signin' && expired && !error && <p className="si-note" role="status">{t('You were signed out. Sign in to continue where you left off.', 'انتهت جلستك. سجل الدخول للمتابعة من حيث توقفت.')}</p>}

     {sent ? (
      <div className="si-sent" role="status">
       <Check aria-hidden="true" />
       <p>{view === 'forgot' ? t('If this email has an account, the link is on its way. Check your spam folder too.', 'إذا كان لهذا البريد حساب فسيصلك الرابط. تحقق من البريد غير المرغوب أيضاً.') : t('Your password is changed.', 'تم تغيير كلمة المرور.')}</p>
       <a className="si-submit" href="#signin">{t('Go to sign in', 'تسجيل الدخول')}</a>
      </div>
     ) : (
      <form onSubmit={(event) => void submit(event)} onChange={() => { if (error) setError('') }}>
       {view === 'signup' && (
        <fieldset className="si-roles">
         <legend>{t('I am a', 'أنا')}</legend>
         {([['parent', t('Parent or student', 'ولي أمر أو طالب'), Users], ['tutor', t('Tutor', 'معلم'), GraduationCap]] as const).map(([value, label, Icon]) => (
          <label key={value}>
           <input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} />
           <Icon aria-hidden="true" />{label}
          </label>
         ))}
        </fieldset>
       )}
       {view === 'signup' && role === 'parent' && (
        <label className="si-field">{t('Your name', 'اسمك')}
         <input name="name" autoComplete="name" maxLength={48} required pattern=".*\S.*" />
        </label>
       )}
       {view !== 'reset' && (
        <label className="si-field">{t('Email', 'البريد الإلكتروني')}
         <input type="email" name="email" dir="ltr" autoComplete="email" inputMode="email" maxLength={254} required value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
       )}
       {view === 'signup' && role === 'parent' && <PhoneField className="si-field" required label={t('WhatsApp number', 'رقم واتساب')} hint={t('Only our team sees it. Tutors do not.', 'يراه فريقنا فقط، ولا يراه المعلمون.')} />}
       {view !== 'forgot' && <Password key={view} fresh={view !== 'signin'} label={view === 'reset' ? t('New password', 'كلمة مرور جديدة') : t('Password', 'كلمة المرور')} t={t} />}
       {view === 'signin' && <a className="si-forgot" href="#forgot">{t('Forgot password?', 'نسيت كلمة المرور؟')}</a>}
       {error && <p className="si-error" role="alert">{error}</p>}
       <button className="si-submit" disabled={busy}>{busy ? t('Please wait…', 'لحظة من فضلك…') : action}</button>
      </form>
     )}

     {view === 'signin' && <div className="si-more">
      <p>{t('New here? Create an account:', 'ليس لديك حساب؟ أنشئ حساباً:')}</p>
      <div className="si-join"><a href="#signup">{t('Parent or student', 'ولي أمر أو طالب')}</a><a href="#signup/tutor">{t('Tutor', 'معلم')}</a></div>
     </div>}
     {view === 'signup' && <div className="si-more"><p>{t('Already have an account?', 'لديك حساب؟')} <a href="#signin">{t('Sign in', 'سجل الدخول')}</a></p></div>}
     {view === 'forgot' && !sent && <div className="si-more"><p><a href="#signin">{t('Back to sign in', 'العودة لتسجيل الدخول')}</a></p></div>}
    </main>
   </div>
  </div>,
  document.body,
 )
}

function Password({fresh, label, t}: {fresh: boolean; label: string; t: Tr}) {
 const [shown, show] = useState(false)
 return (
  <div className="si-field">
   <label htmlFor="si-password">{label}</label>
   <div className="si-password">
    <input id="si-password" type={shown ? 'text' : 'password'} name="password" dir="ltr" autoComplete={fresh ? 'new-password' : 'current-password'} required minLength={fresh ? 10 : undefined} maxLength={200} aria-describedby={fresh ? 'si-hint' : undefined} />
    <button type="button" aria-pressed={shown} aria-label={t('Show password', 'إظهار كلمة المرور')} onClick={() => show(!shown)}>{shown ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}</button>
   </div>
   {fresh && <small id="si-hint">{t('At least 10 characters', '١٠ أحرف على الأقل')}</small>}
  </div>
 )
}

// Parents see an example weekly report, tutors an example request with bids. Both cards are labelled examples, not real data.
function Pitch({tutor, t}: {tutor: boolean; t: Tr}) {
 const bids = [
  [t('8 lessons, twice a week', '٨ حصص، مرتان أسبوعياً'), t('SAR 95', '٩٥ ر.س')],
  [t('6 lessons, exam practice', '٦ حصص، تدريب للاختبار'), t('SAR 110', '١١٠ ر.س')],
  [t('10 lessons, full revision', '١٠ حصص، مراجعة شاملة'), t('SAR 90', '٩٠ ر.س')],
 ]
 return (
  <aside className="si-pitch">
   <h2>{tutor ? t('Pick the requests you like. Set your own price.', 'اختر الطلبات التي تناسبك وحدد سعرك.') : t('A free assessment, then a report on your child every week.', 'تقييم مجاني، ثم تقرير عن طفلك كل أسبوع.')}</h2>
   {!tutor ? <WeeklyExample /> : <div className="si-card">
    <p><small>{t('Example request', 'مثال لطلب')}</small><b>{t('IGCSE Maths, Grade 10', 'رياضيات IGCSE، الصف العاشر')}</b></p>
    <ul>{bids.map(([plan, price], i) => (
     <li key={plan} className={i === 1 ? 'is-picked' : undefined}>
      <span><b>{tutor && i === 1 ? t('Your bid', 'عرضك') : t(`Bid ${i + 1}`, `العرض ${(i + 1).toLocaleString('ar-EG')}`)}</b>{plan}</span>
      <span><b>{price}</b>{t('per lesson', 'للحصة')}</span>
     </li>
    ))}</ul>
   </div>}
  </aside>
 )
}

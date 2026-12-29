import {useEffect, useRef, useState, type FormEvent, type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import {ArrowLeft, Check, Eye, EyeOff, GraduationCap, Globe2, Users} from 'lucide-react'
import {brand} from '../config/brand'
import {useApp} from '../context/AppContext'
import {whatsappUrl} from '../lib/whatsapp'
import type {AuthView} from '../lib/signin'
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
  if (hash === '#signup/tutor') setRole('tutor')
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
  const password = String(new FormData(event.currentTarget).get('password') || '')
  const [path, body] =
   view === 'forgot' ? ['recover', {email}]
   : view === 'reset' ? ['reset', {token, password}]
   : ['account', {email, password, action: view === 'signup' ? 'register' : 'login', ...(view === 'signup' ? {role} : {})}]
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
  signin: t('Welcome back', 'أهلاً بعودتك'),
  signup: t('Create your account', 'أنشئ حسابك'),
  forgot: t('Reset your password', 'استعادة كلمة المرور'),
  reset: t('Choose a new password', 'اختر كلمة مرور جديدة'),
 }[view]
 const lead = {
  signin: t('Enter your email and password to continue.', 'أدخل بريدك وكلمة المرور للمتابعة.'),
  signup: t('It is free. Each email is used for one type of account.', 'التسجيل مجاني. لكل بريد نوع حساب واحد.'),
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
      <form onSubmit={(event) => void submit(event)}>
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
       {view !== 'reset' && (
        <label className="si-field">{t('Email', 'البريد الإلكتروني')}
         <input type="email" name="email" dir="ltr" autoComplete="email" inputMode="email" maxLength={254} required value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
       )}
       {view !== 'forgot' && <Password key={view} fresh={view !== 'signin'} label={view === 'reset' ? t('New password', 'كلمة مرور جديدة') : t('Password', 'كلمة المرور')} t={t} />}
       {view === 'signin' && <a className="si-forgot" href="#forgot">{t('Forgot password?', 'نسيت كلمة المرور؟')}</a>}
       {error && <p className="si-error" role="alert">{error}</p>}
       <button className="si-submit" disabled={busy}>{busy ? t('Please wait…', 'لحظة من فضلك…') : action}</button>
      </form>
     )}

     {view === 'signin' && <div className="si-more">
      <p>{t('New here?', 'ليس لديك حساب؟')} <a href="#signup">{t('Create an account', 'أنشئ حساباً')}</a></p>
      <p>{t('Are you a tutor?', 'هل أنت معلم؟')} <a href="#signup/tutor">{t('Join as a tutor', 'انضم كمعلم')}</a></p>
     </div>}
     {view === 'signup' && <div className="si-more"><p>{t('Already have an account?', 'لديك حساب؟')} <a href="#signin">{t('Sign in', 'سجل الدخول')}</a></p></div>}
     {view === 'forgot' && !sent && <div className="si-more"><p><a href="#signin">{t('Back to sign in', 'العودة لتسجيل الدخول')}</a></p></div>}
    </main>
   </div>
   <Steps tutor={view === 'signup' && role === 'tutor'} t={t} />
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

function Steps({tutor, t}: {tutor: boolean; t: Tr}) {
 const steps = tutor
  ? [
   [t('Apply once', 'قدّم طلبك مرة واحدة'), t('Send your subjects and qualifications for review.', 'أرسل موادك ومؤهلاتك للمراجعة.')],
   [t('Bid on requests', 'قدّم عروضك'), t('Send your plan and price to families who need you.', 'أرسل خطتك وسعرك للعائلات.')],
   [t('Teach online', 'درّس عبر الإنترنت'), t('Set your free times and meet in the live classroom.', 'حدد أوقاتك ودرّس في الفصل المباشر.')],
   [t('Withdraw earnings', 'اسحب أرباحك'), t('Follow your balance and ask for a withdrawal.', 'تابع رصيدك واطلب السحب.')],
  ]
  : [
   [t('Find your tutor', 'ابحث عن معلمك'), t('Choose from verified tutors, or post a request and compare bids.', 'اختر من المعلمين الموثقين أو أضف طلباً وقارن العروض.')],
   [t('Book a time', 'احجز موعدك'), t('Start with a free assessment at a time that suits you.', 'ابدأ بتقييم مجاني في وقت يناسبك.')],
   [t('Learn live', 'تعلّم مباشرة'), t('Meet your tutor one-to-one in the online classroom.', 'التق بمعلمك وجهاً لوجه في الفصل الافتراضي.')],
   [t('See the progress', 'تابع التقدم'), t('Read a report after each lesson and know what comes next.', 'اقرأ تقريراً بعد كل حصة واعرف الخطوة التالية.')],
  ]
 return (
  <aside className="si-steps">
   <h2>{tutor ? t('Start teaching in four steps', 'ابدأ التدريس في أربع خطوات') : t('Your learning journey starts here', 'رحلتك التعليمية تبدأ من هنا')}</h2>
   <ol>{steps.map(([name, text], i) => <li key={i}><b aria-hidden="true">{(i + 1).toLocaleString(t('en', 'ar-EG'))}</b><div><h3>{name}</h3><p>{text}</p></div></li>)}</ol>
  </aside>
 )
}

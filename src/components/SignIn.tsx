import {useEffect, useRef, useState, type FormEvent, type ReactNode} from 'react'
import {ArrowLeft, CalendarCheck, ChartColumn, Check, GraduationCap, Mail, MailCheck, UserRound, UserRoundCheck, Users} from 'lucide-react'
import {brand} from '../config/brand'
import {useApp} from '../context/AppContext'
import {joinPhone, whatsappUrl} from '../lib/whatsapp'
import {PhoneField} from './PhoneField'
import {AuthShell, SubmitButton, type Phase} from './AuthShell'
import {PasswordField} from './PasswordField'
import {wantsCall, type AuthView} from '../lib/signin'

type Props = {
 view: AuthView
 hash: string
 expired: boolean
 /** Called after the server accepted the account. `created` is the role of a new account. */
 done: (created?: string) => Promise<void>
}
type Tr = (en: string, ar: string) => string

export function SignIn({view, hash, expired, done}: Props) {
 const {language} = useApp()
 const ar = language === 'ar'
 const t: Tr = (en, a) => (ar ? a : en)
 const [role, setRole] = useState(hash === '#signup/tutor' ? 'tutor' : 'parent')
 const [email, setEmail] = useState('')
 const [phase, setPhase] = useState<Phase>('idle')
 const [refusals, countRefusal] = useState(0)
 const [error, setError] = useState<ReactNode>('')
 const [sent, setSent] = useState(false)
 // The reset key leaves the address bar at once, so it is not kept in the browser history.
 const [token, setToken] = useState('')
 const heading = useRef<HTMLHeadingElement>(null)

 useEffect(() => {
  setError('')
  setSent(false)
  if (hash.startsWith('#signup')) setRole(hash === '#signup/tutor' ? 'tutor' : 'parent')
  if (hash.startsWith('#reset/')) {
   setToken(hash.slice(7))
   history.replaceState(null, '', '#reset')
  }
  heading.current?.focus({preventScroll: true})
 }, [hash])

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

 function refuse(reason: ReactNode) {
  setError(reason)
  countRefusal((n) => n + 1)
 }

 async function submit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  const form = new FormData(event.currentTarget)
  const password = String(form.get('password') || '')
  const contact = view === 'signup' ? {name: String(form.get('name') || '').trim(), whatsapp: joinPhone(String(form.get('code')), String(form.get('phone')))} : {}
  if (contact.whatsapp === '') {
   refuse(t('Check the WhatsApp number. Example: 50 123 4567', 'تحقق من رقم واتساب. مثال: \u206650 123 4567\u2069'))
   document.getElementById('vz-phone')?.focus()
   return
  }
  const [path, body] =
   view === 'forgot' ? ['recover', {email}]
   : view === 'reset' ? ['reset', {token, password}]
   : ['account', {email, password, action: view === 'signup' ? 'register' : 'login', ...(view === 'signup' ? {role, ...contact} : {})}]
  setPhase('busy')
  setError('')
  try {
   const res = await fetch('/api/' + path, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)})
   const reply = await res.json().catch(() => null)
   if (!res.ok || !reply) refuse(explain(res.ok ? 502 : res.status, reply?.code))
   else if (path === 'account') {
    // Long enough to see the tick, short enough not to wait for it.
    setPhase('ok')
    await new Promise((next) => setTimeout(next, 450))
    await done(view === 'signup' ? role : undefined)
   } else setSent(true)
  } catch {
   refuse(explain(0))
  } finally {
   setPhase('idle')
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

 return (
  <AuthShell step={view} pitch={<Pitch tutor={view === 'signup' && role === 'tutor'} wide={view === 'forgot' || view === 'reset'} t={t} />}>
   <a className="si-back" href="#top"><ArrowLeft aria-hidden="true" />{t('Back to home', 'العودة للرئيسية')}</a>
   <h1 ref={heading} tabIndex={-1}>{title}</h1>
   <p className="si-lead">{lead}</p>

   {view === 'signin' && expired && !error && <p className="si-note" role="status">{t('You were signed out. Sign in to continue where you left off.', 'انتهت جلستك. سجل الدخول للمتابعة من حيث توقفت.')}</p>}

   {sent ? (
    <div className="si-sent" role="status">
     <span>{view === 'forgot' ? <MailCheck aria-hidden="true" /> : <Check aria-hidden="true" />}</span>
     <p>{view === 'forgot' ? t('If this email has an account, the link is on its way. Check your spam folder too.', 'إذا كان لهذا البريد حساب فسيصلك الرابط. تحقق من البريد غير المرغوب أيضاً.') : t('Your password is changed.', 'تم تغيير كلمة المرور.')}</p>
     <a className="si-submit" href="#signin"><span>{t('Go to sign in', 'تسجيل الدخول')}</span></a>
    </div>
   ) : (
    <form onSubmit={(event) => void submit(event)} onChange={() => { if (error) setError('') }}>
     {view === 'signup' && (
      <fieldset className="si-roles" data-role={role}>
       <legend>{t('I am a', 'أنا')}</legend>
       {([['parent', t('Parent or student', 'ولي أمر أو طالب'), Users], ['tutor', t('Tutor', 'معلم'), GraduationCap]] as const).map(([value, label, Icon]) => (
        <label key={value}>
         <input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} />
         <Icon aria-hidden="true" />{label}
        </label>
       ))}
      </fieldset>
     )}
     {view === 'signup' && (
      <div className="si-field si-extra">
       <label htmlFor="si-name">{t('Your name', 'اسمك')}</label>
       <div className="si-box"><UserRound aria-hidden="true" /><input id="si-name" name="name" autoComplete="name" maxLength={48} required pattern=".*\S.*" placeholder=" " /><Check className="si-valid" aria-hidden="true" /></div>
      </div>
     )}
     {view !== 'reset' && (
      <div className="si-field">
       <label htmlFor="si-email">{t('Email', 'البريد الإلكتروني')}</label>
       <div className="si-box"><Mail aria-hidden="true" /><input id="si-email" type="email" name="email" dir="ltr" autoComplete="email" inputMode="email" maxLength={254} required pattern="\S+@\S+\.\S+" placeholder=" " value={email} onChange={(event) => setEmail(event.target.value)} /><Check className="si-valid" aria-hidden="true" /></div>
      </div>
     )}
     {view === 'signup' && <PhoneField className="si-field si-extra" required label={t('WhatsApp number', 'رقم واتساب')} hint={role === 'tutor' ? t('Only our team sees it. Families do not.', 'يراه فريقنا فقط، ولا تراه الأسر.') : t('Only our team sees it. Tutors do not.', 'يراه فريقنا فقط، ولا يراه المعلمون.')} />}
     {view !== 'forgot' && <PasswordField key={view} fresh={view !== 'signin'} label={view === 'reset' ? t('New password', 'كلمة مرور جديدة') : t('Password', 'كلمة المرور')} />}
     {view === 'signin' && <a className="si-forgot" href="#forgot">{t('Forgot password?', 'نسيت كلمة المرور؟')}</a>}
     {error && <p className="si-error" role="alert" key={refusals}>{error}</p>}
     <SubmitButton phase={phase} label={action} wait={phase === 'ok' ? t('Done', 'تم') : t('Please wait…', 'لحظة من فضلك…')} />
    </form>
   )}

   {view === 'signin' && <div className="si-more">
    <p>{t('New here? Create an account:', 'ليس لديك حساب؟ أنشئ حساباً:')}</p>
    <div className="si-join"><a href="#signup">{t('Parent or student', 'ولي أمر أو طالب')}</a><a href="#signup/tutor">{t('Tutor', 'معلم')}</a></div>
   </div>}
   {view === 'signup' && <div className="si-more"><p>{t('Already have an account?', 'لديك حساب؟')} <a href="#signin">{t('Sign in', 'سجل الدخول')}</a></p></div>}
   {view === 'forgot' && !sent && <div className="si-more"><p><a href="#signin">{t('Back to sign in', 'العودة لتسجيل الدخول')}</a></p></div>}
  </AuthShell>
 )
}

// Parents see their path from sign-up to the weekly report, tutors an example request with bids. The sample figures are labelled examples.
// `wide` keeps the parent side to wide screens, for the short forms where a phone should show the form alone.
export function Pitch({tutor, wide = false, t}: {tutor: boolean; wide?: boolean; t: Tr}) {
 if (!tutor) return <Journey wide={wide} t={t} />
 const bids = [
  [t('8 lessons, twice a week', '٨ حصص، مرتان أسبوعياً'), t('SAR 95', '٩٥ ر.س')],
  [t('6 lessons, exam practice', '٦ حصص، تدريب للاختبار'), t('SAR 110', '١١٠ ر.س')],
  [t('10 lessons, full revision', '١٠ حصص، مراجعة شاملة'), t('SAR 90', '٩٠ ر.س')],
 ]
 return (
  <aside className="si-pitch" key="tutor">
   <h2>{t('Pick the requests you like. Set your own price.', 'اختر الطلبات التي تناسبك وحدد سعرك.')}</h2>
   <div className="si-card">
    <p><small>{t('Example request', 'مثال لطلب')}</small><b>{t('IGCSE Maths, Grade 10', 'رياضيات IGCSE، الصف العاشر')}</b></p>
    <ul>{bids.map(([plan, price], i) => (
     <li key={plan} className={i === 1 ? 'is-picked' : undefined}>
      <span><b>{i === 1 ? t('Your bid', 'عرضك') : t(`Bid ${i + 1}`, `العرض ${(i + 1).toLocaleString('ar-EG')}`)}</b>{plan}</span>
      <span><b>{price}</b>{t('per lesson', 'للحصة')}</span>
     </li>
    ))}</ul>
   </div>
  </aside>
 )
}

function Journey({wide, t}: {wide: boolean; t: Tr}) {
 const steps = [
  [UserRound, t('Sign up free', 'سجّل مجاناً'), t('Tell us your child’s grade and curriculum once.', 'أخبرنا بصف طفلك ومنهجه مرة واحدة.')],
  [CalendarCheck, t('Free assessment', 'تقييم مجاني'), t('A tutor meets your child online and finds the gaps. You pay nothing.', 'يقابل المعلّم طفلك عبر الإنترنت ويحدد نقاط الضعف، دون أي رسوم.')],
  [UserRoundCheck, t('Choose your tutor', 'اختر معلّمك'), t('Compare checks, prices and open times. You decide.', 'قارن الفحوصات والأسعار والمواعيد، والقرار لك.')],
  [ChartColumn, t('AI Periodic Reports', 'تقارير دورية بالذكاء الاصطناعي'), t('See lessons, homework and what comes next.', 'تابع الحصص والواجبات والخطوة التالية.')],
 ] as const
 const report = [
  [t('Lessons', 'الحصص'), t('2 of 2', '٢ من ٢')],
  [t('Homework', 'الواجبات'), t('2 of 2', '٢ من ٢')],
  [t('Average', 'المعدل'), t('84%', '٨٤٪')],
 ]
 return (
  <aside className={wide ? 'si-pitch si-parent si-wide' : 'si-pitch si-parent'} key="parent">
   <div className="si-hook">
    <h2>{t('Together, we build a generation of innovators.', 'معاً نبني جيلاً من المبتكرين.')}</h2>
    <p>{t('Register now and be part of a bright educational future.', 'سجّل الآن وكن جزءاً من مستقبل تعليمي مشرق.')}</p>
   </div>
   <ol className="si-journey" aria-label={t('How it works for parents', 'خطوات ولي الأمر')}>
    {steps.map(([Icon, title, body], i) => (
     <li key={title}>
      <span><Icon aria-hidden="true" /></span>
      <div>
       <b>{title}</b>
       <p>{body}</p>
       {i === steps.length - 1 && <dl><dt>{t('Example', 'مثال')}</dt>{report.map(([label, value]) => <dd key={label}>{label} <b>{value}</b></dd>)}</dl>}
      </div>
     </li>
    ))}
   </ol>
  </aside>
 )
}

import {useTr} from './BidFlow'

type Login = {role: string; confirmed: boolean; disabled: boolean}
/** An application sent without signing in has no account, so its profile cannot be published. An admin connects the account here. */
export function ConnectAccount({id, email, login, busy, run}: {id: string; email: string; login?: Login | null; busy: boolean; run: (path: string, body: object) => Promise<void>}) {
 const tr = useTr()
 const users = <a href="#dashboard/users">{tr('Users', 'المستخدمون')}</a>
 return <div><b>{tr('No account connected', 'لا يوجد حساب مرتبط')}</b>
  {!login ? <p>{tr('This person applied without signing in. The profile can be published once they have a tutor account with the same email. Ask them to sign up as a tutor, or create the account under', 'قدّم هذا الشخص الطلب دون تسجيل الدخول. يمكن نشر الملف بعد أن يكون له حساب معلم بالبريد نفسه. اطلب منه التسجيل كمعلم، أو أنشئ الحساب من صفحة')} {users}.</p>
   : login.disabled ? <p>{tr('The account with this email is disabled. Enable it first under', 'الحساب بهذا البريد معطّل. فعّله أولاً من صفحة')} {users}.</p>
   : login.role !== 'tutor' ? <p>{tr('The account with this email is not a tutor account. Ask them to sign up as a tutor with another email and apply again while signed in.', 'الحساب بهذا البريد ليس حساب معلم. اطلب منه التسجيل كمعلم ببريد آخر ثم التقديم وهو مسجل الدخول.')}</p>
   : <><p>{login.confirmed ? tr('A tutor account with the same email exists, and its email is confirmed.', 'يوجد حساب معلم بالبريد نفسه، والبريد مؤكد.') : tr('A tutor account with the same email exists, but its email is not confirmed. Call the applicant first and ask if the account is theirs.', 'يوجد حساب معلم بالبريد نفسه لكن البريد غير مؤكد. اتصل بمقدم الطلب أولاً واسأله إن كان الحساب له.')}</p>
     <button disabled={busy} onClick={() => { if (confirm(tr('Connect this application to the account?', 'ربط هذا الطلب بالحساب؟') + '\n' + email)) void run('tutor-link', {application: id}) }}>{tr('Connect account', 'ربط الحساب')}</button></>}
 </div>
}

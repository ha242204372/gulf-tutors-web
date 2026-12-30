import {useEffect, useRef, useState} from 'react'
import {adminStep, type Stage} from '../lib/onboarding'

type Row = {id: string; email: string; display_name: string | null; whatsapp: string | null; role: 'parent' | 'tutor' | 'admin'; created_at: string; must_change_password: boolean; disabled_at: string | null; test_account: boolean; tutor_step: Stage | 'rejected' | null}
type Issued = {email: string; temporaryPassword: string}
const roles: Row['role'][] = ['parent', 'tutor', 'admin']

const card = 'rounded-2xl border border-[var(--vz-border)] bg-[var(--vz-surface)] p-5 shadow-sm sm:p-6'
const input = 'w-full min-h-11 rounded-xl border border-[var(--vz-border-strong)] bg-[var(--vz-surface)] px-3 py-2 text-[var(--vz-text)] placeholder:text-[var(--vz-text-2)] focus:border-[var(--vz-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--vz-accent)]/25'
const label = 'grid gap-1.5 text-sm font-semibold text-[var(--vz-text-2)]'
const button = 'min-h-11 rounded-xl px-4 font-bold transition disabled:cursor-not-allowed disabled:opacity-40'
const primary = `${button} bg-[var(--vz-accent)] text-[var(--vz-accent-text)] hover:bg-[var(--vz-accent-hover)]`
const ghost = `${button} border border-[var(--vz-border-strong)] text-[var(--vz-text)] hover:bg-[var(--vz-surface-2)]`
const danger = `${button} border border-rose-300 text-rose-700 hover:bg-rose-50`
const badge = 'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold'

export function AdminUsers({ar, currentId}: {ar: boolean; currentId?: string}) {
 const t = (en: string, a: string) => (ar ? a : en)
 const [q, setQ] = useState('')
 const [rows, setRows] = useState<Row[]>([])
 const [drafts, setDrafts] = useState<Record<string, Row['role']>>({})
 const [message, setMessage] = useState('')
 const [loading, setLoading] = useState(false)
 const [issued, setIssued] = useState<Issued | null>(null)
 const [newEmail, setNewEmail] = useState('')
 const [newRole, setNewRole] = useState<Row['role']>('parent')
 const [openId, setOpenId] = useState<string | null>(null)

 async function request(url: string, body?: unknown) {
  const res = await fetch(url, {
   method: body === undefined ? 'GET' : 'POST',
   headers: body === undefined ? undefined : {'Content-Type': 'application/json'},
   body: body === undefined ? undefined : JSON.stringify(body),
   cache: 'no-store',
  })
  if (res.status === 409) throw Error(t('Not allowed: the email already exists, or this is your own account.', 'غير مسموح: البريد موجود مسبقاً، أو هذا حسابك.'))
  if (!res.ok) throw Error(t('Request failed. Check the details and try again.', 'فشل الطلب. راجع التفاصيل وحاول مجدداً.'))
  return res.json()
 }

 async function load(search: string) {
  setLoading(true)
  try {
   setRows(await request('/api/admin/users?q=' + encodeURIComponent(search)))
   setDrafts({})
  } catch {
   setMessage(t('Could not load users.', 'تعذر تحميل المستخدمين.'))
  } finally {
   setLoading(false)
  }
 }

 useEffect(() => {
  const timer = setTimeout(() => void load(q.trim().toLowerCase()), 250)
  return () => clearTimeout(timer)
 }, [q])

 const working = useRef(false)
 const [busy, setBusy] = useState(false)
 async function run(action: () => Promise<void>, fallback: string) {
  // One action at a time: a double click on Reset password would replace the password that is on screen.
  if (working.current) return
  working.current = true
  setBusy(true)
  setMessage('')
  try {
   await action()
   await load(q.trim().toLowerCase())
  } catch (error) {
   setMessage(error instanceof Error ? error.message : fallback)
  } finally {
   working.current = false
   setBusy(false)
  }
 }

 const create = (event: React.FormEvent) => {
  event.preventDefault()
  void run(async () => {
   const created = await request('/api/admin/users', {email: newEmail.trim().toLowerCase(), role: newRole})
   setIssued({email: created.email, temporaryPassword: created.temporaryPassword})
   setNewEmail('')
  }, t('Could not create the user.', 'تعذر إنشاء المستخدم.'))
 }

 const saveRole = (row: Row) => {
  const role = drafts[row.id]
  if (!role || role === row.role) return
  void run(async () => {
   await request(`/api/admin/users/${row.id}/role`, {role})
   setMessage(t(`Role updated for ${row.email}. They must sign in again.`, `تم تحديث دور ${row.email}. يجب عليه تسجيل الدخول مجدداً.`))
  }, t('Could not change the role.', 'تعذر تغيير الدور.'))
 }

 const resetPassword = (row: Row) => {
  void run(async () => {
   const reset = await request(`/api/admin/users/${row.id}/password`, {})
   setIssued({email: reset.email, temporaryPassword: reset.temporaryPassword})
  }, t('Could not reset the password.', 'تعذر إعادة تعيين كلمة المرور.'))
 }

 const toggleDisabled = (row: Row) => {
  const disabled = !row.disabled_at
  void run(async () => {
   await request(`/api/admin/users/${row.id}/disabled`, {disabled})
   setMessage(disabled
    ? t(`${row.email} is disabled and signed out.`, `تم تعطيل ${row.email} وتسجيل خروجه.`)
    : t(`${row.email} is enabled again.`, `تم تفعيل ${row.email} من جديد.`))
  }, t('Could not update the account.', 'تعذر تحديث الحساب.'))
 }

 const toggleTest = (row: Row) => {
  void run(async () => {
   await request(`/api/admin/users/${row.id}/test-account`, {test: !row.test_account})
   setMessage(row.test_account
    ? t(`${row.email} is no longer a test account.`, `${row.email} لم يعد حساب تجريبي.`)
    : t(`${row.email} is now a test account and can be entered.`, `${row.email} أصبح حساباً تجريبياً ويمكن الدخول إليه.`))
  }, t('Could not change the test flag.', 'تعذر تغيير علامة الحساب التجريبي.'))
 }

 const enterAs = async (row: Row) => {
  setMessage('')
  try {
   await request(`/api/admin/users/${row.id}/sign-in-as`, {})
   location.hash = '#dashboard/home'
   location.reload()
  } catch (error) {
   setMessage(error instanceof Error ? error.message : t('Could not enter this account.', 'تعذر الدخول إلى هذا الحساب.'))
  }
 }

 return (
  <section className="mx-auto grid w-full max-w-5xl gap-6 px-1 py-2" aria-labelledby="admin-users-title">
   <header className="grid gap-1">
    <h2 id="admin-users-title" className="text-2xl font-extrabold text-[var(--vz-text)]">{t('Users', 'المستخدمون')}</h2>
    <p className="text-sm text-[var(--vz-text-2)]">{t('Each account has one role. Changing a role, resetting a password or disabling an account signs that user out.', 'لكل حساب دور واحد. تغيير الدور أو إعادة تعيين كلمة المرور أو تعطيل الحساب يسجل خروج المستخدم.')}</p>
   </header>

   <form onSubmit={create} className={`${card} grid gap-4 sm:grid-cols-[1fr_160px_auto] sm:items-end`} aria-label={t('Add user', 'مستخدم جديد')}>
    <label className={label}>
     {t('Email', 'البريد الإلكتروني')}
     <input type="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} className={input} placeholder="name@example.com" autoComplete="off" />
    </label>
    <label className={label}>
     {t('Role', 'الدور')}
     <select value={newRole} onChange={(e) => setNewRole(e.target.value as Row['role'])} className={input}>
      {roles.map((r) => <option key={r} value={r}>{r}</option>)}
     </select>
    </label>
    <button type="submit" disabled={busy || !newEmail.trim()} className={primary}>{t('Create user', 'إنشاء المستخدم')}</button>
   </form>

   {issued && (
    <div role="status" className={`${card} grid gap-3 border-[var(--vz-border)] bg-[var(--vz-surface-2)]`}>
     <p className="text-sm text-[var(--vz-text)]">
      {t(`Temporary password for ${issued.email}. Copy it now: it is shown only once. The user must choose a new password at sign-in.`,
        `كلمة المرور المؤقتة لـ ${issued.email}. انسخها الآن: تظهر مرة واحدة فقط. يجب على المستخدم اختيار كلمة مرور جديدة عند تسجيل الدخول.`)}
     </p>
     <code className="break-all rounded-xl bg-[var(--vz-bg)] px-4 py-3 font-mono text-lg text-[var(--vz-accent-2)]">{issued.temporaryPassword}</code>
     <div className="flex flex-wrap gap-3">
      <button type="button" className={primary} onClick={() => void navigator.clipboard?.writeText(issued.temporaryPassword)}>{t('Copy', 'نسخ')}</button>
      <button type="button" className={ghost} onClick={() => setIssued(null)}>{t('Done, hide it', 'تم، أخفِها')}</button>
     </div>
    </div>
   )}

   <div className="grid gap-3">
    <div className="flex flex-wrap items-center justify-between gap-3">
     <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search by email', 'ابحث بالبريد الإلكتروني')} aria-label={t('Search by email', 'ابحث بالبريد الإلكتروني')} className={`${input} sm:max-w-sm`} />
     <span className="text-sm text-[var(--vz-text-2)]">{rows.length} {t('accounts', 'حسابات')}</span>
    </div>
    {message && <p role="alert" className="rounded-xl border border-[var(--vz-border)] bg-[var(--vz-surface-2)] px-4 py-3 text-sm text-[var(--vz-text)]">{message}</p>}
    {loading && <p className="text-sm text-[var(--vz-text-2)]">{t('Loading…', 'جارٍ التحميل…')}</p>}
   </div>

   <ul className="grid gap-3">
    {rows.map((row) => {
     const own = row.id === currentId
     const changed = !!drafts[row.id] && drafts[row.id] !== row.role
     const expanded = openId === row.id
     const panelId = 'user-panel-' + row.id
     return (
      <li key={row.id} className={`${card} p-0 overflow-hidden`}>
       <button
        type="button"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={() => setOpenId(expanded ? null : row.id)}
        className="flex w-full min-h-14 items-center justify-between gap-4 px-5 py-4 text-start transition hover:bg-[var(--vz-surface-2)] sm:px-6"
       >
        <span className="grid min-w-0 gap-2">
         <span className="truncate text-base font-bold text-[var(--vz-text)]">{row.email}{own && <span className="ms-2 text-xs font-semibold text-[var(--vz-accent-2)]">({t('you', 'أنت')})</span>}</span>
         {(row.display_name || row.whatsapp) && <span className="text-sm text-[var(--vz-text-2)]">{row.display_name}{row.display_name && row.whatsapp && ' · '}{row.whatsapp && <bdi dir="ltr">{row.whatsapp}</bdi>}</span>}
         <span className="flex flex-wrap gap-2">
          <span className={`${badge} bg-[var(--vz-surface-2)] text-[var(--vz-text-2)]`}>{row.role}</span>
          <span className={`${badge} ${row.disabled_at ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>{row.disabled_at ? t('Disabled', 'معطل') : t('Active', 'نشط')}</span>
          {row.must_change_password && <span className={`${badge} bg-amber-50 text-amber-800`}>{t('Temporary password', 'كلمة مرور مؤقتة')}</span>}
          {row.test_account && <span className={`${badge} bg-violet-50 text-violet-800`}>{t('Test account', 'حساب تجريبي')}</span>}
          {row.tutor_step && <span className={`${badge} bg-sky-50 text-sky-800`}>{adminStep(row.tutor_step, t)}</span>}
         </span>
        </span>
        <span aria-hidden="true" className={`shrink-0 text-xl text-[var(--vz-text-2)] transition-transform ${expanded ? 'rotate-180' : ''}`}>⌄</span>
       </button>

       {expanded && (
        <div id={panelId} className="grid gap-4 border-t border-[var(--vz-border)] px-5 py-5 sm:px-6">
         <div className="grid gap-3 sm:grid-cols-[minmax(0,220px)_1fr] sm:items-end">
          <label className={label}>
           {t('Change role', 'تغيير الدور')}
           <select value={drafts[row.id] ?? row.role} disabled={own} onChange={(e) => setDrafts({...drafts, [row.id]: e.target.value as Row['role']})} className={input}>
            {roles.map((r) => <option key={r} value={r}>{r}</option>)}
           </select>
          </label>
          <div className="flex flex-wrap gap-2 sm:justify-end">
           <button type="button" className={primary} disabled={busy || own || !changed} onClick={() => saveRole(row)}>{t('Save role', 'حفظ الدور')}</button>
          </div>
         </div>
         <div className="flex flex-wrap gap-2 border-t border-[var(--vz-border)] pt-4">
          {row.test_account && <button type="button" className={primary} disabled={own} onClick={() => void enterAs(row)}>{t('Sign in as', 'الدخول كهذا الحساب')}</button>}
          <button type="button" className={ghost} disabled={busy || own || row.role === 'admin'} onClick={() => toggleTest(row)}>{row.test_account ? t('Remove test flag', 'إزالة علامة التجربة') : t('Mark as test account', 'تعيين كحساب تجريبي')}</button>
          <button type="button" className={ghost} disabled={busy || own} onClick={() => resetPassword(row)}>{t('Reset password', 'إعادة تعيين كلمة المرور')}</button>
          <button type="button" className={row.disabled_at ? ghost : danger} disabled={busy || own} onClick={() => toggleDisabled(row)}>
           {row.disabled_at ? t('Enable account', 'تفعيل الحساب') : t('Disable account', 'تعطيل الحساب')}
          </button>
         </div>
         {own && <p className="text-xs text-[var(--vz-text-2)]">{t('You cannot change your own role, reset your password or disable your account.', 'لا يمكنك تغيير دورك أو إعادة تعيين كلمة مرورك أو تعطيل حسابك.')}</p>}
        </div>
       )}
      </li>
     )
    })}
   </ul>
   {!loading && rows.length === 0 && <p className="text-sm text-[var(--vz-text-2)]">{t('No accounts match this search.', 'لا توجد حسابات مطابقة.')}</p>}
  </section>
 )
}

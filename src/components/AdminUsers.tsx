import {useEffect, useState} from 'react'

type Row = {id: string; email: string; role: 'parent' | 'tutor' | 'admin'; created_at: string; must_change_password: boolean; disabled_at: string | null; application_status: string | null}
type Issued = {email: string; temporaryPassword: string}
const roles: Row['role'][] = ['parent', 'tutor', 'admin']
// Explicit look so the fields are visible on the dark dashboard, whatever the global styles do.
const field: React.CSSProperties = {display: 'block', width: '100%', maxWidth: 340, padding: 10, margin: '6px 0 12px', background: '#102839', color: '#ffffff', border: '1px solid #ffffff40', borderRadius: 10}

// Admin-only: list accounts, create accounts with a temporary password, change roles, and reset passwords.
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
   const data: Row[] = await request('/api/admin/users?q=' + encodeURIComponent(search))
   setRows(data)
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

 async function create(event: React.FormEvent) {
  event.preventDefault()
  setMessage('')
  try {
   const created = await request('/api/admin/users', {email: newEmail.trim().toLowerCase(), role: newRole})
   setIssued({email: created.email, temporaryPassword: created.temporaryPassword})
   setNewEmail('')
   await load(q.trim().toLowerCase())
  } catch (error) {
   setMessage(error instanceof Error ? error.message : t('Could not create the user.', 'تعذر إنشاء المستخدم.'))
  }
 }

 async function saveRole(row: Row) {
  const role = drafts[row.id]
  if (!role || role === row.role) return
  setMessage('')
  try {
   await request(`/api/admin/users/${row.id}/role`, {role})
   setMessage(t(`Role updated for ${row.email}. They must sign in again.`, `تم تحديث دور ${row.email}. يجب عليه تسجيل الدخول مجدداً.`))
   await load(q.trim().toLowerCase())
  } catch (error) {
   setMessage(error instanceof Error ? error.message : t('Could not change the role.', 'تعذر تغيير الدور.'))
  }
 }

 async function resetPassword(row: Row) {
  setMessage('')
  try {
   const reset = await request(`/api/admin/users/${row.id}/password`, {})
   setIssued({email: reset.email, temporaryPassword: reset.temporaryPassword})
   await load(q.trim().toLowerCase())
  } catch (error) {
   setMessage(error instanceof Error ? error.message : t('Could not reset the password.', 'تعذر إعادة تعيين كلمة المرور.'))
  }
 }

 async function toggleDisabled(row: Row) {
  setMessage('')
  try {
   const disabled = !row.disabled_at
   await request(`/api/admin/users/${row.id}/disabled`, {disabled})
   setMessage(disabled
    ? t(`${row.email} is disabled and signed out.`, `تم تعطيل ${row.email} وتسجيل خروجه.`)
    : t(`${row.email} is enabled again.`, `تم تفعيل ${row.email} من جديد.`))
   await load(q.trim().toLowerCase())
  } catch (error) {
   setMessage(error instanceof Error ? error.message : t('Could not update the account.', 'تعذر تحديث الحساب.'))
  }
 }

 return (
  <section className="admin-users">
   <h2>{t('Users', 'المستخدمون')}</h2>
   <p>{t('Each account has one role. Changing a role or resetting a password signs that user out.', 'لكل حساب دور واحد. تغيير الدور أو إعادة تعيين كلمة المرور يسجل خروج المستخدم.')}</p>

   <form onSubmit={(event) => void create(event)} aria-label={t('Add user', 'مستخدم جديد')}>
    <h3>{t('Add user', 'مستخدم جديد')}</h3>
    <label>
     {t('Email', 'البريد الإلكتروني')}
     <input type="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} style={field} />
    </label>
    <label>
     {t('Role', 'الدور')}
     <select value={newRole} onChange={(e) => setNewRole(e.target.value as Row['role'])}>
      {roles.map((r) => (
       <option key={r} value={r}>{r}</option>
      ))}
     </select>
    </label>
    <button type="submit" disabled={!newEmail.trim()}>{t('Create with temporary password', 'إنشاء بكلمة مرور مؤقتة')}</button>
   </form>

   {issued && (
    <div role="status" className="temp-password">
     <p>
      {t(`Temporary password for ${issued.email}. Copy it now: it is shown only once. The user must choose a new password at sign-in.`,
        `كلمة المرور المؤقتة لـ ${issued.email}. انسخها الآن: تظهر مرة واحدة فقط. يجب على المستخدم اختيار كلمة مرور جديدة عند تسجيل الدخول.`)}
     </p>
     <code>{issued.temporaryPassword}</code>
     <div>
      <button type="button" onClick={() => void navigator.clipboard?.writeText(issued.temporaryPassword)}>{t('Copy', 'نسخ')}</button>
      <button type="button" onClick={() => setIssued(null)}>{t('Done, hide it', 'تم، أخفِها')}</button>
     </div>
    </div>
   )}

   <input
    type="search"
    style={field}
    value={q}
    onChange={(e) => setQ(e.target.value)}
    placeholder={t('Search by email', 'ابحث بالبريد الإلكتروني')}
    aria-label={t('Search by email', 'ابحث بالبريد الإلكتروني')}
   />
   {message && <p role="alert">{message}</p>}
   {loading && <p>{t('Loading…', 'جارٍ التحميل…')}</p>}
   <table>
    <thead>
     <tr>
      <th>{t('Email', 'البريد الإلكتروني')}</th>
      <th>{t('Role', 'الدور')}</th>
      <th>{t('Tutor application', 'طلب التدريس')}</th>
      <th>{t('Password', 'كلمة المرور')}</th>
      <th>{t('Status', 'الحالة')}</th>
      <th />
     </tr>
    </thead>
    <tbody>
     {rows.map((row) => {
      const own = row.id === currentId
      return (
       <tr key={row.id}>
        <td>{row.email}</td>
        <td>
         <select
          value={drafts[row.id] ?? row.role}
          disabled={own}
          onChange={(e) => setDrafts({...drafts, [row.id]: e.target.value as Row['role']})}
          aria-label={t('Role', 'الدور') + ' ' + row.email}
         >
          {roles.map((r) => (
           <option key={r} value={r}>{r}</option>
          ))}
         </select>
        </td>
        <td>{row.application_status ?? '—'}</td>
        <td>{row.must_change_password ? t('Temporary', 'مؤقتة') : '—'}</td>
        <td>{row.disabled_at ? t('Disabled', 'معطل') : t('Active', 'نشط')}</td>
        <td>
         <button type="button" onClick={() => void toggleDisabled(row)} disabled={own}>
          {row.disabled_at ? t('Enable', 'تفعيل') : t('Disable', 'تعطيل')}
         </button>
         <button type="button" onClick={() => void saveRole(row)} disabled={own || !drafts[row.id] || drafts[row.id] === row.role}>
          {t('Save role', 'حفظ الدور')}
         </button>
         <button type="button" onClick={() => void resetPassword(row)} disabled={own}>
          {own ? t('Your account', 'حسابك') : t('Reset password', 'إعادة تعيين كلمة المرور')}
         </button>
        </td>
       </tr>
      )
     })}
    </tbody>
   </table>
  </section>
 )
}

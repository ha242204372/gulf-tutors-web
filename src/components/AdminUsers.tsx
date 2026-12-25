import {useEffect, useState} from 'react'

type Row = {id: string; email: string; role: 'parent' | 'tutor' | 'admin'; created_at: string; application_status: string | null}
const roles: Row['role'][] = ['parent', 'tutor', 'admin']

// Admin-only: list accounts and change each account's single role.
export function AdminUsers({ar, currentId}: {ar: boolean; currentId?: string}) {
 const t = (en: string, a: string) => (ar ? a : en)
 const [q, setQ] = useState('')
 const [rows, setRows] = useState<Row[]>([])
 const [drafts, setDrafts] = useState<Record<string, Row['role']>>({})
 const [message, setMessage] = useState('')
 const [loading, setLoading] = useState(false)

 async function load(search: string) {
  setLoading(true)
  try {
   const res = await fetch('/api/admin/users?q=' + encodeURIComponent(search), {cache: 'no-store'})
   if (!res.ok) throw Error(String(res.status))
   const data: Row[] = await res.json()
   setRows(data)
   setDrafts({})
   setMessage('')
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

 async function save(row: Row) {
  const role = drafts[row.id]
  if (!role || role === row.role) return
  setMessage('')
  try {
   const res = await fetch(`/api/admin/users/${row.id}/role`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({role}),
   })
   if (res.status === 409) throw Error(t('You cannot change your own role.', 'لا يمكنك تغيير دورك.'))
   if (!res.ok) throw Error(t('Could not change the role.', 'تعذر تغيير الدور.'))
   setMessage(t(`Role updated for ${row.email}. They must sign in again.`, `تم تحديث الدور لـ ${row.email}. يجب تسجيل الدخول مجدداً.`))
   await load(q.trim().toLowerCase())
  } catch (error) {
   setMessage(error instanceof Error ? error.message : t('Could not change the role.', 'تعذر تغيير الدور.'))
  }
 }

 return (
  <section className="admin-users">
   <h2>{t('Users', 'المستخدمون')}</h2>
   <p>{t('Each account has one role. Changing it signs that user out.', 'لكل حساب دور واحد. تغيير الدور يسجّل خروج المستخدم.')}</p>
   <input
    type="search"
    value={q}
    onChange={(e) => setQ(e.target.value)}
    placeholder={t('Search by email', 'ابحث بالبريد الإلكتروني')}
    aria-label={t('Search by email', 'ابحث بالبريد الإلكتروني')}
   />
   {message && <p role="status">{message}</p>}
   {loading && <p>{t('Loading…', 'جارٍ التحميل…')}</p>}
   <table>
    <thead>
     <tr>
      <th>{t('Email', 'البريد')}</th>
      <th>{t('Role', 'الدور')}</th>
      <th>{t('Tutor application', 'طلب التدريس')}</th>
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
        <td>
         <button
          type="button"
          onClick={() => void save(row)}
          disabled={own || !drafts[row.id] || drafts[row.id] === row.role}
         >
          {own ? t('Your account', 'حسابك') : t('Save', 'حفظ')}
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

// Checks the admin user-management API against a running server.
// Needs three existing accounts (passed by environment, never stored in the repo):
//   USERS_TEST_BASE      e.g. http://127.0.0.1:4000 (default)
//   USERS_TEST_ADMIN     admin email, USERS_TEST_ADMIN_PASSWORD
//   USERS_TEST_PARENT    parent email, USERS_TEST_PARENT_PASSWORD
// The parent's role is changed to tutor and back to parent; the run ends with the original role.
const base = process.env.USERS_TEST_BASE || 'http://127.0.0.1:4000'
const origin = process.env.USERS_TEST_ORIGIN || 'http://localhost:5173'
const admin = {email: process.env.USERS_TEST_ADMIN, password: process.env.USERS_TEST_ADMIN_PASSWORD}
const parent = {email: process.env.USERS_TEST_PARENT, password: process.env.USERS_TEST_PARENT_PASSWORD}

let pass = 0
let fail = 0
function check(name, ok, detail = '') {
 if (ok) pass++
 else fail++
 console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`)
}

async function signIn(account) {
 const res = await fetch(base + '/api/account', {
  method: 'POST',
  headers: {'Content-Type': 'application/json', Origin: origin},
  body: JSON.stringify({email: account.email, password: account.password, action: 'login'}),
 })
 const cookie = res.headers.get('set-cookie')?.split(';')[0]
 if (!res.ok || !cookie) throw Error(`sign-in failed for ${account.email}: ${res.status}`)
 return cookie
}

function api(cookie, path, options = {}) {
 return fetch(base + path, {
  ...options,
  headers: {Origin: origin, 'Content-Type': 'application/json', ...(cookie ? {Cookie: cookie} : {})},
 })
}

if ([admin.email, admin.password, parent.email, parent.password].some((v) => !v)) {
 console.error('Set USERS_TEST_ADMIN, USERS_TEST_ADMIN_PASSWORD, USERS_TEST_PARENT and USERS_TEST_PARENT_PASSWORD.')
 process.exit(2)
}

const adminCookie = await signIn(admin)
const parentCookie = await signIn(parent)

// Access control
let res = await api(parentCookie, '/api/admin/users')
check('non-admin cannot list users', res.status === 403, `status ${res.status}`)
res = await api(null, '/api/admin/users')
check('anonymous cannot list users', res.status === 403, `status ${res.status}`)

// Listing
res = await api(adminCookie, '/api/admin/users?q=' + encodeURIComponent(parent.email))
const listed = res.ok ? await res.json() : []
const row = listed.find((r) => r.email === parent.email.toLowerCase())
check('admin lists users and finds the test parent', res.ok && !!row, `status ${res.status}`)
const originalRole = row?.role
const parentId = row?.id

// Input validation
res = await api(adminCookie, '/api/admin/users/not-a-uuid/role', {method: 'POST', body: JSON.stringify({role: 'tutor'})})
check('invalid user id is rejected', res.status === 400, `status ${res.status}`)
const adminRow = listed.find((r) => r.role === 'admin') || (await (await api(adminCookie, '/api/admin/users?q=' + encodeURIComponent(admin.email))).json()).find((r) => r.email === admin.email.toLowerCase())
res = await api(adminCookie, `/api/admin/users/${parentId}/role`, {method: 'POST', body: JSON.stringify({role: 'superuser'})})
check('unknown role is rejected', res.status === 400, `status ${res.status}`)

// Self-demotion is refused
res = await api(adminCookie, `/api/admin/users/${adminRow?.id}/role`, {method: 'POST', body: JSON.stringify({role: 'parent'})})
check('admin cannot change own role', res.status === 409, `status ${res.status}`)

// Role change works, and the old session is dropped
if (parentId && originalRole) {
 const target = originalRole === 'tutor' ? 'parent' : 'tutor'
 res = await api(adminCookie, `/api/admin/users/${parentId}/role`, {method: 'POST', body: JSON.stringify({role: target})})
 check('admin changes another user role', res.ok, `status ${res.status}`)
 const after = await (await api(adminCookie, '/api/admin/users?q=' + encodeURIComponent(parent.email))).json()
 check('new role is shown in the list', after.find((r) => r.id === parentId)?.role === target)
 const stale = await api(parentCookie, '/api/workspace')
 const staleBody = stale.ok ? await stale.json().catch(() => ({})) : {}
 check('old session is no longer signed in after a role change', !stale.ok || !staleBody.user, `status ${stale.status}`)

 // Put the test account back to its original role
 res = await api(adminCookie, `/api/admin/users/${parentId}/role`, {method: 'POST', body: JSON.stringify({role: originalRole})})
 check('test account restored to its original role', res.ok, `status ${res.status}`)
} else {
 check('test parent found for role change', false, 'no id or role')
}

console.log(`\n${pass} PASS, ${fail} FAIL`)
process.exit(fail ? 1 : 0)

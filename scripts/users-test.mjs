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

// Returns the sign-in status without throwing, for checks that expect a refusal.
async function attempt(email, password) {
 const res = await fetch(base + '/api/account', {
  method: 'POST',
  headers: {'Content-Type': 'application/json', Origin: origin},
  body: JSON.stringify({email, password, action: 'login'}),
 })
 return res.status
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

// Account creation with a temporary password, forced change, and admin reset
const newEmail = `users-test-${Date.now()}@example.invalid`
res = await api(parentCookie, '/api/admin/users', {method: 'POST', body: JSON.stringify({email: newEmail, role: 'parent'})})
check('non-admin cannot create users', res.status === 403, `status ${res.status}`)

res = await api(adminCookie, '/api/admin/users', {method: 'POST', body: JSON.stringify({email: newEmail, role: 'parent'})})
const created = res.ok ? await res.json() : {}
check('admin creates a user with a temporary password', res.status === 201 && created.temporaryPassword?.length >= 10, `status ${res.status}`)
const temporary = created.temporaryPassword

res = await api(adminCookie, '/api/admin/users', {method: 'POST', body: JSON.stringify({email: newEmail, role: 'parent'})})
check('a duplicate email is refused', res.status === 409, `status ${res.status}`)

const newCookie = await signIn({email: newEmail, password: temporary})
res = await api(newCookie, '/api/family', {method: 'POST', body: JSON.stringify({action: 'create', nickname: 'Test'})})
check('an account with a temporary password cannot use other endpoints', res.status === 403, `status ${res.status}`)
let workspace = await (await api(newCookie, '/api/workspace')).json()
check('workspace reports that the password must change', workspace.user?.must_change_password === true)

const chosen = `Chosen-${Date.now()}-pw`
res = await api(newCookie, '/api/settings', {method: 'POST', body: JSON.stringify({action: 'password', current: temporary, password: chosen})})
check('user chooses a new password', res.ok, `status ${res.status}`)
check('temporary password stops working after the change', (await attempt(newEmail, temporary)) === 401)
const signedInAfter = await signIn({email: newEmail, password: chosen})
workspace = await (await api(signedInAfter, '/api/workspace')).json()
check('the forced change flag is cleared', workspace.user?.must_change_password === false)

// Admin reset of a forgotten password
res = await api(parentCookie, `/api/admin/users/${created.id}/password`, {method: 'POST'})
check('non-admin cannot reset passwords', res.status === 403, `status ${res.status}`)
res = await api(adminCookie, `/api/admin/users/${created.id}/password`, {method: 'POST'})
const reset = res.ok ? await res.json() : {}
check('admin issues a new temporary password', res.ok && reset.temporaryPassword?.length >= 10, `status ${res.status}`)
check('the previously chosen password stops working after reset', (await attempt(newEmail, chosen)) === 401)
check('the reset temporary password works', (await attempt(newEmail, reset.temporaryPassword)) === 200)
workspace = await (await api(signedInAfter, '/api/workspace')).json()
check('the old session is signed out after reset', !workspace.user)

// Entering test accounts (sign-in as) and returning to the admin
const cookieFrom = (list, name) => list.find((c) => c.startsWith(name + '='))?.split(';')[0] || null
res = await api(adminCookie, `/api/admin/users/${created.id}/sign-in-as`, {method: 'POST', body: '{}'})
check('a real account cannot be entered', res.status === 403, `status ${res.status}`)
res = await api(adminCookie, `/api/admin/users/${created.id}/test-account`, {method: 'POST', body: JSON.stringify({test: true})})
check('admin marks an account as a test account', res.ok, `status ${res.status}`)
res = await api(adminCookie, `/api/admin/users/${created.id}/sign-in-as`, {method: 'POST', body: '{}'})
check('admin enters a test account', res.ok, `status ${res.status}`)
const enteredCookie = cookieFrom(res.headers.getSetCookie(), 'vz_session')
const adminBackup = cookieFrom(res.headers.getSetCookie(), 'vz_admin')
workspace = await (await api(enteredCookie, '/api/workspace')).json()
check('entered session shows the account and marks it as impersonated', workspace.user?.email === newEmail && !!workspace.user?.impersonator_id)
res = await api(enteredCookie, '/api/admin/users')
check('entered account has no admin rights', res.status === 403, `status ${res.status}`)
// A browser sends both cookies: the entered session and the admin's backup.
res = await api(`${enteredCookie}; ${adminBackup}`, '/api/admin/return', {method: 'POST', body: '{}'})
check('return ends the entered account', res.ok, `status ${res.status}`)
const restoredCookie = cookieFrom(res.headers.getSetCookie(), 'vz_session')
workspace = await (await api(restoredCookie, '/api/workspace')).json()
check('admin session is restored after return', workspace.user?.role === 'admin' && !workspace.user?.impersonator_id)
workspace = await (await api(enteredCookie, '/api/workspace')).json()
check('the entered session is closed after return', !workspace.user)
check('admin backup cookie was present', !!adminBackup)
res = await api(adminCookie, `/api/admin/users/${created.id}/test-account`, {method: 'POST', body: JSON.stringify({test: false})})
check('test flag is removed again', res.ok, `status ${res.status}`)

// Disable and enable
const liveCookie = await signIn({email: newEmail, password: reset.temporaryPassword})
res = await api(adminCookie, `/api/admin/users/${adminRow?.id}/disabled`, {method: 'POST', body: JSON.stringify({disabled: true})})
check('admin cannot disable own account', res.status === 409, `status ${res.status}`)
res = await api(parentCookie, `/api/admin/users/${created.id}/disabled`, {method: 'POST', body: JSON.stringify({disabled: true})})
check('non-admin cannot disable accounts', res.status === 403, `status ${res.status}`)
res = await api(adminCookie, `/api/admin/users/${created.id}/disabled`, {method: 'POST', body: JSON.stringify({disabled: true})})
check('admin disables an account', res.ok, `status ${res.status}`)
check('disabled account cannot sign in', (await attempt(newEmail, reset.temporaryPassword)) === 403)
workspace = await (await api(liveCookie, '/api/workspace')).json()
check('disabling ends the account\'s open session', !workspace.user)
res = await api(adminCookie, `/api/admin/users/${created.id}/disabled`, {method: 'POST', body: JSON.stringify({disabled: false})})
check('admin enables the account again', res.ok, `status ${res.status}`)
check('re-enabled account can sign in', (await attempt(newEmail, reset.temporaryPassword)) === 200)

// First sign-in, as people really do it, and guessing
check('a space copied with the password is ignored', (await attempt(newEmail, reset.temporaryPassword + ' ')) === 200)
check('a short wrong password is refused like any other', (await attempt(newEmail, 'short')) === 401)
const guesses = []
for (let i = 0; i < 10; i++) guesses.push(await attempt(newEmail, 'Wrong-guess-' + i))
check('password guessing on one account is stopped', guesses[0] === 401 && guesses[9] === 429, guesses.join(','))

console.log(`\n${pass} PASS, ${fail} FAIL`)
process.exit(fail ? 1 : 0)

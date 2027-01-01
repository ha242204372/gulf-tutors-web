// Adversarial QA suite: access control, sessions, CSRF, rate limits, payments,
// races, input handling and uploads. Local PostgreSQL only.
// Each check asserts the SECURE behaviour. A FAIL is a finding to review.
import {spawn, spawnSync} from 'node:child_process'
import {createHash, randomBytes, randomUUID} from 'node:crypto'
import {readFileSync, readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import pg from 'pg'
import {requireDatabaseUrl} from './load-env.mjs'
import {gateway} from '../server/payments.mjs'

const PORT = 4088
const BASE = `http://127.0.0.1:${PORT}/api/`
const PW = 'Correct-Horse-9'
const PW2 = 'Battery-Staple-7'
const u = new URL(requireDatabaseUrl())
assert(['localhost', '127.0.0.1'].includes(u.hostname), 'adversarial suite runs on local PostgreSQL only')
const schema = 'adv_' + randomUUID().replaceAll('-', '')
u.searchParams.set('options', '-c search_path=' + schema)

const admin = new pg.Client({connectionString: requireDatabaseUrl()})
await admin.connect()
await admin.query('CREATE SCHEMA ' + schema)
const setup = new pg.Client({connectionString: u.href})
await setup.connect()
for (const f of readdirSync('db/migrations').filter((x) => x.endsWith('.sql')).sort()) {
  await setup.query(readFileSync('db/migrations/' + f, 'utf8'))
}
await setup.end()

const db = new pg.Pool({connectionString: u.href, max: 20})
// Idle-client errors during a deliberate PostgreSQL restart must not kill the test process.
db.on('error', (err) => console.warn('test pool idle error (expected during restart):', err.message))
admin.on('error', (err) => console.warn('admin client error:', err.message))
const q = (sql, params) => db.query(sql, params).then((r) => r.rows)

// Never leave the test server behind, even if this process crashes.
process.on('exit', () => {
  try {
    child?.kill()
  } catch {}
})
const child = spawn(process.execPath, ['server/index.mjs'], {
  env: {
    ...process.env,
    VIZPROLMS_PORT: String(PORT),
    NODE_ENV: 'development',
    LIVEKIT_URL: 'ws://127.0.0.1:1',
    LIVEKIT_API_KEY: 'test',
    LIVEKIT_API_SECRET: randomUUID(),
    DATABASE_URL: u.href,
    MOYASAR_SECRET_KEY: '',
  },
})
let childLog = ''
child.stderr.on('data', (d) => (childLog += d))
await new Promise((ok, no) => {
  child.stdout.once('data', ok)
  child.once('exit', () => no(new Error('server did not start: ' + childLog)))
})

const results = []
const infos = []
async function check(name, fn) {
  try {
    await fn()
    results.push(['PASS', name])
    console.log('PASS', name)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    results.push(['FAIL', name])
    console.log('FAIL', name, '\n      ', message.slice(0, 700))
  }
}
function info(name, text) {
  infos.push(name)
  console.log('INFO', name, '-', text)
}

function actor() {
  let cookie = ''
  return {
    user: null,
    get cookie() {
      return cookie
    },
    set cookie(v) {
      cookie = v
    },
    async req(route, {method, body, headers = {}} = {}) {
      const r = await fetch(BASE + route, {
        method: method || (body === undefined ? 'GET' : 'POST'),
        headers: {'content-type': 'application/json', cookie, ...headers},
        body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
      })
      const sc = r.headers.get('set-cookie')
      if (sc) cookie = sc.split(';')[0]
      const raw = await r.text()
      let json = raw
      try {
        json = JSON.parse(raw)
      } catch {}
      return {status: r.status, body: json, raw, headers: r.headers}
    },
  }
}

async function newAccount(role, label) {
  const a = actor()
  const email = `${label}.${randomUUID().slice(0, 8)}@example.invalid`
  const r = await a.req('account', {body: {email, password: PW, role, action: 'register'}})
  assert.equal(r.status, 200, `register ${role}: ${r.status} ${r.raw}`)
  const ws = await a.req('workspace')
  a.user = ws.body.user
  a.email = email
  return a
}

async function promoteAdmin(a) {
  await q("UPDATE accounts SET role='admin' WHERE id=$1", [a.user.id])
  await q('DELETE FROM sessions WHERE account_id=$1', [a.user.id])
  const b = actor()
  const r = await b.req('account', {body: {email: a.email, password: PW}})
  assert.equal(r.status, 200, 'admin re-login: ' + r.raw)
  const ws = await b.req('workspace')
  assert.equal(ws.body.user.role, 'admin')
  b.user = ws.body.user
  return b
}

const denied = (s) => s >= 400 && s < 500

// ---------- Accounts used across checks ----------
const parentA = await newAccount('parent', 'parent-a')
const parentB = await newAccount('parent', 'parent-b')
const tutorT = await newAccount('tutor', 'tutor-t')
const anon = actor()
const adminA = await promoteAdmin(await newAccount('parent', 'admin-seed'))

const kidA = (await parentA.req('family', {body: {action: 'create', nickname: 'Amal'}})).status
assert.equal(kidA, 200, 'setup: create learner')
const learnerA = (await parentA.req('workspace')).body.learners[0]
await parentB.req('family', {body: {action: 'create', nickname: 'Hana'}})
const learnerB = (await parentB.req('workspace')).body.learners[0]

const bookingRes = await parentA.req('bookings', {
  body: {parent_name: 'A', parent_email: parentA.email, student_grade: '10', curriculum_slug: 'igcse'},
})
assert.equal(bookingRes.status, 201, 'setup: booking ' + bookingRes.raw)
const bookingA = bookingRes.body.booking.id

// ---------- 1. Access control and roles ----------
await check('1.1 anonymous workspace returns no user', async () => {
  const r = await anon.req('workspace')
  assert.equal(r.body.user, null)
})
await check('1.2 anonymous writes are rejected (family, checkout, clips, coach, media)', async () => {
  for (const [route, body] of [
    ['family', {action: 'create', nickname: 'Anon'}],
    ['checkout', {id: randomUUID(), currency: 'SAR'}],
    ['clips', {id: bookingA, action: 'list'}],
    ['coach', {kind: 'summary', notes: 'abc'}],
    ['media', {action: 'list', booking: bookingA}],
  ]) {
    const r = await anon.req(route, {body})
    assert.ok(denied(r.status), `${route} anonymous -> ${r.status}`)
  }
})
await check('1.3 role escalation: registering as admin is rejected and no admin row exists', async () => {
  const x = actor()
  const r = await x.req('account', {body: {email: `esc.${randomUUID().slice(0, 6)}@example.invalid`, password: PW, role: 'admin', action: 'register'}})
  assert.ok(denied(r.status), 'register admin -> ' + r.status)
  const rows = await q("SELECT 1 FROM accounts WHERE role='admin' AND email LIKE 'esc.%'")
  assert.equal(rows.length, 0)
})
await check('1.4 parent cannot use admin review, publish, commission, business or retry endpoints', async () => {
  const probes = [
    ['review', {kind: 'booking', id: bookingA, status: 'closed', previous: 'pending'}, 'POST'],
    ['media', {action: 'publish', id: randomUUID(), publish: true}, 'POST'],
    ['commission', {rate: 1, version: 0}, 'POST'],
    ['tutor-onboarding', undefined, 'GET'],
    ['tutor-onboarding', {action: 'demo', id: randomUUID()}, 'POST'],
    ['tutor-documents/' + randomUUID(), undefined, 'GET'],
    ['tutor-papers', {application: randomUUID(), kind: 'permit', until: '2099-01-01'}, 'POST'],
    ['tutor-papers/' + randomUUID(), undefined, 'GET'],
    ['site', {palette: 'rose'}, 'POST'],
    ['business', undefined, 'GET'],
    ['earnings', {action: 'retry-report', id: bookingA}, 'POST'],
  ]
  for (const [route, body, method] of probes) {
    const r = await parentA.req(route, {body, method})
    assert.ok(denied(r.status), `parent ${method} ${route} -> ${r.status}`)
  }
})
await check('1.5 tutor cannot use admin review or publish endpoints', async () => {
  const r1 = await tutorT.req('review', {body: {kind: 'booking', id: bookingA, status: 'closed', previous: 'pending'}})
  assert.ok(denied(r1.status), 'tutor review -> ' + r1.status)
  const r2 = await tutorT.req('media', {body: {action: 'publish', id: randomUUID(), publish: true}})
  assert.ok(denied(r2.status), 'tutor publish -> ' + r2.status)
  const r3 = await tutorT.req('tutor-onboarding', {body: {action: 'demo', id: randomUUID()}})
  assert.equal(r3.status, 403, 'tutor demo result -> ' + r3.status)
  const r4 = await tutorT.req('tutor-documents/' + randomUUID())
  assert.equal(r4.status, 403, 'tutor opens a document -> ' + r4.status)
})
await check('1.6 positive control: admin can reach business and review', async () => {
  const biz = await adminA.req('business?currency=SAR&mode=test')
  assert.equal(biz.status, 200, 'admin business -> ' + biz.status)
  const rv = await adminA.req('review', {body: {kind: 'application', id: randomUUID(), status: 'reviewing', previous: 'pending'}})
  assert.equal(rv.status, 409, 'admin review on missing row should be 409, got ' + rv.status)
})

// ---------- 2. Cross-account IDOR ----------
await check('2.1 parent B does not see parent A booking or learner in workspace', async () => {
  const ws = await parentB.req('workspace')
  assert.ok(!ws.body.bookings.some((b) => b.id === bookingA), 'A booking leaked to B')
  assert.ok(!ws.body.learners.some((l) => l.id === learnerA.id), 'A learner leaked to B')
  const own = await parentA.req('workspace')
  assert.ok(own.body.bookings.some((b) => b.id === bookingA), 'positive control failed: A cannot see own booking')
})
await check('2.2 parent B cannot link A booking to a learner', async () => {
  const r = await parentB.req('family', {body: {action: 'link', id: bookingA, learner: learnerB.id}})
  assert.ok(denied(r.status), 'link -> ' + r.status)
  const [row] = await q('SELECT learner_id FROM assessment_bookings WHERE id=$1', [bookingA])
  assert.equal(row.learner_id, null)
})
await check('2.3 parent A cannot link own booking to parent B learner', async () => {
  const r = await parentA.req('family', {body: {action: 'link', id: bookingA, learner: learnerB.id}})
  assert.ok(denied(r.status), 'cross-owner learner link -> ' + r.status)
  const [row] = await q('SELECT learner_id FROM assessment_bookings WHERE id=$1', [bookingA])
  assert.equal(row.learner_id, null)
})
await check('2.4 parent B cannot rename parent A learner', async () => {
  const r = await parentB.req('family', {body: {action: 'rename', id: learnerA.id, nickname: 'Hacked'}})
  assert.ok(denied(r.status), 'rename -> ' + r.status)
  const [row] = await q('SELECT nickname FROM learners WHERE id=$1', [learnerA.id])
  assert.equal(row.nickname, 'Amal')
})
await check('2.5 parent B cannot read lesson clips of parent A booking', async () => {
  const r = await parentB.req('clips', {body: {id: bookingA, action: 'list'}})
  assert.ok(denied(r.status), 'clips list -> ' + r.status)
})
await check('2.6 parent B cannot verify parent A order or any unknown order', async () => {
  const r = await parentB.req('verify', {body: {id: bookingA}})
  assert.ok(denied(r.status), 'verify -> ' + r.status)
})
await check('2.7 parent B earnings do not include parent A booking', async () => {
  const r = await parentB.req('earnings')
  assert.ok(Array.isArray(r.body) && !r.body.some((x) => x.booking_id === bookingA), 'earnings leak')
})
await check('2.8 media download of unknown or foreign file is 404', async () => {
  const r = await parentB.req('media/' + randomUUID())
  assert.equal(r.status, 404)
})

// ---------- 3. Sessions and cookies ----------
await check('3.1 wrong password and unknown email return identical 401 bodies', async () => {
  const x = actor()
  const wrong = await x.req('account', {body: {email: parentA.email, password: 'Wrong-Password-1'}})
  const unknown = await x.req('account', {body: {email: 'nobody.' + randomUUID().slice(0, 6) + '@example.invalid', password: 'Wrong-Password-1'}})
  assert.equal(wrong.status, 401)
  assert.equal(unknown.status, 401)
  assert.deepEqual(wrong.body, unknown.body, 'error bodies differ, enables account enumeration')
  assert.equal(wrong.body.error, 'Invalid credentials')
})
await check('3.2 session cookie is HttpOnly and SameSite=Lax', async () => {
  const x = actor()
  const r = await x.req('account', {body: {email: parentA.email, password: PW}})
  const sc = r.headers.get('set-cookie') || ''
  assert.match(sc, /HttpOnly/i)
  assert.match(sc, /SameSite=Lax/i)
})
await check('3.3 logout invalidates the session server-side', async () => {
  const x = await newAccount('parent', 'logout')
  const old = x.cookie
  await x.req('logout', {body: {}})
  const reused = actor()
  reused.cookie = old
  const ws = await reused.req('workspace')
  assert.equal(ws.body.user, null, 'old cookie still valid after logout')
})
await check('3.4 expired session is rejected', async () => {
  const key = randomBytes(32).toString('hex')
  const digest = createHash('sha256').update(key).digest('hex')
  await q("INSERT INTO sessions(digest,account_id,expires_at) VALUES($1,$2,now()-interval '1 hour')", [digest, parentA.user.id])
  const x = actor()
  x.cookie = 'vz_session=' + key
  const ws = await x.req('workspace')
  assert.equal(ws.body.user, null)
})
await check('3.5 password change revokes other sessions and keeps the current one', async () => {
  const s1 = await newAccount('parent', 'pwchange')
  const s2 = actor()
  const login = await s2.req('account', {body: {email: s1.email, password: PW}})
  assert.equal(login.status, 200)
  const change = await s1.req('settings', {body: {action: 'password', current: PW, password: PW2}})
  assert.equal(change.status, 200, 'change password: ' + change.raw)
  assert.equal((await s2.req('workspace')).body.user, null, 'other session survived password change')
  assert.ok((await s1.req('workspace')).body.user, 'current session was revoked')
})
await check('3.6 password change requires the current password', async () => {
  const s = await newAccount('parent', 'pwcurrent')
  const r = await s.req('settings', {body: {action: 'password', current: 'Not-The-Password-1', password: PW2}})
  assert.ok(denied(r.status), 'wrong current password -> ' + r.status)
})

// ---------- 4. CSRF ----------
await check('4.1 non-JSON POST to /api/logout is rejected and the session survives', async () => {
  const x = await newAccount('parent', 'csrf-ct')
  const r = await fetch(BASE + 'logout', {method: 'POST', headers: {'content-type': 'text/plain', cookie: x.cookie}, body: '{}'})
  assert.ok(denied(r.status), 'text/plain logout -> ' + r.status)
  assert.ok((await x.req('workspace')).body.user, 'session killed by CSRF')
})
await check('4.2 cross-site JSON POST is rejected and the session survives', async () => {
  const x = await newAccount('parent', 'csrf-xs')
  const r = await x.req('logout', {body: {}, headers: {'sec-fetch-site': 'cross-site'}})
  assert.ok(denied(r.status), 'cross-site logout -> ' + r.status)
  assert.ok((await x.req('workspace')).body.user, 'session killed by cross-site request')
})
await check('4.3 JSON POST without Sec-Fetch-Site is accepted (informational)', async () => {
  const x = await newAccount('parent', 'csrf-none')
  const r = await x.req('logout', {body: {}})
  info('4.3', `status ${r.status}. Browsers block cross-origin JSON without CORS, and the server sends no CORS headers, so the risk is low. Note only.`)
})

// ---------- 5. Rate limits (run after a window reset below) ----------
const rateLimitCheck = async () => {
  await check('5.1 registration is throttled per IP (21st attempt in a minute gets 429)', async () => {
    const statuses = []
    for (let i = 0; i < 21; i++) {
      const x = actor()
      const r = await x.req('account', {body: {email: `rl${i}.${randomUUID().slice(0, 6)}@example.invalid`, password: PW, role: 'parent', action: 'register'}})
      statuses.push(r.status)
    }
    assert.equal(statuses[20], 429, 'statuses: ' + statuses.join(','))
  })
  await check('5.2 rotating X-Forwarded-For does not bypass the limit', async () => {
    const x = actor()
    const r = await x.req('account', {
      body: {email: `xff.${randomUUID().slice(0, 6)}@example.invalid`, password: PW, role: 'parent', action: 'register'},
      headers: {'x-forwarded-for': '203.0.113.' + Math.floor(Math.random() * 250)},
    })
    assert.equal(r.status, 429, 'spoofed XFF bypassed the limit: ' + r.status)
  })
  info('5.3', 'Limits are stored in PostgreSQL. Behind a reverse proxy set TRUST_PROXY to the hop count, or all users share the proxy address.')
}

// ---------- 6. Races ----------
await check('6.1 ten parallel family creates with the same nickname: exactly one succeeds', async () => {
  const results = await Promise.all(
    Array.from({length: 10}, () => parentA.req('family', {body: {action: 'create', nickname: 'Layla'}})),
  )
  const ok = results.filter((r) => r.status === 200).length
  assert.equal(ok, 1, 'successes: ' + results.map((r) => r.status).join(','))
  const rows = await q("SELECT 1 FROM learners WHERE owner_id=$1 AND lower(nickname)='layla'", [parentA.user.id])
  assert.equal(rows.length, 1)
})
await check('6.2 ten parallel review transitions on one application: exactly one succeeds', async () => {
  const t = await newAccount('tutor', 'race-tutor')
  const app = await t.req('tutor-applications', {
    body: {
      full_name: 'Race Tutor', email: t.email, whatsapp: '+966500000000', country: 'KSA', gender: 'female',
      curricula: ['igcse'], subjects: ['maths'], qualifications: 'BSc Mathematics', years_experience: 3, demo_availability: 'Weekends',
    },
  })
  assert.equal(app.status, 201, 'application: ' + app.raw)
  const appId = app.body.application.id
  const results = await Promise.all(
    Array.from({length: 10}, () => adminA.req('review', {body: {kind: 'application', id: appId, status: 'reviewing', previous: 'pending'}})),
  )
  assert.equal(results.filter((r) => r.status === 200).length, 1, 'successes: ' + results.map((r) => r.status).join(','))
  const log = await q("SELECT 1 FROM review_log WHERE item=$1 AND status='reviewing'", [appId])
  assert.equal(log.length, 1, 'audit rows: ' + log.length)
  globalThis.acceptedTutor = {t, appId}
})

// ---------- 7. Payments (in process with a mock gateway) ----------
const invoices = new Map()
const transport = async (url, init) => {
  if (init.method === 'POST') {
    const body = JSON.parse(init.body)
    const id = 'inv_' + randomUUID()
    const inv = {id, status: 'initiated', amount: body.amount, currency: body.currency, metadata: body.metadata, url: 'https://moyasar.com/mock/' + id}
    invoices.set(id, inv)
    return {ok: true, json: async () => ({...inv})}
  }
  const id = decodeURIComponent(url.split('/invoices/')[1])
  const inv = invoices.get(id)
  if (!inv) return {ok: false, status: 404, json: async () => ({})}
  return {ok: true, json: async () => ({...inv})}
}
const pkgs = await q('SELECT id,price_sar FROM packages WHERE sessions_per_month IS NOT NULL ORDER BY sort_order')
const [pkgA, pkgB] = pkgs
process.env.MOYASAR_SECRET_KEY = 'sk_test_placeholder'
process.env.PUBLIC_ORIGIN = 'https://test.invalid'
const routes = {}
gateway({post: (path, handler) => (routes[path] = handler), locals: {}}, db, transport)
const route = (path) => routes[path]
const fakeRes = () => {
  const out = {}
  out.json = (x) => (out.body = x)
  out.sendStatus = (x) => (out.body = x)
  return out
}

await check('7.1 ten parallel checkouts for the same package: exactly one open order', async () => {
  const user = {id: parentB.user.id, role: 'parent'}
  const results = await Promise.allSettled(
    Array.from({length: 10}, () => route('/api/checkout')({user, body: {id: pkgA.id, currency: 'SAR'}}, fakeRes())),
  )
  const ok = results.filter((r) => r.status === 'fulfilled').length
  assert.equal(ok, 1, 'successful checkouts: ' + ok)
  const rows = await q("SELECT 1 FROM package_orders WHERE account_id=$1 AND package_id=$2 AND status IN ('creating','open')", [user.id, pkgA.id])
  assert.equal(rows.length, 1)
})
await check('7.2 client-sent amount and price are ignored; charge equals the database price', async () => {
  const user = {id: parentA.user.id, role: 'parent'}
  const res = fakeRes()
  await route('/api/checkout')({user, body: {id: pkgB.id, currency: 'SAR', amount: 1, price_sar: 1}}, res)
  const [order] = await q('SELECT invoice_id,amount_minor FROM package_orders WHERE account_id=$1 AND package_id=$2', [user.id, pkgB.id])
  assert.equal(order.amount_minor, Math.round(Number(pkgB.price_sar) * 100), 'stored amount differs from DB price')
  assert.equal(invoices.get(order.invoice_id).amount, order.amount_minor, 'gateway amount differs from stored amount')
})
await check('7.3 unsupported currency is rejected', async () => {
  await assert.rejects(
    route('/api/checkout')({user: {id: parentA.user.id, role: 'parent'}, body: {id: pkgA.id, currency: 'USD'}}, fakeRes()),
    (e) => e.status === 400,
  )
})
await check('7.4 callback with forged metadata or amount does not mark the order paid', async () => {
  const user = {id: parentB.user.id, role: 'parent'}
  const [order] = await q("SELECT id,invoice_id FROM package_orders WHERE account_id=$1 AND status='open'", [user.id])
  const inv = invoices.get(order.invoice_id)
  const savedMeta = inv.metadata
  inv.status = 'paid'
  inv.metadata = {order: randomUUID()}
  await assert.rejects(route('/api/moyasar/callback/:id')({params: {id: order.id}}, fakeRes()), (e) => e.status === 409)
  inv.metadata = savedMeta
  inv.amount = inv.amount + 100
  await assert.rejects(route('/api/moyasar/callback/:id')({params: {id: order.id}}, fakeRes()), (e) => e.status === 409)
  inv.amount = inv.amount - 100
  const [after] = await q('SELECT status FROM package_orders WHERE id=$1', [order.id])
  assert.notEqual(after.status, 'paid', 'forged payment marked the order paid')
  globalThis.openOrder = {id: order.id, invoice: order.invoice_id, user}
  inv.status = 'initiated'
})
await check('7.5 valid payment marks paid once; replayed callbacks create one receipt', async () => {
  const {id, invoice, user} = globalThis.openOrder
  const inv = invoices.get(invoice)
  inv.status = 'paid'
  for (let i = 0; i < 3; i++) await route('/api/moyasar/callback/:id')({params: {id}}, fakeRes())
  const [order] = await q('SELECT status FROM package_orders WHERE id=$1', [id])
  assert.equal(order.status, 'paid')
  const receipts = await q('SELECT 1 FROM package_receipts WHERE order_id=$1', [id])
  assert.equal(receipts.length, 1, 'receipts: ' + receipts.length)
  assert.ok(user)
})
await check('7.6 another parent cannot verify the paid order; unknown callback id is rejected', async () => {
  const {id} = globalThis.openOrder
  await assert.rejects(route('/api/verify')({user: {id: parentA.user.id, role: 'parent'}, body: {id}}, fakeRes()), (e) => e.status === 403)
  await assert.rejects(route('/api/moyasar/callback/:id')({params: {id: randomUUID()}}, fakeRes()), (e) => e.status === 403)
})
await check('7.7 live key without ENABLE_LIVE_PAYMENTS fails closed', async () => {
  process.env.MOYASAR_SECRET_KEY = 'sk_live_placeholder'
  const liveRoutes = {}
  gateway({post: (path, handler) => (liveRoutes[path] = handler), locals: {}}, db, transport)
  await assert.rejects(
    liveRoutes['/api/checkout']({user: {id: parentA.user.id, role: 'parent'}, body: {id: pkgA.id, currency: 'SAR'}}, fakeRes()),
    (e) => e.status === 503,
  )
  process.env.MOYASAR_SECRET_KEY = 'sk_test_placeholder'
})
await check('7.8 HTTP checkout with no gateway key returns 503 (fail closed)', async () => {
  const r = await parentA.req('checkout', {body: {id: pkgA.id, currency: 'SAR'}})
  assert.equal(r.status, 503, 'checkout over HTTP -> ' + r.status)
})

// ---------- 8. Input handling ----------
await check('8.1 malformed JSON returns 400 with a generic message and no stack', async () => {
  const r = await anon.req('account', {body: '{"email": '})
  assert.equal(r.status, 400)
  assert.equal(r.body.error, 'Request failed')
  assert.ok(!/SyntaxError|\n\s+at /.test(r.raw))
})
await check('8.2 body over 100 KB returns 413', async () => {
  const r = await anon.req('account', {body: JSON.stringify({email: 'x'.repeat(150000)})})
  assert.equal(r.status, 413, 'status ' + r.status)
})
await check('8.3 deeply nested JSON does not crash the server', async () => {
  const deep = '['.repeat(5000) + ']'.repeat(5000)
  const r = await anon.req('bookings', {body: deep})
  assert.ok(r.status < 500, 'deep nesting -> ' + r.status)
  assert.equal((await fetch(BASE + 'health')).status, 200, 'server down after deep JSON')
})
await check('8.4 SQL-shaped nickname is rejected and the accounts table still exists', async () => {
  const r = await parentA.req('family', {body: {action: 'create', nickname: "x'; DROP TABLE accounts;--"}})
  assert.ok(denied(r.status), 'SQL-shaped nickname -> ' + r.status)
  const [t] = await q("SELECT to_regclass('accounts') AS t")
  assert.ok(t.t, 'accounts table is gone')
})
await check('8.5 HTML nickname is rejected; Arabic nickname is accepted', async () => {
  const bad = await parentA.req('family', {body: {action: 'create', nickname: '<img src=x onerror=alert(1)>'}})
  assert.ok(denied(bad.status), 'HTML nickname -> ' + bad.status)
  const good = await parentA.req('family', {body: {action: 'create', nickname: 'نور'}})
  assert.equal(good.status, 200, 'Arabic nickname -> ' + good.status)
})
await check('8.6 injected preferred_gender and tutor filter parameters are handled safely', async () => {
  const b = await anon.req('bookings', {body: {parent_name: 'X', parent_email: 'x@example.invalid', student_grade: '10', curriculum_slug: 'igcse', preferred_gender: "female'; DROP TABLE accounts;--"}})
  assert.ok(denied(b.status), 'injected gender -> ' + b.status)
  const t = await anon.req("tutors?curriculum=' OR '1'='1")
  assert.equal(t.status, 200, 'tutor filter -> ' + t.status)
  assert.ok(Array.isArray(t.body.tutors))
  const arr = await anon.req('tutors?subject[]=maths')
  assert.equal(arr.status, 200)
})
await check('8.7 unknown route returns 404 with no stack trace', async () => {
  const r = await anon.req('nope')
  assert.equal(r.status, 404)
  assert.ok(!/\n\s+at /.test(r.raw))
})
await check('8.8 health endpoint does not reveal internal error text when the DB is unhealthy (static check)', async () => {
  const src = readFileSync('server/index.mjs', 'utf8')
  const block = src.slice(src.indexOf("app.get('/api/health'"), src.indexOf("app.get('/api/tutors'"))
  assert.ok(!/error:\s*error instanceof Error\s*\?\s*error\.message/.test(block), 'health returns raw error.message on 503')
})

// ---------- 9. Uploads (media) ----------
const {t: T, appId} = globalThis.acceptedTutor
const adminReview = await adminA.req('review', {body: {kind: 'application', id: appId, status: 'accepted', previous: 'reviewing'}})
assert.equal(adminReview.status, 200, 'setup: accept tutor ' + adminReview.raw)
const CHUNK_B64 = 'A'.repeat(86000)
const mp4 = Buffer.concat([Buffer.alloc(4), Buffer.from('ftyp'), Buffer.alloc(20)]).toString('base64')
const start = (label = 'Lesson') => T.req('media', {body: {action: 'start', application: appId, mime: 'video/mp4', label}})

await check('9.1 parent cannot start an application upload', async () => {
  const r = await parentA.req('media', {body: {action: 'start', application: appId, mime: 'video/mp4', label: 'x'}})
  assert.ok(denied(r.status), 'parent application upload -> ' + r.status)
})
await check('9.2 out-of-order chunk is rejected', async () => {
  const s = await start()
  assert.equal(s.status, 200)
  const r = await T.req('media', {body: {action: 'chunk', id: s.body.id, index: 1, data: mp4, last: true}})
  assert.equal(r.status, 409, 'out-of-order -> ' + r.status)
})
await check('9.3 MIME declared as video but content is a PDF is rejected', async () => {
  const s = await start()
  const pdf = Buffer.from('%PDF-1.4 fake').toString('base64')
  const r = await T.req('media', {body: {action: 'chunk', id: s.body.id, index: 0, data: pdf, last: true}})
  assert.equal(r.status, 400, 'PDF as mp4 -> ' + r.status)
})
await check('9.4 oversize chunk (over the base64 limit) is rejected', async () => {
  const s = await start()
  const r = await T.req('media', {body: {action: 'chunk', id: s.body.id, index: 0, data: 'A'.repeat(90000), last: false}})
  assert.equal(r.status, 400, 'oversize chunk -> ' + r.status)
})
await check('9.5 total over 12 MB returns 413 on the chunk that crosses the limit', async () => {
  const s = await start()
  let firstFail = -1
  for (let i = 0; i < 209; i++) {
    const r = await T.req('media', {body: {action: 'chunk', id: s.body.id, index: i, data: CHUNK_B64, last: false}})
    if (r.status === 413) {
      firstFail = i
      break
    }
    assert.equal(r.status, 200, 'chunk ' + i + ' -> ' + r.status)
  }
  assert.equal(firstFail, 195, 'first 413 at chunk ' + firstFail)
})
await check('9.6 valid video uploads, owner can download, other parent cannot, label is sanitised', async () => {
  const s = await start('<b>Lesson 1</b>')
  const up = await T.req('media', {body: {action: 'chunk', id: s.body.id, index: 0, data: mp4, last: true}})
  assert.equal(up.status, 200, 'valid upload -> ' + up.status)
  const fileId = up.body.id
  const own = await T.req('media/' + fileId)
  assert.equal(own.status, 200, 'owner download -> ' + own.status)
  const other = await parentA.req('media/' + fileId)
  assert.equal(other.status, 404, 'parent downloaded tutor file -> ' + other.status)
  const list = await T.req('media', {body: {action: 'list', application: appId}})
  const item = list.body.find((x) => x.id === fileId)
  assert.ok(item, 'uploaded file missing from list')
  assert.ok(!/[<>]/.test(item.label), 'label not sanitised: ' + item.label)
})

// ---------- Leftover-state and cleanup ----------
await check('10.1 database tables survived all injection attempts', async () => {
  const [t] = await q("SELECT count(*)::int n FROM information_schema.tables WHERE table_schema=$1", [schema])
  assert.ok(t.n >= 70, 'table count ' + t.n)
})

// ---------- 11. Survives a PostgreSQL restart ----------
// Needs a restartable local cluster: QA_PG_CTL = path to pg_ctl, QA_PG_DATA = its data dir.
if (!process.env.QA_PG_CTL || !process.env.QA_PG_DATA) {
  info('11', 'skipped: set QA_PG_CTL and QA_PG_DATA to a restartable local cluster')
} else {
  await check('11.1 API survives a PostgreSQL restart and answers health again', async () => {
    // stdio is ignored: the restarted server inherits pipes, and spawnSync would wait for them forever.
    const restart = spawnSync(process.env.QA_PG_CTL, ['-D', process.env.QA_PG_DATA, '-m', 'fast', 'restart', '-w'], {stdio: 'ignore', timeout: 60000})
    assert.equal(restart.status, 0, 'pg_ctl restart failed: status ' + restart.status + ' ' + (restart.error?.message || ''))
    assert.equal(child.exitCode, null, 'API process exited on database restart (exit ' + child.exitCode + ')')
    let last = 0
    for (let i = 0; i < 20 && last !== 200; i++) {
      last = await fetch(BASE + 'health').then((r) => r.status).catch(() => 0)
      if (last !== 200) await new Promise((r) => setTimeout(r, 500))
    }
    assert.equal(last, 200, 'health did not recover, last status ' + last)
  })
}

// ---------- 5. Rate limits last (needs an idle window) ----------
console.log('waiting 65s for the rate-limit window to reset...')
await new Promise((r) => setTimeout(r, 65000))
await rateLimitCheck()

// ---------- Summary and cleanup ----------
const failed = results.filter((r) => r[0] === 'FAIL')
console.log('\n==== Adversarial suite summary ====')
console.log(`PASS ${results.length - failed.length}  FAIL ${failed.length}  INFO ${infos.length}`)
for (const [, name] of failed) console.log('  FAIL', name)

child.kill()
await db.end()
// A fresh connection: the setup client may have been dropped by the deliberate restart.
const cleanup = new pg.Client({connectionString: requireDatabaseUrl()})
await cleanup.connect()
await cleanup.query(`DROP SCHEMA ${schema} CASCADE`)
await cleanup.end()
await admin.end().catch(() => {})
process.exitCode = failed.length ? 1 : 0

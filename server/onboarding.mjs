import {randomUUID} from 'node:crypto'
import express from 'express'
import {allow} from './ratelimit.mjs'
import {types} from './media.mjs'

export const REQUIRED = ['identity', 'degree', 'teaching', 'iban']
const KINDS = [...REQUIRED, 'video']
const REASONS = ['blurry', 'expired', 'name', 'subject', 'audio', 'short', 'other']
const MB = 1024 * 1024
export const LIMITS = {document: 8 * MB, video: 40 * MB}
// One part of a file is up to 1 MB before base64. All unfinished uploads together stay in memory, so they have a limit.
const PART = MB, WAITING = 200 * MB, UPLOAD_MS = 20 * 60000
const UUID = /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
const valid = (ok, status = 403) => { if (!ok) throw Object.assign(Error(), {status}) }

/** Where an application stands. The last two words are for a tutor who only waits for us. */
export function stageOf({status, published, demo, documents}) {
 if (published) return 'published'
 const state = (kind) => documents.find((d) => d.kind === kind)?.state
 if (REQUIRED.some((k) => !state(k) || state(k) === 'returned')) return 'documents'
 if (REQUIRED.some((k) => state(k) !== 'verified')) return 'review'
 if (!demo) return 'demo'
 return status === 'accepted' ? 'publish' : 'approve'
}

const LIST = `SELECT a.id,a.status,a.account_id IS NOT NULL AS linked,
   EXISTS(SELECT FROM tutors t WHERE t.teacher_account=a.account_id AND t.is_verified) AS published,
   (SELECT checked_at FROM tutor_checks WHERE application_id=a.id AND kind='demo') AS demo,
   coalesce((SELECT json_agg(json_build_object('id',d.id,'kind',d.kind,'mime',d.mime,'label',d.label,'size',d.size,'state',d.state,'reason',d.reason,'note',d.note,'created_at',d.created_at,'reviewed_at',d.reviewed_at))
    FROM tutor_documents d WHERE d.application_id=a.id),'[]') AS documents FROM tutor_applications a`
const shape = (row) => ({...row, stage: stageOf(row)})

/** The step of each tutor account, by account id. An account without an application is left out. */
export async function stagesOf(db, accounts) {
 const {rows} = await db.query(LIST.replace('SELECT ', 'SELECT a.account_id,') + ' WHERE a.account_id=ANY($1) ORDER BY a.created_at DESC', [accounts])
 // The same choice as the tutor's own page: the newest application that was not rejected.
 return Object.fromEntries(rows.map((r) => r.account_id).map((id) => {
  const own = rows.filter((r) => r.account_id === id), row = own.find((r) => r.status !== 'rejected') || own[0]
  return [id, row.status === 'rejected' && !row.published ? 'rejected' : stageOf(row)]
 }))
}

/**
 * The publish gate. A profile that was already published keeps its flow: its tutor passed the checks we had then.
 * Call it inside the transaction that publishes, with the application locked.
 */
export async function mayPublish(one, application) {
 const row = await one(`SELECT EXISTS(SELECT FROM tutors WHERE teacher_account=$2 AND is_verified) OR
   (EXISTS(SELECT FROM tutor_checks WHERE application_id=$1 AND kind='demo') AND
   (SELECT count(*) FROM tutor_documents WHERE application_id=$1 AND state='verified' AND kind=ANY($3))=$4) AS ok`,
  [application.id, application.account_id, REQUIRED, REQUIRED.length])
 return row.ok
}

/** Goes before the general JSON parser, which stops at 100 KB. */
export const uploadParser = (app) => app.use('/api/tutor-documents', express.json({limit: '1500kb'}))

export function onboarding(app, db) {
 const one = async (...args) => (await db.query(...args)).rows[0]
 const query = async (...args) => (await db.query(...args)).rows
 const pending = new Map()
 setInterval(() => { for (const [k, v] of pending) if (v.until < Date.now()) pending.delete(k) }, 60000).unref()

 async function transaction(work) {
  const c = await db.connect()
  try {
   await c.query('BEGIN')
   const result = await work(async (...args) => (await c.query(...args)).rows[0])
   await c.query('COMMIT')
   return result
  } catch (e) { await c.query('ROLLBACK'); throw e } finally { c.release() }
 }
 const log = (get, application, document, kind, account, event) =>
  get('INSERT INTO tutor_document_log(application_id,document_id,kind,account_id,event) VALUES($1,$2,$3,$4,$5)', [application, document, kind, account, event])
 const load = async (get, id) => shape(await get(LIST + ' WHERE a.id=$1', [id]))

 app.get('/api/tutor-onboarding', async (req, res) => {
  valid(req.user, 401)
  const admin = req.user.role === 'admin'
  valid(admin || req.user.role === 'tutor')
  const rows = await query(LIST + ' WHERE $2 OR a.account_id=$1 ORDER BY a.created_at DESC LIMIT 200', [req.user.id, admin])
  res.json({rows: rows.map(shape)})
 })

 app.get('/api/tutor-onboarding/:id/log', async (req, res) => {
  valid(req.user, 401)
  valid(req.user.role === 'admin')
  valid(UUID.test(req.params.id), 404)
  res.json({rows: await query(`SELECT l.kind,l.event,l.created_at,coalesce(p.display_name,p.email) AS who FROM tutor_document_log l
   JOIN accounts p ON p.id=l.account_id WHERE l.application_id=$1 ORDER BY l.id DESC LIMIT 100`, [req.params.id])})
 })

 // An admin's decision on one document, or the result of the demo lesson.
 app.post('/api/tutor-onboarding', async (req, res) => {
  valid(req.user, 401)
  valid(req.user.role === 'admin')
  const {action, id, state, reason} = req.body, me = req.user.id
  valid(['review', 'demo'].includes(action) && typeof id === 'string' && UUID.test(id), 400)
  if (action === 'review') {
   const note = typeof req.body.note === 'string' ? req.body.note.trim() : ''
   valid(state === 'verified' || state === 'returned' && REASONS.includes(reason) && note.length <= 300 && (reason !== 'other' || note.length >= 5), 400)
   await transaction(async (get) => {
    const owner = await get('SELECT application_id FROM tutor_documents WHERE id=$1', [id])
    valid(owner, 409)
    // The application is always locked first, here, in an upload and in publishing, so they wait for each other.
    const a = await get('SELECT id,account_id,status FROM tutor_applications WHERE id=$1 FOR UPDATE', [owner.application_id])
    valid(a.status !== 'rejected', 409)
    const d = await get(`UPDATE tutor_documents SET state=$2,reason=$3,note=$4,reviewed_by=$5,reviewed_at=now() WHERE id=$1 AND state<>$2 RETURNING kind`,
     [id, state, state === 'returned' ? reason : null, state === 'returned' && note || null, me])
    valid(d, 409)
    await log(get, a.id, id, d.kind, me, state)
    // Families see these two checks on the tutor's page, so they follow the document.
    if (['identity', 'degree'].includes(d.kind)) await get(state === 'verified'
     ? 'INSERT INTO tutor_checks(application_id,kind,checked_by) VALUES($1,$2,$3) ON CONFLICT DO NOTHING'
     : 'DELETE FROM tutor_checks WHERE application_id=$1 AND kind=$2', state === 'verified' ? [a.id, d.kind, me] : [a.id, d.kind])
    if (a.status === 'pending') await get("UPDATE tutor_applications SET status='reviewing' WHERE id=$1", [a.id])
    const now = await load(get, a.id)
    const kind = state === 'returned' ? 'documentReturned' : now.stage === 'demo' && d.kind !== 'video' ? 'documentsVerified' : null
    if (kind && a.account_id) await get('INSERT INTO alerts(owner_id,kind,ref) VALUES($1,$2,$3) ON CONFLICT DO NOTHING', [a.account_id, kind, id])
   })
  } else {
   await transaction(async (get) => {
    const a = await get('SELECT id,account_id FROM tutor_applications WHERE id=$1 FOR UPDATE', [id])
    valid(a, 404)
    valid((await load(get, id)).stage === 'demo', 409)
    await get("INSERT INTO tutor_checks(application_id,kind,checked_by) VALUES($1,'demo',$2)", [id, me])
    await get("UPDATE tutor_applications SET status='accepted' WHERE id=$1", [id])
    await log(get, id, null, 'demo', me, 'demo passed')
    await get("INSERT INTO review_log(admin_id,entity,item,status) VALUES($1,'tutor_applications',$2,'demo passed, accepted')", [me, id])
    if (a.account_id) await get("INSERT INTO alerts(owner_id,kind,ref) VALUES($1,'tutorApproved',$2) ON CONFLICT DO NOTHING", [a.account_id, id])
   })
  }
  res.json({ok: true})
 })

 // A tutor can send a file for their own application, but never read one back.
 const uploadable = `SELECT a.id FROM tutor_applications a WHERE a.id=$1 AND a.account_id=$2 AND a.status<>'rejected'
  AND NOT EXISTS(SELECT FROM tutor_documents d WHERE d.application_id=a.id AND d.kind=$3 AND d.state='verified')`
 app.post('/api/tutor-documents', async (req, res) => {
  valid(req.user, 401)
  valid(req.user.role === 'tutor')
  const b = req.body, user = req.user.id
  if (b.action === 'start') {
   valid(KINDS.includes(b.kind) && typeof b.application === 'string' && UUID.test(b.application), 400)
   const video = b.kind === 'video'
   valid(typeof b.mime === 'string' && Object.hasOwn(types, b.mime) && b.mime.startsWith('video/') === video, 415)
   valid(Number.isInteger(b.size) && b.size > 0 && b.consent === true, 400)
   valid(b.size <= LIMITS[video ? 'video' : 'document'], 413)
   valid(await one("SELECT id FROM tutor_applications WHERE id=$1 AND account_id=$2", [b.application, user]))
   valid(await one(uploadable, [b.application, user, b.kind]), 409)
   valid(await allow(query, 'documents:' + user, 40, 3600000), 429)
   const id = randomUUID()
   pending.set(user, {id, application: b.application, kind: b.kind, mime: b.mime, size: b.size, bytes: 0, parts: [], consent: new Date(), until: Date.now() + UPLOAD_MS,
    label: String(b.label || '').replace(/[^\p{L}\p{M}\p{N} ._()-]/gu, '').trim().slice(-96) || 'file'})
   return res.json({id})
  }
  const upload = pending.get(user)
  valid(b.action === 'chunk' && upload && upload.id === b.id && b.index === upload.parts.length && upload.until > Date.now(), 409)
  valid(typeof b.data === 'string' && b.data.length > 0 && b.data.length <= Math.ceil(PART / 3) * 4, 400)
  const part = Buffer.from(b.data, 'base64')
  const waiting = [...pending.values()].reduce((n, v) => n + v.bytes, 0)
  valid(part.length && waiting + part.length <= WAITING, part.length ? 429 : 400)
  upload.bytes += part.length
  if (upload.bytes > upload.size) { pending.delete(user); valid(false, 413) }
  upload.parts.push(part)
  if (upload.bytes < upload.size) return res.json({ok: true})
  pending.delete(user)
  const payload = Buffer.concat(upload.parts)
  // The type is read from the file itself, not from its name.
  valid(types[upload.mime](payload), 415)
  const done = await transaction(async (get) => {
   await get('SELECT FROM tutor_applications WHERE id=$1 FOR UPDATE', [upload.application])
   valid(await get(uploadable, [upload.application, user, upload.kind]), 409)
   const before = (await load(get, upload.application)).stage
   await get('DELETE FROM tutor_documents WHERE application_id=$1 AND kind=$2', [upload.application, upload.kind])
   const {id} = await get('INSERT INTO tutor_documents(application_id,kind,mime,label,size,payload,consent_at) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id',
    [upload.application, upload.kind, upload.mime, upload.label, payload.length, payload, upload.consent])
   await log(get, upload.application, id, upload.kind, user, 'uploaded')
   // Admins hear about it once, when nothing required is missing any more.
   if (before === 'documents' && (await load(get, upload.application)).stage === 'review')
    await get("INSERT INTO alerts(owner_id,kind,ref) SELECT id,'documents',$1 FROM accounts WHERE role='admin' ON CONFLICT DO NOTHING", [id])
   return {id}
  })
  res.json(done)
 })

 app.get('/api/tutor-documents/:id', async (req, res) => {
  valid(req.user, 401)
  valid(req.user.role === 'admin')
  valid(UUID.test(req.params.id), 404)
  const d = await one('SELECT id,application_id,kind,mime,label,size FROM tutor_documents WHERE id=$1', [req.params.id])
  valid(d, 404)
  // Recorded before the file leaves. A player asks for a video in many pieces, which count as one opening.
  await query(`INSERT INTO tutor_document_log(application_id,document_id,kind,account_id,event) SELECT $1,$2,$3,$4,'viewed'
   WHERE NOT EXISTS(SELECT FROM tutor_document_log WHERE document_id=$2 AND account_id=$4 AND event='viewed' AND created_at>now()-interval '1 minute')`,
  [d.application_id, d.id, d.kind, req.user.id])
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '')
  const from = range ? Number(range[1]) : 0, to = range ? Math.min(range[2] ? Number(range[2]) : d.size - 1, d.size - 1) : d.size - 1
  if (range && from > to) return res.status(416).set('Content-Range', 'bytes */' + d.size).end()
  const row = await one('SELECT substring(payload FROM $2::int FOR $3::int) AS bytes FROM tutor_documents WHERE id=$1', [d.id, from + 1, to - from + 1])
  valid(row, 404)
  if (range) res.status(206).set('Content-Range', `bytes ${from}-${to}/${d.size}`)
  res.set({'Accept-Ranges': 'bytes', 'Cache-Control': 'private, no-store', 'Cross-Origin-Resource-Policy': 'same-origin',
   'Content-Disposition': "inline; filename*=UTF-8''" + encodeURIComponent(d.label)})
  res.type(d.mime).send(row.bytes)
 })
}

import {readFileSync} from 'node:fs'
import {demoFilter} from './demo.mjs'

const places = Object.entries(JSON.parse(readFileSync(new URL('../src/config/homes.json', import.meta.url), 'utf8'))).map(([place, words]) => [place, new RegExp(words, 'i')])
const UUID = /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
const PAPERS = ['permit', 'freelance', 'police']
/** What "Top-Rated" takes, besides the three checks of a verified tutor. */
export const TOP = {ratings: 5, average: 4.5, families: 3, lessons: 10}
const valid = (ok, status = 403) => { if (!ok) throw Object.assign(Error(), {status}) }

/** Whether a tutor lives in this one place. A country that names two places ("Pakistan, before that Dubai") counts for neither. */
export function livesIn(country, place) {
 const found = places.filter(([, words]) => words.test(country || ''))
 return found.length === 1 && found[0][0] === place
}
/** The papers an admin can record for a tutor. The permit is for tutors in the UAE only, the freelance document for Saudi Arabia only. */
export const papersFor = (country) => PAPERS.filter((k) => k === 'permit' ? livesIn(country, 'uae') : k === 'freelance' ? livesIn(country, 'saudi') : true)

/** Everything the badges are made from, as one JSON column of a query on `tutors t`. For the server only: pass it to trustOf. */
export const TRUST = `(SELECT json_build_object('country',a.country,'gender',t.gender,'demo',t.is_demo,
  'checks',(SELECT coalesce(json_object_agg(kind,to_char(checked_at AT TIME ZONE 'Asia/Riyadh','YYYY-MM-DD')),'{}') FROM tutor_checks WHERE application_id=t.application_id AND kind IN ('identity','degree','audit','demo')),
  'papers',(SELECT coalesce(json_object_agg(kind,to_char(checked_at AT TIME ZONE 'Asia/Riyadh','YYYY-MM-DD')),'{}') FROM tutor_papers WHERE application_id=t.application_id AND expires_on>=(now() AT TIME ZONE 'Asia/Riyadh')::date),
  'top',(SELECT count(*)>=${TOP.ratings} AND avg(l.stars)>=${TOP.average} AND count(DISTINCT b.account_id)>=${TOP.families} FROM lesson_ratings l JOIN assessment_bookings b ON b.id=l.booking_id WHERE b.teacher_account=t.teacher_account)
   AND (SELECT count(*)>=${TOP.lessons} FROM assessment_bookings b JOIN assessment_reports r ON r.booking_id=b.id WHERE b.teacher_account=t.teacher_account AND b.cancelled_at IS NULL)
   -- In the last 90 days: no lesson the tutor missed, and none left without a report for two days.
   AND NOT EXISTS(SELECT FROM assessment_bookings b WHERE b.teacher_account=t.teacher_account AND b.cancelled_at IS NULL AND b.intro_time BETWEEN now()-interval '90 days' AND now()-interval '49 hours'
    AND (b.no_show='tutor' OR b.no_show IS NULL AND NOT EXISTS(SELECT FROM assessment_reports r WHERE r.booking_id=b.id)))
   AND NOT EXISTS(SELECT FROM assessment_bookings b WHERE b.teacher_account=t.teacher_account AND b.no_show='tutor' AND b.intro_time>now()-interval '90 days'))
  FROM (SELECT) one LEFT JOIN tutor_applications a ON a.id=t.application_id)`

/** What families may know: which checks passed, on which day, and the badges that follow. No ids, numbers or country. */
export function trustOf({country, gender, demo, checks, papers, top}) {
 if (demo) return {verified_on: null, checks: [], badges: []}
 const base = ['identity', 'degree', 'demo'].map((k) => checks[k])
 const verified = base.every(Boolean) ? base.sort().at(-1) : null
 const allowed = papersFor(country)
 const paper = (kind, badge) => allowed.includes(kind) && papers[kind] ? [{kind: badge, checked_on: papers[kind]}] : []
 return {
  verified_on: verified,
  checks: Object.entries(checks).map(([kind, checked_on]) => ({kind, checked_on})),
  badges: [
   ...verified ? [{kind: 'verified', checked_on: verified}] : [],
   ...verified && top ? [{kind: 'top'}] : [],
   ...paper('permit', 'permit'), ...paper('freelance', 'freelance'), ...paper('police', 'background'),
   ...gender === 'female' ? [{kind: 'female'}] : [],
  ],
 }
}

export function trust(app, db) {
 const rows = async (...args) => (await db.query(...args)).rows

 // Public. The same tutors as in the public list, and nothing about the documents themselves.
 app.get('/api/tutors/:slug/trust', async (req, res) => {
  const [row] = await rows(`SELECT ${TRUST} AS trust FROM tutors t WHERE t.slug=$1 AND t.is_active AND t.is_verified ${demoFilter('t')}
   AND (t.application_id IS NULL OR EXISTS(SELECT FROM tutor_applications a WHERE a.id=t.application_id AND a.status='accepted'))`, [req.params.slug])
  valid(row, 404)
  res.set('Cache-Control', 'no-store').json(trustOf(row.trust))
 })

 app.get('/api/tutor-papers/:id', async (req, res) => {
  valid(req.user, 401)
  valid(req.user.role === 'admin')
  valid(UUID.test(req.params.id), 404)
  const [a] = await rows('SELECT country FROM tutor_applications WHERE id=$1', [req.params.id])
  valid(a, 404)
  res.json({allowed: papersFor(a.country), rows: await rows("SELECT kind,to_char(expires_on,'YYYY-MM-DD') AS until FROM tutor_papers WHERE application_id=$1", [req.params.id])})
 })

 // An admin records a paper after seeing it, with its last day, or takes it back (until: null).
 app.post('/api/tutor-papers', async (req, res) => {
  valid(req.user, 401)
  valid(req.user.role === 'admin')
  const {application, kind, until} = req.body
  valid(typeof application === 'string' && UUID.test(application) && PAPERS.includes(kind), 400)
  if (until === null) valid((await rows('DELETE FROM tutor_papers WHERE application_id=$1 AND kind=$2 RETURNING kind', [application, kind])).length, 409)
  else {
   const day = typeof until === 'string' && /^20\d\d-\d\d-\d\d$/.test(until) ? new Date(until + 'T00:00:00Z') : NaN
   valid(+day > Date.now() - 86400000 && day.toISOString().startsWith(until), 400)
   const [a] = await rows("SELECT country FROM tutor_applications WHERE id=$1 AND status='accepted'", [application])
   valid(a && papersFor(a.country).includes(kind), 409)
   await rows(`INSERT INTO tutor_papers(application_id,kind,expires_on,checked_by) VALUES($1,$2,$3,$4)
    ON CONFLICT(application_id,kind) DO UPDATE SET expires_on=excluded.expires_on,checked_by=excluded.checked_by,checked_at=now()`, [application, kind, until, req.user.id])
  }
  await rows("INSERT INTO review_log(admin_id,entity,item,status) VALUES($1,'tutor_applications',$2,$3)", [req.user.id, application, `paper ${kind}: ${until || 'removed'}`])
  res.json({ok: true})
 })
}

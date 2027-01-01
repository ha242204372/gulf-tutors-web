import {NAME} from './name.mjs'
import {assertNoDemoInProduction,demoFilter} from './demo.mjs'
import {secure,web} from './web.mjs'
import {media} from './media.mjs'
import {onboarding,uploadParser} from './onboarding.mjs'
import {TRUST,trust,trustOf} from './trust.mjs'
import {business} from './business.mjs'
import {startReminders} from './reminders.mjs'
import {classrooms} from './classroom.mjs'
import {calendar} from './calendar.mjs'
import {market} from './market.mjs'
import {attach} from './stage2.mjs'
import express from 'express'
import pg from 'pg'
import { loadEnv } from '../scripts/load-env.mjs'

const localPort=process.env.VIZPROLMS_PORT || process.env.PORT || 4033
loadEnv()
// Browsers send the origin with no path, so "https://site/" in .env would refuse every sign-in.
if (process.env.PUBLIC_ORIGIN) {
  try { process.env.PUBLIC_ORIGIN = new URL(process.env.PUBLIC_ORIGIN.trim()).origin }
  catch { console.error('PUBLIC_ORIGIN is not a web address. Example: https://example.com') }
}
assertNoDemoInProduction()

const { Pool } = pg
const port = Number(localPort)
const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  console.error('DATABASE_URL is missing. Copy .env.example to .env.')
  process.exit(1)
}

const pool = new Pool({ connectionString: databaseUrl })
// Idle clients emit 'error' when PostgreSQL restarts or drops the connection.
// Without a listener Node treats that as fatal and the whole API exits.
pool.on('error', (err) => console.error('Database pool error (idle client):', err.message))
const app = express()
// Behind a reverse proxy req.ip is the proxy's address unless Express is told how many
// proxy hops to trust. Default 0 trusts no X-Forwarded-For header, so clients cannot
// spoof their IP to bypass per-IP rate limits.
app.set('trust proxy', Number(process.env.TRUST_PROXY || 0))

secure(app)

uploadParser(app)
app.use(express.json({ limit: '100kb' }))

app.get('/api/outcomes',async(req,res)=>{
 res.set('Cache-Control','no-store')
 const url=process.env.APPROVED_OUTCOMES_URL
 const rows=[]
 if(url)try{
  const response=await fetch(url,{signal:AbortSignal.timeout(3500),redirect:'error'})
  if(response.ok){
   const data=await response.json()
   if(Array.isArray(data))for(const item of data){
    if(item?.verified!==true||item.publicationConsent!==true)continue
    const {subject,headline,detail}=item
    if([subject,headline,detail].every(s=>typeof s==='string'&&s.trim()&&s.length<=100))rows.push({subject,headline,detail})
    if(rows.length===8)break
   }
  }
 }catch{}
 res.json(rows)
})
attach(app,pool)
media(app,pool)
onboarding(app,pool)
trust(app,pool)
business(app,pool)
site(app,pool)
startReminders(pool)
market(app,pool)
calendar(app,pool)
import {site} from './site.mjs'
import {academy} from './academy.mjs'
academy(app,pool)
import {groups} from './groups.mjs'
groups(app,pool)
import {lms} from './lms.mjs'
lms(app,pool)
import {advanced} from './advanced.mjs'
advanced(app,pool)
import {reportSummary} from './report-summary.mjs'
reportSummary(app,pool)
classrooms(app,pool)
import {users} from './users.mjs'
users(app,pool)
import {calls} from './calls.mjs'
calls(app,pool)
import {finance} from './finance.mjs'
finance(app,pool)

function isNonEmpty(value) {
  return typeof value === 'string' && value.trim().length > 0
}

function isEmail(value) {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

function isPhone(value) {
  if (typeof value !== 'string') return false
  const digits = value.replace(/\D/g, '')
  return digits.length >= 8 && digits.length <= 15
}

/** Logs the real error on the server. The visitor gets a plain sentence, never the text from PostgreSQL. */
function fail(req, res, error, message) {
  // 22P02: a value is not in the format of its column, such as a tutor id that is not a UUID.
  const status = error?.code === '22P02' ? 400 : 500
  if (status === 500) console.error(`${req.method} ${req.path}:`, error instanceof Error ? error.stack : error)
  res.status(status).json({ error: message })
}

app.get('/api/health', async (_req, res) => {
  try {
    const result = await pool.query('SELECT NOW() AS now')
    res.json({ ok: true, database: 'up', now: result.rows[0].now })
  } catch (error) {
    // Log the detail server-side; never return driver error text to the public.
    console.error('Health check: database unavailable:', error instanceof Error ? error.message : error)
    res.status(503).json({ ok: false, database: 'down' })
  }
})

app.get('/api/tutors', async (req, res) => {
  try {
    const curriculum = typeof req.query.curriculum === 'string' ? req.query.curriculum : ''
    const subject = typeof req.query.subject === 'string' ? req.query.subject : ''
    const femaleOnly = req.query.femaleOnly === 'true' || req.query.femaleOnly === '1'

    const result = await pool.query(
      `
      SELECT
        t.id,
        t.slug,
        t.full_name,
        t.full_name_ar,
        t.origin_country,
        t.origin_country_ar,
        t.gender,
        t.languages,
        (SELECT id FROM class_files WHERE application_id=t.application_id AND published) AS video_id,t.intro_file,
        ARRAY(SELECT l.comment_text FROM lesson_ratings l JOIN assessment_bookings b ON b.id=l.booking_id WHERE b.teacher_account=t.teacher_account AND l.moderation='published' ORDER BY l.created_at DESC LIMIT 5) AS comments,
        (SELECT json_build_object('average',round(avg(l.stars),1),'count',count(*))
         FROM lesson_ratings l JOIN assessment_bookings b ON b.id=l.booking_id
         WHERE b.teacher_account=t.teacher_account) AS rating,
        t.bio_en,
        t.bio_ar,
        t.exam_highlight_en,
        t.exam_highlight_ar,
        t.years_experience,
        t.monthly_price_aed,
        t.monthly_price_sar,
        t.grades,
        t.initials,
        t.accent,
        t.is_verified,
        ARRAY(SELECT kind FROM tutor_checks WHERE application_id=t.application_id AND kind IN ('identity','degree','audit','demo')) AS checks,
        ${TRUST} AS trust,
        -- When the tutor has open times in the next 30 days, in Riyadh time. The weekend is Friday and Saturday.
        ARRAY(SELECT DISTINCT w.kind FROM teaching_slots s
          CROSS JOIN LATERAL (SELECT s.starts_at AT TIME ZONE 'Asia/Riyadh' AS at) l
          CROSS JOIN LATERAL (VALUES
            (CASE WHEN s.starts_at<now()+interval '7 days' THEN 'week' END),
            (CASE WHEN extract(dow FROM l.at) IN (5,6) THEN 'weekend' WHEN extract(hour FROM l.at)>=16 THEN 'evening' ELSE 'daytime' END)) w(kind)
          WHERE s.teacher=t.teacher_account AND s.starts_at BETWEEN now() AND now()+interval '30 days' AND w.kind IS NOT NULL
            AND NOT EXISTS(SELECT FROM assessment_bookings b WHERE b.teacher_account=s.teacher AND b.intro_time=s.starts_at AND b.status<>'closed')) AS open_times,
        t.is_demo,
        COALESCE(
          json_agg(
            json_build_object('curriculum', c.slug, 'subjects', tc.subjects)
            ORDER BY c.slug
          ) FILTER (WHERE c.id IS NOT NULL),
          '[]'::json
        ) AS curricula
      FROM tutors t
      LEFT JOIN tutor_curricula tc ON tc.tutor_id = t.id
      LEFT JOIN curricula c ON c.id = tc.curriculum_id
      WHERE t.is_active = TRUE AND t.is_verified = TRUE ${demoFilter('t')} AND (t.application_id IS NULL OR EXISTS (SELECT 1 FROM tutor_applications a WHERE a.id=t.application_id AND a.status='accepted'))
        AND ($1 = '' OR t.gender = 'female')
        AND (
          $2 = ''
          OR EXISTS (
            SELECT 1
            FROM tutor_curricula tc2
            JOIN curricula c2 ON c2.id = tc2.curriculum_id
            WHERE tc2.tutor_id = t.id AND c2.slug = $2
          )
        )
        AND (
          $3 = ''
          OR EXISTS (
            SELECT 1
            FROM tutor_curricula tc3
            WHERE tc3.tutor_id = t.id AND $3 = ANY (tc3.subjects)
          )
        )
      GROUP BY t.id
      ORDER BY t.full_name
      `,
      [femaleOnly ? '1' : '', curriculum, subject],
    )

    // The raw facts stay here. Families get the names of the badges.
    res.json({ tutors: result.rows.map(({ trust, ...tutor }) => ({ ...tutor, badges: trustOf(trust).badges.map((b) => b.kind) })) })
  } catch (error) {
    fail(req, res, error, 'Tutors could not be loaded.')
  }
})

app.get('/api/packages', async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT
        id, slug, name_en, name_ar, sessions_per_month, price_aed, price_sar,
        billing_cycle, badge_en, badge_ar, features_en, features_ar, is_featured, sort_order
      FROM packages
      ORDER BY sort_order, slug
      `,
    )
    res.json({ packages: result.rows })
  } catch (error) {
    fail(req, res, error, 'Packages could not be loaded.')
  }
})

app.post('/api/bookings', async (req, res) => {
  const body = req.body ?? {}
  const parentName = typeof body.parent_name === 'string' ? body.parent_name.trim() : ''
  const parentWhatsapp = typeof body.parent_whatsapp === 'string' ? body.parent_whatsapp.trim() : ''
  const parentEmail = typeof body.parent_email === 'string' ? body.parent_email.trim() : ''
  const studentGrade = typeof body.student_grade === 'string' ? body.student_grade.trim() : ''
  const curriculumSlug = typeof body.curriculum_slug === 'string' ? body.curriculum_slug.trim() : ''
  const preferredGender = typeof body.preferred_gender === 'string' ? body.preferred_gender.trim() : 'any'
  const notes = typeof body.notes === 'string' ? body.notes.trim() : ''
  const tutorSlug = typeof body.tutor_slug === 'string' ? body.tutor_slug.trim() : ''
  const tutorId = typeof body.tutor_id === 'string' ? body.tutor_id.trim() : ''
  const otherCurriculum = typeof body.other_curriculum === 'string' ? body.other_curriculum.trim().slice(0, 120) : ''

  if (curriculumSlug === 'other' && !otherCurriculum) {
    res.status(400).json({ error: 'Type the course you want when you choose Other.' })
    return
  }
  if (!parentName || !studentGrade || !curriculumSlug) {
    res.status(400).json({ error: 'parent_name, student_grade, and curriculum_slug are required.' })
    return
  }
  if (!['any', 'female', 'male'].includes(preferredGender)) {
    res.status(400).json({ error: 'preferred_gender must be any, female, or male.' })
    return
  }
  const phoneOk = parentWhatsapp ? isPhone(parentWhatsapp) : false
  const emailOk = parentEmail ? isEmail(parentEmail) : false
  if (!phoneOk && !emailOk) {
    res.status(400).json({ error: 'Provide a valid parent_whatsapp or parent_email.' })
    return
  }

  try {
    let resolvedTutorId = null
    if (tutorId) {
      const found = await pool.query('SELECT id FROM tutors WHERE id = $1', [tutorId])
      resolvedTutorId = found.rows[0]?.id ?? null
    } else if (tutorSlug) {
      const found = await pool.query('SELECT id FROM tutors WHERE slug = $1', [tutorSlug])
      resolvedTutorId = found.rows[0]?.id ?? null
    }

    const inserted = await pool.query(
      `
      INSERT INTO assessment_bookings (
        tutor_id, parent_name, parent_whatsapp, parent_email, student_grade,
        curriculum_slug, preferred_gender, notes, account_id, status, other_curriculum
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending', $10)
      RETURNING id, status, created_at
      `,
      [
        resolvedTutorId,
        parentName,
        parentWhatsapp || null,
        parentEmail || null,
        studentGrade,
        curriculumSlug,
        preferredGender,
        notes || null, req.user?.role==='parent'?req.user.id:null,
        curriculumSlug === 'other' ? otherCurriculum : null,
      ],
    )

    res.status(201).json({ booking: inserted.rows[0] })
  } catch (error) {
    fail(req, res, error, 'The booking could not be saved.')
  }
})

app.post('/api/tutor-applications', async (req, res) => {
  const body = req.body ?? {}
  const fullName = typeof body.full_name === 'string' ? body.full_name.trim() : ''
  const email = typeof body.email === 'string' ? body.email.trim() : ''
  const whatsapp = typeof body.whatsapp === 'string' ? body.whatsapp.trim() : ''
  const country = typeof body.country === 'string' ? body.country.trim() : ''
  const gender = typeof body.gender === 'string' ? body.gender.trim() : ''
  const qualifications = typeof body.qualifications === 'string' ? body.qualifications.trim() : ''
  const permitNumber = typeof body.permit_number === 'string' ? body.permit_number.trim().slice(0, 60) : ''
  const demoAvailability = typeof body.demo_availability === 'string' ? body.demo_availability.trim() : ''
  const yearsExperience = Number(body.years_experience)
  const curricula = Array.isArray(body.curricula) ? body.curricula.filter(isNonEmpty) : []
  const subjects = Array.isArray(body.subjects) ? body.subjects.filter(isNonEmpty) : []
  // "Other" needs its own text (max 120 characters), so admins can see what the tutor teaches.
  const otherCurriculum = typeof body.other_curriculum === 'string' ? body.other_curriculum.trim().slice(0, 120) : ''
  const otherSubject = typeof body.other_subject === 'string' ? body.other_subject.trim().slice(0, 120) : ''

  if (
    !fullName ||
    !isEmail(email) ||
    !isPhone(whatsapp) ||
    !country ||
    !['female', 'male'].includes(gender) ||
    !qualifications ||
    !demoAvailability ||
    !Number.isFinite(yearsExperience) ||
    yearsExperience < 0 ||
    curricula.length === 0 ||
    subjects.length === 0 ||
    (curricula.includes('other') && !otherCurriculum) ||
    (subjects.includes('other') && !otherSubject)
  ) {
    res.status(400).json({ error: 'Please complete every required tutor application field.' })
    return
  }

  try {
    const inserted = await pool.query(
      `
      INSERT INTO tutor_applications (
        full_name, email, whatsapp, country, gender, curricula, subjects,
        qualifications, years_experience, demo_availability, account_id, status, other_curriculum, other_subject, permit_number
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'pending', $12, $13, $14)
      RETURNING id, status, created_at
      `,
      [
        fullName,
        email,
        whatsapp,
        country,
        gender,
        curricula,
        subjects,
        qualifications,
        Math.floor(yearsExperience),
        demoAvailability, req.user?.role==='tutor'?req.user.id:null,
        otherCurriculum || null,
        otherSubject || null,
        permitNumber || null,
      ],
    )
    // Not linked: the person has no tutor account yet, so an admin connects one before the profile can be published.
    res.status(201).json({ application: { ...inserted.rows[0], linked: req.user?.role === 'tutor' } })
  } catch (error) {
    fail(req, res, error, 'The application could not be saved.')
  }
})

// npm start passes --web: this process then also serves the built site, on its own port.
if (process.argv.includes('--web')) web(app, pool)

app.use((err,req,res,next)=>{
  if(res.headersSent)return next(err)
  const status=Number(err.status)||(err.code==='22P02'?400:500)
  if(status===500)console.error(`${req.method} ${req.path}:`,err.stack||err)
  // A test account opened by an admin, and an admin, see why Moyasar refused. Everyone else sees only that it did.
  const payment=err.payment?{code:'payment',...(req.user?.role==='admin'||req.user?.impersonator_id?{detail:err.reason}:{})}:{}
  const sign=!err.payment&&['address','taken','tries','disabled','waiting','assessed','documents'].includes(err.reason)?{code:err.reason}:{}
  res.status(status).json({...payment,...sign,error:status===401?'Invalid credentials':status===409?'Conflict':status===403?'Forbidden':status===428?'Bank details needed':'Request failed'})
})
const host = process.env.BIND_HOST||'127.0.0.1'
app.listen(port, host, () => {
  console.log(`${NAME.en} API listening on http://localhost:${port}`)
})
if (process.argv.includes('--web')) {
  const webPort = Number(process.env.WEB_PORT || 5173)
  app.listen(webPort, host, () => console.log(`${NAME.en} site listening on http://localhost:${webPort}`))
}

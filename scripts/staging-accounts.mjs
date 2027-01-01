// Test logins for a full signed-in check: a parent with a student, two published tutors with open times, and an admin.
// Runs only when APP_ENV=staging, and never against the live site or with a live payment key. Safe to run again.
import {randomBytes, scrypt} from 'node:crypto'
import {promisify} from 'node:util'
import pg from 'pg'
import {requireDatabaseUrl} from './load-env.mjs'

const LIVE_HOSTS = ['elearning.vizprosolutions.com', 'vizprosolutions.com', 'www.vizprosolutions.com']
const url = requireDatabaseUrl()
const refuse = (why) => { console.error('Staging accounts were not created: ' + why); process.exit(1) }
if (process.env.APP_ENV !== 'staging') refuse('APP_ENV is not "staging".')
const origin = process.env.PUBLIC_ORIGIN
if (origin && (!URL.canParse(origin) || LIVE_HOSTS.includes(new URL(origin).hostname))) refuse('PUBLIC_ORIGIN is the live site.')
if (/^sk_live_/.test(process.env.MOYASAR_SECRET_KEY || '')) refuse('MOYASAR_SECRET_KEY is a live key.')
const given = process.env.STAGING_PASSWORD
if (given && given.length < 12) refuse('STAGING_PASSWORD needs at least 12 characters.')

const derive = promisify(scrypt)
// Same format as server/stage2.mjs: "salt:hex(scrypt(password, salt, 64))".
async function hash(password) {
 const salt = randomBytes(32).toString('hex')
 return salt + ':' + (await derive(password, salt, 64)).toString('hex')
}

const db = new pg.Client({connectionString: url})
await db.connect()
const one = async (sql, args) => (await db.query(sql, args)).rows[0]
try {
 // A database with families who really signed up is not a staging database, whatever APP_ENV says.
 // Once this script has set a database up, people testing sign-up may add accounts of their own.
 const {n} = await one(`SELECT count(*)::int n FROM accounts WHERE NOT test_account AND email NOT LIKE '%.invalid'
  AND NOT EXISTS(SELECT 1 FROM accounts WHERE email='admin@staging.invalid' AND test_account)`)
 if (n) throw Error('this database has ' + n + ' real account(s).')
 await db.query('BEGIN')
 const password = given || randomBytes(12).toString('base64url')
 const account = async (name, role, label) => (await one(`INSERT INTO accounts(email,password_hash,role,display_name,test_account,whatsapp) VALUES($1,$2,$3,$4,true,'+966500000000')
  ON CONFLICT(email) DO UPDATE SET password_hash=excluded.password_hash,role=excluded.role,must_change_password=false,disabled_at=NULL RETURNING id`, [name + '@staging.invalid', await hash(password), role, label])).id
 const admin = await account('admin', 'admin', 'Staging Admin')
 const parent = await account('parent', 'parent', 'Staging Parent')
 await db.query("INSERT INTO learners(owner_id,nickname,curriculum,grade,subjects,study_times) VALUES($1,'Amal','igcse','g9-10',ARRAY['maths','physics'],ARRAY['evening']) ON CONFLICT DO NOTHING", [parent])
 for (const [name, label, gender, sar] of [['tutor', 'Staging Tutor One', 'female', 820], ['tutor2', 'Staging Tutor Two', 'male', 760]]) {
  const tutor = await account(name, 'tutor', label)
  const application = (await one('SELECT id FROM tutor_applications WHERE account_id=$1', [tutor]))?.id ?? (await one(`INSERT INTO tutor_applications(full_name,email,whatsapp,country,gender,curricula,subjects,qualifications,years_experience,demo_availability,status,account_id)
   VALUES($1,$2,'+966500000000','Saudi Arabia',$3,ARRAY['igcse','qudurat'],ARRAY['maths','physics','qudurat-quant'],'Staging test account',5,'Weekday evenings','accepted',$4) RETURNING id`, [label, name + '@staging.invalid', gender, tutor])).id
  const {id} = await one(`INSERT INTO tutors(slug,application_id,teacher_account,full_name,origin_country,gender,languages,bio_en,years_experience,monthly_price_sar,monthly_price_aed,grades,is_verified)
   VALUES($1,$2,$3,$4,'Saudi Arabia',$5,ARRAY['English','Arabic'],'Test account for checking the site.',5,$6,$6,ARRAY['g9-10','g11-12'],true)
   ON CONFLICT(teacher_account) DO UPDATE SET is_active=true,is_verified=true RETURNING id`, ['staging-' + name, application, tutor, label, gender, sar])
  await db.query(`INSERT INTO tutor_curricula(tutor_id,curriculum_id,subjects) SELECT $1,id,CASE slug WHEN 'igcse' THEN ARRAY['maths','physics'] ELSE ARRAY['qudurat-quant','maths'] END FROM curricula WHERE slug IN ('igcse','qudurat') ON CONFLICT DO NOTHING`, [id])
  await db.query("INSERT INTO tutor_checks(application_id,kind,checked_by) SELECT $1,k,$2 FROM unnest(ARRAY['identity','degree','audit','demo']) k ON CONFLICT DO NOTHING", [application, admin])
  await db.query(`INSERT INTO teaching_slots(teacher,starts_at) SELECT $1,(d+h*interval '1 hour') AT TIME ZONE 'Asia/Riyadh'
   FROM generate_series(date_trunc('day',now() AT TIME ZONE 'Asia/Riyadh')+interval '1 day',date_trunc('day',now() AT TIME ZONE 'Asia/Riyadh')+interval '45 days',interval '1 day') d CROSS JOIN generate_series(16,20) h ON CONFLICT DO NOTHING`, [tutor])
 }
 await db.query('COMMIT')
 console.log(`Staging accounts are ready. Password for all four: ${given ? 'the value of STAGING_PASSWORD' : password}
  Parent  parent@staging.invalid
  Tutor   tutor@staging.invalid, tutor2@staging.invalid
  Admin   admin@staging.invalid`)
} catch (e) {
 await db.query('ROLLBACK').catch(() => {})
 console.error('Staging accounts were not created: ' + e.message)
 process.exitCode = 1
} finally {
 await db.end()
}

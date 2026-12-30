// Loads 10 showcase records for each main screen, so the owner can see how each part of the site works.
// Only runs when DEMO_SHOWCASE=1 is set. All accounts use example.invalid emails and the DEMO_PASSWORD hash.
// Running it again changes nothing: it stops when the first showcase account already exists.
import {randomBytes, scrypt} from 'node:crypto'
import {promisify} from 'node:util'
import pg from 'pg'
import {requireDatabaseUrl} from './load-env.mjs'
import {showDemo} from '../server/demo.mjs'

const {Client} = pg
const derive = promisify(scrypt)

async function passwordHash(password) {
 const salt = randomBytes(32).toString('hex')
 return salt + ':' + (await derive(password, salt, 64)).toString('hex')
}

// Open availability for the showcase tutors: each hour from 16:00 to 21:00 Riyadh time, for the next 14 days.
// Without these rows nothing can be booked or rescheduled. Safe to run again.
async function addAvailability(client) {
 const r = await client.query(`INSERT INTO teaching_slots(teacher,starts_at)
  SELECT t.teacher_account, date_trunc('day', now()) + (d || ' days')::interval + (h || ' hours')::interval
  FROM tutors t, generate_series(1,14) d, generate_series(13,18) h
  WHERE t.slug LIKE 'showcase-%' AND t.teacher_account IS NOT NULL
  ON CONFLICT DO NOTHING`)
 return r.rowCount
}

async function main() {
 if (process.env.DEMO_SHOWCASE !== '1') {
  console.log('Set DEMO_SHOWCASE=1 to load the showcase data.')
  process.exit(0)
 }
 if (!showDemo()) throw new Error('This is a production server. Showcase data is for staging: set SHOW_DEMO=1 there.')
 const password = process.env.DEMO_PASSWORD || ''
 if (password.length < 12) throw new Error('DEMO_PASSWORD must be at least 12 characters')

 const client = new Client({connectionString: requireDatabaseUrl()})
 await client.connect()
 try {
  const {rows: [existing]} = await client.query("SELECT 1 AS found FROM accounts WHERE email='showcase-parent1@example.invalid'")
  if (existing) {
   // Earlier loads left paid_at empty, so the Insights month totals showed zero. Fill it in; nothing else changes.
   const fixed = await client.query("UPDATE package_orders SET paid_at=coalesce(paid_at,created_at),lesson_count=coalesce(lesson_count,8) WHERE invoice_id LIKE 'showcase-%' AND (paid_at IS NULL OR lesson_count IS NULL)")
   const slots = await addAvailability(client)
   console.log(`Showcase data is already loaded; ${fixed.rowCount} orders completed; ${slots} availability slots added.`)
   return
  }
  const hash = await passwordHash(password)
  await client.query('BEGIN')
  try {
   // Accounts: 10 parents and 10 tutors.
   await client.query("INSERT INTO accounts(email,password_hash,role) SELECT 'showcase-parent'||n||'@example.invalid',$1,'parent' FROM generate_series(1,10) n", [hash])
   await client.query("INSERT INTO accounts(email,password_hash,role) SELECT 'showcase-tutor'||n||'@example.invalid',$1,'tutor' FROM generate_series(1,10) n", [hash])

   // One learner per parent.
   await client.query(`INSERT INTO learners(owner_id,nickname)
    SELECT a.id,'Showcase student '||substring(a.email from 'showcase-parent([0-9]+)@')
    FROM accounts a WHERE a.email LIKE 'showcase-parent%@example.invalid'`)

   // Tutor applications (accepted) and tutor profiles. Odd tutors teach IB, even tutors teach IGCSE.
   await client.query(`INSERT INTO tutor_applications(full_name,email,whatsapp,country,gender,curricula,subjects,qualifications,years_experience,demo_availability,status,account_id)
    SELECT 'Showcase Tutor '||n,'showcase-tutor'||n||'@example.invalid','+9665000'||lpad(n::text,4,'0'),'Saudi Arabia',
     CASE WHEN n%2=0 THEN 'female' ELSE 'male' END,
     CASE WHEN n%2=0 THEN ARRAY['igcse'] ELSE ARRAY['ib'] END,
     ARRAY['maths','physics','english'],'Showcase qualifications (sample only)',2+n,'Weekday evenings','accepted',a.id
    FROM generate_series(1,10) n JOIN accounts a ON a.email='showcase-tutor'||n||'@example.invalid'`)
   await client.query(`WITH s AS (
     SELECT t.id application_id, t.account_id, t.full_name, t.gender, t.years_experience, substring(t.email from 'showcase-tutor([0-9]+)@')::int n
     FROM tutor_applications t WHERE t.email LIKE 'showcase-tutor%@example.invalid')
    INSERT INTO tutors(slug,full_name,origin_country,gender,languages,bio_en,years_experience,monthly_price_aed,monthly_price_sar,grades,is_verified,is_active,application_id,teacher_account,initials)
    SELECT 'showcase-tutor-'||n, full_name, 'Saudi Arabia', gender, ARRAY['English','Arabic'], 'Showcase profile (sample only).',
     years_experience, 300+10*n, 320+10*n, ARRAY['g9-10','g11-12'], true, true, application_id, account_id, 'T'||n
    FROM s`)
   // Link each showcase tutor to the curriculum on their application. Booking checks this link,
   // so without it every showcase tutor returns "Time unavailable".
   await client.query(`INSERT INTO tutor_curricula(tutor_id,curriculum_id,subjects)
    SELECT t.id, c.id, ARRAY['maths','physics','english']
    FROM tutors t JOIN tutor_applications a ON a.id=t.application_id JOIN curricula c ON c.slug=a.curricula[1]
    WHERE t.slug LIKE 'showcase-tutor-%'
    ON CONFLICT (tutor_id, curriculum_id) DO NOTHING`)

   // Learning requests: one per parent, open, first lesson in the coming days.
   await client.query(`INSERT INTO learning_requests(owner_id,learner_id,curriculum,subject,grade,female_only,sessions,budget,currency,first_slot,goal,state,city,board)
    SELECT p.id,l.id,CASE WHEN n%2=0 THEN 'igcse' ELSE 'ib' END,'maths','g9-10',false,8,600+10*n,'SAR',
     date_trunc('hour',now())+(n||' days')::interval+interval '18 hours','exam','open','Riyadh',CASE WHEN n%2=0 THEN 'Cambridge' ELSE 'IB' END
    FROM generate_series(1,10) n
    JOIN accounts p ON p.email='showcase-parent'||n||'@example.invalid'
    JOIN learners l ON l.owner_id=p.id`)

   // Offers: tutor n sends an offer on parent n's request. The first five are shortlisted.
   await client.query(`INSERT INTO teaching_offers(request_id,application_id,tutor_id,plan,amount,shortlisted)
    SELECT r.id,a.id,a.account_id,'Showcase plan '||n||': weekly exam practice with written feedback',400+20*n,n<=5
    FROM generate_series(1,10) n
    JOIN accounts p ON p.email='showcase-parent'||n||'@example.invalid'
    JOIN learning_requests r ON r.owner_id=p.id
    JOIN tutor_applications a ON a.email='showcase-tutor'||n||'@example.invalid'`)

   // Bookings: one per offer (scheduled intro), with the report, rating, homework and tutor earning for each.
   await client.query(`INSERT INTO assessment_bookings(tutor_id,parent_name,parent_email,student_grade,curriculum_slug,preferred_gender,notes,status,account_id,learner_id,teacher_account,offer_id,intro_time)
    SELECT t.id,'Showcase Parent '||substring(p.email from 'showcase-parent([0-9]+)@'),p.email,'g9-10',r.curriculum,'any','Showcase booking (sample only)','scheduled',
     p.id,r.learner_id,o.tutor_id,o.id,r.first_slot
    FROM teaching_offers o
    JOIN learning_requests r ON r.id=o.request_id
    JOIN accounts p ON p.id=r.owner_id
    JOIN tutors t ON t.teacher_account=o.tutor_id`)
   await client.query(`INSERT INTO assessment_reports(booking_id,strengths,next_steps)
    SELECT b.id,'Showcase strengths: solid problem solving and steady effort.','Showcase next steps: two timed past papers each week.'
    FROM assessment_bookings b WHERE b.parent_email LIKE 'showcase-parent%@example.invalid'`)
   await client.query(`INSERT INTO lesson_ratings(booking_id,stars)
    SELECT b.id,4+(substring(b.parent_email from 'showcase-parent([0-9]+)@')::int % 2)
    FROM assessment_bookings b WHERE b.parent_email LIKE 'showcase-parent%@example.invalid'`)
   await client.query(`INSERT INTO homework(booking_id,task,due_date)
    SELECT b.id,'Showcase task: solve 10 algebra questions and show your working',current_date+7
    FROM assessment_bookings b WHERE b.parent_email LIKE 'showcase-parent%@example.invalid'`)
   await client.query(`INSERT INTO tutor_earnings(booking_id,amount_minor,available_at,state)
    SELECT b.id,40000,now()+interval '7 days','review'
    FROM assessment_bookings b WHERE b.parent_email LIKE 'showcase-parent%@example.invalid'`)

   // Orders (test environment, so they do not count as real payments), support cases and alerts.
   // A purge can empty fee_history; the order trigger then has no rate. Restore the schema default (40%) the same way migration 019 does.
   await client.query('INSERT INTO fee_history(rate) SELECT 40 WHERE NOT EXISTS (SELECT 1 FROM fee_history)')
   await client.query(`INSERT INTO package_orders(account_id,package_id,amount_minor,currency,status,invoice_id,environment,paid_at,lesson_count)
    SELECT p.id,(SELECT id FROM packages ORDER BY sort_order,slug LIMIT 1),81900,'SAR','paid','showcase-inv-'||n,'test',now()-(n||' days')::interval,8
    FROM generate_series(1,10) n JOIN accounts p ON p.email='showcase-parent'||n||'@example.invalid'`)
   await client.query(`INSERT INTO support_cases(owner_id,body,reply,state,decided_at)
    SELECT p.id,'Showcase question '||n||': how do I change my weekly plan?',
     CASE WHEN n%2=0 THEN 'Showcase reply: you can change it from your request.' END,
     CASE WHEN n%2=0 THEN 'resolved' ELSE 'open' END,
     CASE WHEN n%2=0 THEN now() END
    FROM generate_series(1,10) n JOIN accounts p ON p.email='showcase-parent'||n||'@example.invalid'`)
   await client.query(`INSERT INTO alerts(owner_id,kind,ref)
    SELECT p.id,'support','showcase-'||n FROM generate_series(1,10) n JOIN accounts p ON p.email='showcase-parent'||n||'@example.invalid'`)

   await addAvailability(client)
   await client.query('COMMIT')
  } catch (error) {
   await client.query('ROLLBACK')
   throw error
  }

  const {rows: [counts]} = await client.query(`SELECT
    (SELECT count(*) FROM accounts WHERE email LIKE 'showcase-%@example.invalid') AS accounts,
    (SELECT count(*) FROM learning_requests r JOIN accounts a ON a.id=r.owner_id WHERE a.email LIKE 'showcase-%') AS requests,
    (SELECT count(*) FROM teaching_offers o JOIN tutor_applications t ON t.id=o.application_id WHERE t.email LIKE 'showcase-%') AS offers,
    (SELECT count(*) FROM assessment_bookings WHERE parent_email LIKE 'showcase-%') AS bookings,
    (SELECT count(*) FROM tutors WHERE slug LIKE 'showcase-%') AS tutors,
    (SELECT count(*) FROM package_orders WHERE invoice_id LIKE 'showcase-%') AS orders,
    (SELECT count(*) FROM support_cases s JOIN accounts a ON a.id=s.owner_id WHERE a.email LIKE 'showcase-%') AS support_cases,
    (SELECT count(*) FROM alerts WHERE ref LIKE 'showcase-%') AS alerts`)
  console.log('Showcase data loaded:', counts)
 } finally {
  await client.end()
 }
}

main().catch((error) => {
 console.error(error instanceof Error ? error.message : error)
 process.exit(1)
})

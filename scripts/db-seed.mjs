import { readFile } from 'node:fs/promises'
import { randomBytes, scrypt } from 'node:crypto'
import { promisify } from 'node:util'
import { resolve } from 'node:path'
import pg from 'pg'
import { requireDatabaseUrl } from './load-env.mjs'
import { showDemo } from '../server/demo.mjs'

const { Client } = pg

const derive = promisify(scrypt)
// Same format as server/stage2.mjs: "salt:hex(scrypt(password, salt, 64))".
async function passwordHash(password) {
  const salt = randomBytes(32).toString('hex')
  return salt + ':' + (await derive(password, salt, 64)).toString('hex')
}

// Demo logins for the three roles. Passwords come from the environment, never from the repo.
// Without DEMO_PASSWORD the accounts keep their placeholder hashes and cannot sign in.
async function seedDemoAccounts(client) {
  const demoPassword = process.env.DEMO_PASSWORD
  if (demoPassword) {
    if (demoPassword.length < 12) throw new Error('DEMO_PASSWORD must be at least 12 characters')
    const parentHash = await passwordHash(demoPassword)
    await client.query(
      "UPDATE accounts SET password_hash=$1 WHERE email='demo.parent@example.invalid' AND password_hash='demo-account-disabled'",
      [parentHash],
    )
    await client.query(
      `INSERT INTO accounts (email, password_hash, role) VALUES ('demo.tutor@example.invalid', $1, 'tutor')
       ON CONFLICT (email) DO NOTHING`,
      [await passwordHash(demoPassword)],
    )
    const [tutor] = (await client.query("SELECT id FROM accounts WHERE email='demo.tutor@example.invalid'")).rows
    const [application] = (await client.query(
      "SELECT id FROM tutor_applications WHERE account_id=$1", [tutor.id])).rows
    if (!application) {
      await client.query(
        `INSERT INTO tutor_applications (full_name, email, whatsapp, country, gender, curricula, subjects,
           qualifications, years_experience, demo_availability, status, account_id)
         VALUES ('Demo Tutor', 'demo.tutor@example.invalid', '+966500000000', 'Saudi Arabia', 'female',
           ARRAY['igcse'], ARRAY['maths','physics','english'], 'Demo qualifications (sample only)', 6,
           'Weekday evenings', 'accepted', $1)`,
        [tutor.id],
      )
    }
    await client.query(
      `INSERT INTO learners (owner_id, nickname)
       SELECT a.id, 'Demo student' FROM accounts a WHERE a.email='demo.parent@example.invalid'
       ON CONFLICT DO NOTHING`,
    )
  }
}

async function seedAdmin(client) {
  const adminEmail = process.env.DEMO_ADMIN_EMAIL
  const adminPassword = process.env.DEMO_ADMIN_PASSWORD
  if (adminEmail && adminPassword) {
    if (adminPassword.length < 12) throw new Error('DEMO_ADMIN_PASSWORD must be at least 12 characters')
    await client.query(
      `INSERT INTO accounts (email, password_hash, role) VALUES ($1, $2, 'admin')
       ON CONFLICT (email) DO UPDATE SET role='admin'`,
      [adminEmail, await passwordHash(adminPassword)],
    )
  }
}

// The sample tutors in seed.sql are directory cards only. Give each one a tutor account, an accepted application
// and open times, or nobody can book them. The accounts have no usable password; an admin can enter them with "Sign in as".
async function makeSampleTutorsBookable(client) {
  const slugs = ['ayesha-rahman', 'omar-elsayed', 'fatima-hassan', 'james-whitaker', 'mariam-nasser',
    'hassan-raza', 'layla-haddad', 'yusuf-karim', 'sarah-mitchell', 'noura-farouk']
  const { rows: unlinked } = await client.query(
    'SELECT id, slug FROM tutors WHERE slug = ANY($1) AND teacher_account IS NULL AND application_id IS NULL', [slugs])
  for (const { id, slug } of unlinked) {
    const email = slug + '@example.invalid'
    await client.query(
      `INSERT INTO accounts (email, password_hash, role, test_account) VALUES ($1, 'demo-account-disabled', 'tutor', true)
       ON CONFLICT (email) DO NOTHING`, [email])
    const { rows: [account] } = await client.query("SELECT id FROM accounts WHERE email = $1 AND role = 'tutor'", [email])
    if (!account) continue
    const { rows: [application] } = await client.query(
      `INSERT INTO tutor_applications (full_name, email, whatsapp, country, gender, curricula, subjects,
         qualifications, years_experience, demo_availability, status, account_id)
       SELECT t.full_name, $2, '+966500000000', t.origin_country, t.gender,
         ARRAY(SELECT c.slug FROM tutor_curricula tc JOIN curricula c ON c.id = tc.curriculum_id WHERE tc.tutor_id = t.id ORDER BY c.slug),
         ARRAY(SELECT DISTINCT unnest(tc.subjects) FROM tutor_curricula tc WHERE tc.tutor_id = t.id),
         'Sample profile', t.years_experience, 'Sunday to Thursday, 16:00 to 21:00', 'accepted', $3
       FROM tutors t WHERE t.id = $1 RETURNING id`, [id, email, account.id])
    await client.query('UPDATE tutors SET application_id = $2, teacher_account = $3 WHERE id = $1', [id, application.id, account.id])
  }
  // Five lessons a day, Sunday to Thursday, 16:00 to 21:00 Riyadh time, for the next 60 days.
  // Each start adds only the days after the tutor's last open day, so a time closed by hand stays closed.
  const { rowCount } = await client.query(
    `INSERT INTO teaching_slots (teacher, starts_at)
     SELECT t.teacher_account, (d + h * interval '1 hour') AT TIME ZONE 'Asia/Riyadh'
     FROM tutors t
     CROSS JOIN LATERAL (SELECT max(starts_at) AT TIME ZONE 'Asia/Riyadh' AS until FROM teaching_slots WHERE teacher = t.teacher_account) s
     CROSS JOIN LATERAL generate_series(
       greatest(date_trunc('day', now() AT TIME ZONE 'Asia/Riyadh'), date_trunc('day', s.until)) + interval '1 day',
       date_trunc('day', now() AT TIME ZONE 'Asia/Riyadh') + interval '60 days', interval '1 day') d
     CROSS JOIN generate_series(16, 20) h
     WHERE (t.slug = ANY($1) OR t.slug LIKE 'showcase-tutor-%') AND t.teacher_account IS NOT NULL AND extract(dow FROM d) < 5
     ON CONFLICT DO NOTHING`, [slugs])
  console.log(`Sample tutors: ${unlinked.length} linked, ${rowCount} open times added.`)
}

async function main() {
  const client = new Client({ connectionString: requireDatabaseUrl() })
  await client.connect()

  try {
    const sql = await readFile(resolve(process.cwd(), 'db/seed.sql'), 'utf8')
    await client.query('BEGIN')
    try {
      await seedAdmin(client)
      if (showDemo()) {
        await client.query(sql)
        await seedDemoAccounts(client)
        await makeSampleTutorsBookable(client)
      }
      await client.query('COMMIT')
      console.log(showDemo() ? 'Seed data applied (existing rows left unchanged).' : 'Production: demo tutors, parents and requests were not seeded. Set SHOW_DEMO=1 on a staging server to load them.')
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    }
  } finally {
    await client.end()
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
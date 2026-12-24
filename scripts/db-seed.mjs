import { readFile } from 'node:fs/promises'
import { randomBytes, scrypt } from 'node:crypto'
import { promisify } from 'node:util'
import { resolve } from 'node:path'
import pg from 'pg'
import { requireDatabaseUrl } from './load-env.mjs'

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

async function main() {
  const client = new Client({ connectionString: requireDatabaseUrl() })
  await client.connect()

  try {
    const sql = await readFile(resolve(process.cwd(), 'db/seed.sql'), 'utf8')
    await client.query('BEGIN')
    try {
      await client.query(sql)
      await seedDemoAccounts(client)
      await client.query('COMMIT')
      console.log('Seed data applied (existing rows left unchanged).')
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
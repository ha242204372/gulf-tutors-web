import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import pg from 'pg'
import { requireDatabaseUrl } from './load-env.mjs'

const { Client } = pg

async function main() {
  const client = new Client({ connectionString: requireDatabaseUrl() })
  await client.connect()

  try {
    const sql = await readFile(resolve(process.cwd(), 'db/seed.sql'), 'utf8')
    await client.query('BEGIN')
    try {
      await client.query(sql)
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

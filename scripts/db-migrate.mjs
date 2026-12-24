import { readdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import pg from 'pg'
import { requireDatabaseUrl } from './load-env.mjs'

const { Client } = pg

async function main() {
  const client = new Client({ connectionString: requireDatabaseUrl() })
  await client.connect()

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `)

    const dir = resolve(process.cwd(), 'db/migrations')
    const files = (await readdir(dir)).filter((name) => name.endsWith('.sql')).sort()

    for (const file of files) {
      const id = file.replace(/\.sql$/, '')
      const applied = await client.query('SELECT 1 FROM schema_migrations WHERE id = $1', [id])
      if (applied.rowCount) {
        console.log(`Skipped ${file} (already applied)`)
        continue
      }
      const sql = await readFile(resolve(dir, file), 'utf8')

      await client.query('BEGIN')
      try {
        await client.query(sql)
        await client.query(
          'INSERT INTO schema_migrations (id) VALUES ($1) ON CONFLICT (id) DO NOTHING',
          [id],
        )
        await client.query('COMMIT')
        console.log(applied.rowCount ? `Re-applied idempotent migration ${file}` : `Applied migration ${file}`)
      } catch (error) {
        await client.query('ROLLBACK')
        throw error
      }
    }
  } finally {
    await client.end()
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})

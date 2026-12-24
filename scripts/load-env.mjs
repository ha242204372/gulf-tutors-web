import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

export function loadEnv(fileName = '.env') {
  const filePath = resolve(process.cwd(), fileName)
  if (!existsSync(filePath)) return

  const text = readFileSync(filePath, 'utf8')
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq === -1) continue
    const key = line.slice(0, eq).trim()
    let value = line.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (!(key in process.env)) {
      process.env[key] = value
    }
  }
}

export function requireDatabaseUrl() {
  loadEnv()
  const url = process.env.DATABASE_URL
  if (!url) {
    throw new Error('DATABASE_URL is missing. Copy .env.example to .env and set your local PostgreSQL URL.')
  }
  return url
}

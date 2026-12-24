import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// The product was renamed from Mutqan to Vizprolms. Older .env files still use MUTQAN_*;
// copy them to VIZPROLMS_* when the new name is not set. Remove this after one release.
function applyLegacyEnv() {
  for (const key of Object.keys(process.env)) {
    if (!key.startsWith('MUTQAN_')) continue
    const next = 'VIZPROLMS_' + key.slice('MUTQAN_'.length)
    if (!(next in process.env)) process.env[next] = process.env[key]
  }
}

export function loadEnv(fileName = '.env') {
  const filePath = resolve(process.cwd(), fileName)
  if (!existsSync(filePath)) return applyLegacyEnv()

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
  applyLegacyEnv()
}

export function requireDatabaseUrl() {
  loadEnv()
  const url = process.env.DATABASE_URL
  if (!url) {
    throw new Error('DATABASE_URL is missing. Copy .env.example to .env and set your local PostgreSQL URL.')
  }
  return url
}

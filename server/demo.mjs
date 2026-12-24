// Single source of truth for early-demo behaviour.
// Active only for a local, explicitly configured demo: VIZPROLMS_DEMO_EARLY=1, development,
// bound to loopback, and a throwaway demo_* schema in the connection string.
// Also refuses to run in production (see assertNoDemoInProduction).
export function earlyDemo() {
  const options = new URL(process.env.DATABASE_URL).searchParams.get('options') || ''
  return (
    process.env.VIZPROLMS_DEMO_EARLY === '1' &&
    process.env.NODE_ENV === 'development' &&
    process.env.BIND_HOST === '127.0.0.1' &&
    /^-c search_path=demo_[a-f0-9]+$/.test(options)
  )
}

// Fail fast: demo flags must never reach a production process.
export function assertNoDemoInProduction() {
  const demoFlags = ['VIZPROLMS_DEMO_EARLY', 'VIZPROLMS_TEST_HOLDS']
  if (process.env.NODE_ENV === 'production') {
    const set = demoFlags.filter((flag) => process.env[flag] === '1')
    if (set.length) throw new Error(`Refusing to start in production with demo flags: ${set.join(', ')}`)
  }
}

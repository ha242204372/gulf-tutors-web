// A visitor can pick a time before signing in. The choice waits here (this browser tab only, 30 minutes)
// so the booking opens again on the same time after sign-in.
import { go } from './route'

const KEY = 'vz-pending-booking'
type Pending = { slug: string; slot: string; at: number }

function read(): Pending | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(KEY) || 'null') as Pending | null
    return value && Date.now() - value.at < 30 * 60000 && Date.parse(value.slot) > Date.now() ? value : null
  } catch {
    return null
  }
}

export function holdBooking(slug: string, slot: string) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ slug, slot, at: Date.now() }))
  } catch {
    // Storage can be blocked. The visitor then picks the time again after signing in.
  }
}

// Returns the held time for this tutor and removes it, so it opens only once.
export function takeBooking(slug: string): string | null {
  const value = read()
  if (!value || value.slug !== slug) return null
  sessionStorage.removeItem(KEY)
  return value.slot
}

// Sign-in sends the user to the dashboard. With a held time, go back to that tutor's page instead.
window.addEventListener('session-change', () => {
  const value = read()
  if (value) go('/tutors/' + value.slug)
})

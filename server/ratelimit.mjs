// Fixed-window request counter stored in PostgreSQL, so limits hold across API
// processes and survive restarts. Returns true while the caller is within `max`
// requests for the current window.
export async function allow(query, key, max, windowMs) {
  const [row] = await query(
    `INSERT INTO rate_limits (key, hits, window_ends)
     VALUES ($1, 1, now() + make_interval(secs => $2))
     ON CONFLICT (key) DO UPDATE SET
       hits = CASE WHEN rate_limits.window_ends <= now() THEN 1 ELSE rate_limits.hits + 1 END,
       window_ends = CASE WHEN rate_limits.window_ends <= now()
                          THEN now() + make_interval(secs => $2)
                          ELSE rate_limits.window_ends END
     RETURNING hits`,
    [key, windowMs / 1000],
  )
  // Occasional cleanup of long-expired windows, so the table stays small.
  if (Math.random() < 0.01) {
    await query("DELETE FROM rate_limits WHERE window_ends < now() - interval '1 day'")
  }
  return row.hits <= max
}

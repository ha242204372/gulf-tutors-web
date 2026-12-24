-- Shared fixed-window rate-limit counters (see server/ratelimit.mjs).
CREATE TABLE IF NOT EXISTS rate_limits (
 key text PRIMARY KEY,
 hits integer NOT NULL,
 window_ends timestamptz NOT NULL
);

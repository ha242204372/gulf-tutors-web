-- A disabled account cannot sign in, and its sessions end. Its history (bookings, payments) is kept.
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS disabled_at timestamptz;

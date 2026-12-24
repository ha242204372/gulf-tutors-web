ALTER TABLE assessment_bookings ADD COLUMN IF NOT EXISTS cancelled_at timestamptz;
CREATE TABLE IF NOT EXISTS booking_changes(
 id bigserial PRIMARY KEY, booking_id uuid NOT NULL REFERENCES assessment_bookings,
 actor uuid NOT NULL REFERENCES accounts, previous_time timestamptz NOT NULL,
 new_time timestamptz, changed_at timestamptz DEFAULT now()
);

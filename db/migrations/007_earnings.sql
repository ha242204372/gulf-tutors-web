ALTER TABLE package_orders ADD COLUMN IF NOT EXISTS lesson_count integer CHECK (lesson_count>0);
ALTER TABLE assessment_bookings ADD COLUMN IF NOT EXISTS order_id uuid REFERENCES package_orders;
CREATE INDEX IF NOT EXISTS booked_package ON assessment_bookings(order_id);
CREATE TABLE IF NOT EXISTS tutor_earnings(
 booking_id uuid PRIMARY KEY REFERENCES assessment_bookings,
 amount_minor integer NOT NULL CHECK(amount_minor>0),
 available_at timestamptz NOT NULL,
 state text NOT NULL DEFAULT 'review' CHECK(state IN ('review','disputed','requested','approved','void'))
);
CREATE TABLE IF NOT EXISTS earning_events(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 booking_id uuid NOT NULL REFERENCES tutor_earnings,
 actor_id uuid NOT NULL REFERENCES accounts,
 decision text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);

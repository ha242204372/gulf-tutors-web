ALTER TABLE package_orders ADD COLUMN IF NOT EXISTS environment text NOT NULL DEFAULT 'test' CHECK(environment IN ('test','live'));
ALTER TABLE package_orders ADD COLUMN IF NOT EXISTS paid_at timestamptz;
CREATE TABLE IF NOT EXISTS lesson_messages(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 booking_id uuid NOT NULL REFERENCES assessment_bookings ON DELETE CASCADE,
 sender uuid NOT NULL REFERENCES accounts,
 body text NOT NULL CHECK(length(body) BETWEEN 1 AND 1000),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lesson_messages_thread ON lesson_messages(booking_id,id);
CREATE TABLE IF NOT EXISTS package_receipts(
 order_id uuid PRIMARY KEY REFERENCES package_orders,
 issued_at timestamptz NOT NULL DEFAULT now(),
 amount_minor integer NOT NULL,
 currency text NOT NULL,
 package_name text NOT NULL
);

ALTER TABLE learning_requests ADD COLUMN IF NOT EXISTS city text;
ALTER TABLE learning_requests ADD COLUMN IF NOT EXISTS board text;
ALTER TABLE teaching_offers ADD COLUMN IF NOT EXISTS weekly text[];
ALTER TABLE wa_preferences ADD COLUMN IF NOT EXISTS reports boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS report_outbox(
 booking_id uuid PRIMARY KEY REFERENCES assessment_bookings ON DELETE CASCADE,
 owner_id uuid NOT NULL REFERENCES accounts, state text NOT NULL DEFAULT 'queued',
 created_at timestamptz NOT NULL DEFAULT now());

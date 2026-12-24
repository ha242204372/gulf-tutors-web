ALTER TABLE batch_enrollments ADD COLUMN IF NOT EXISTS member uuid UNIQUE NOT NULL DEFAULT gen_random_uuid();
ALTER TABLE batch_sessions ADD COLUMN IF NOT EXISTS ended boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS batch_hands(
 session_id uuid REFERENCES batch_sessions,member uuid REFERENCES batch_enrollments(member) ON DELETE CASCADE,
 raised_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(session_id,member));
ALTER TABLE course_orders ADD COLUMN IF NOT EXISTS environment text;
ALTER TABLE course_orders ADD COLUMN IF NOT EXISTS checkout_url text;
ALTER TABLE course_orders ADD COLUMN IF NOT EXISTS needs_review boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX IF NOT EXISTS one_course_invoice ON course_orders(batch_id,learner_id) WHERE status IN ('pending','paid');

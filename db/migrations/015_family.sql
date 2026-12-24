CREATE TABLE IF NOT EXISTS learners(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id uuid NOT NULL REFERENCES accounts,
 nickname varchar(32) NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(owner_id,id)
);
CREATE UNIQUE INDEX IF NOT EXISTS learner_names ON learners(owner_id,lower(nickname));
ALTER TABLE assessment_bookings ADD COLUMN IF NOT EXISTS learner_id uuid;
ALTER TABLE learning_requests ADD COLUMN IF NOT EXISTS learner_id uuid;
DO $$ BEGIN
 IF NOT EXISTS(SELECT FROM pg_constraint WHERE conname='booking_family' AND conrelid='assessment_bookings'::regclass) THEN
 ALTER TABLE assessment_bookings ADD CONSTRAINT booking_family FOREIGN KEY(account_id,learner_id) REFERENCES learners(owner_id,id);
 ALTER TABLE learning_requests ADD CONSTRAINT request_family FOREIGN KEY(owner_id,learner_id) REFERENCES learners(owner_id,id);
 END IF;
END $$;

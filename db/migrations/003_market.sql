CREATE TABLE IF NOT EXISTS learning_requests(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id uuid NOT NULL REFERENCES accounts,
 curriculum text NOT NULL REFERENCES curricula(slug),
 subject text NOT NULL,
 grade text NOT NULL,
 female_only boolean NOT NULL,
 sessions integer CHECK(sessions BETWEEN 1 AND 24) NOT NULL,
 budget integer NOT NULL CHECK(budget BETWEEN 50 AND 30000),
 currency text NOT NULL CHECK(currency IN ('SAR','AED')),
 first_slot timestamptz NOT NULL,
 goal text NOT NULL,
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','open','matched','closed')),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS request_discovery ON learning_requests(state,curriculum,subject);
CREATE TABLE IF NOT EXISTS teaching_offers(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 request_id uuid NOT NULL REFERENCES learning_requests,
 application_id uuid NOT NULL REFERENCES tutor_applications,
 tutor_id uuid NOT NULL REFERENCES accounts,
 plan text NOT NULL, amount integer NOT NULL CHECK(amount>0),
 shortlisted boolean NOT NULL DEFAULT false,
 UNIQUE(request_id,tutor_id)
);
ALTER TABLE assessment_bookings ADD COLUMN IF NOT EXISTS offer_id uuid UNIQUE REFERENCES teaching_offers;
ALTER TABLE assessment_bookings ADD COLUMN IF NOT EXISTS intro_time timestamptz;
ALTER TABLE assessment_bookings ADD COLUMN IF NOT EXISTS teacher_account uuid REFERENCES accounts;
CREATE UNIQUE INDEX IF NOT EXISTS tutor_intro_slot ON assessment_bookings(teacher_account,intro_time) WHERE status<>'closed';
CREATE UNIQUE INDEX IF NOT EXISTS parent_intro_slot ON assessment_bookings(account_id,intro_time) WHERE status<>'closed' AND intro_time IS NOT NULL;

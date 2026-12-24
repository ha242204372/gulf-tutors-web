ALTER TABLE learning_requests ADD COLUMN IF NOT EXISTS screening text;
ALTER TABLE learning_requests ADD COLUMN IF NOT EXISTS baseline text;
ALTER TABLE learning_requests ADD COLUMN IF NOT EXISTS min_budget integer;
ALTER TABLE teaching_offers ADD COLUMN IF NOT EXISTS diagnostic text;
CREATE TABLE IF NOT EXISTS bid_usage(offer_id uuid PRIMARY KEY REFERENCES teaching_offers,tutor_id uuid NOT NULL REFERENCES accounts,used_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS monthly_bids ON bid_usage(tutor_id,used_at);
CREATE TABLE IF NOT EXISTS job_milestones(
 offer_id uuid REFERENCES teaching_offers,week integer CHECK(week BETWEEN 1 AND 4),objective text NOT NULL,
 evidence text,submitted_at timestamptz,approved_at timestamptz,PRIMARY KEY(offer_id,week));

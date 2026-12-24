CREATE TABLE IF NOT EXISTS demo_milestone_holds (
 offer_id uuid NOT NULL, week integer NOT NULL,
 amount_minor integer NOT NULL CHECK(amount_minor>0),
 funded_at timestamptz NOT NULL DEFAULT now(),
 disputed_at timestamptz, reason text,
 refunded_at timestamptz, resolved_by uuid REFERENCES accounts,
 PRIMARY KEY(offer_id,week),
 FOREIGN KEY(offer_id,week) REFERENCES job_milestones(offer_id,week),
 CHECK(refunded_at IS NULL OR disputed_at IS NOT NULL)
);

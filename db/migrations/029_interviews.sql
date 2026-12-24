ALTER TABLE teaching_offers ADD COLUMN IF NOT EXISTS invited_at timestamptz,
 ADD COLUMN IF NOT EXISTS intro_started timestamptz,
 ADD COLUMN IF NOT EXISTS intro_closed boolean NOT NULL DEFAULT false,
 ADD COLUMN IF NOT EXISTS demo_highlight boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS tutor_checks (
 application_id uuid REFERENCES tutor_applications, kind text CHECK(kind IN ('identity','degree','english','arabic')),
 checked_by uuid NOT NULL REFERENCES accounts, checked_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(application_id,kind)
);
CREATE TABLE IF NOT EXISTS offer_promotions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), offer_id uuid NOT NULL REFERENCES teaching_offers,
 environment text NOT NULL CHECK(environment IN ('test','live')), amount_minor integer NOT NULL CHECK(amount_minor>0),
 invoice_id text UNIQUE, checkout_url text, created_at timestamptz NOT NULL DEFAULT now(),
 status text NOT NULL DEFAULT 'creating' CHECK(status IN ('creating','open','paid','expired','canceled','failed'))
);
CREATE UNIQUE INDEX IF NOT EXISTS one_promotion ON offer_promotions(offer_id,environment) WHERE status IN ('creating','open','paid');
CREATE OR REPLACE FUNCTION notify_matching_tutors() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO alerts(owner_id,kind,ref)
 SELECT DISTINCT a.account_id,'match',r.id::text FROM learning_requests r JOIN tutor_applications a
 ON r.curriculum=ANY(a.curricula) AND r.subject=ANY(a.subjects) AND (NOT r.female_only OR a.gender='female')
 WHERE r.state='open' AND r.first_slot>now() AND a.status='accepted' AND a.account_id IS NOT NULL
 AND ((TG_TABLE_NAME='learning_requests' AND r.id=NEW.id) OR (TG_TABLE_NAME='tutor_applications' AND a.id=NEW.id))
 ON CONFLICT DO NOTHING;
 RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER match_published AFTER UPDATE OF state ON learning_requests
 FOR EACH ROW WHEN (NEW.state='open') EXECUTE FUNCTION notify_matching_tutors();
CREATE OR REPLACE TRIGGER match_accepted AFTER UPDATE OF status ON tutor_applications
 FOR EACH ROW WHEN (NEW.status='accepted') EXECUTE FUNCTION notify_matching_tutors();

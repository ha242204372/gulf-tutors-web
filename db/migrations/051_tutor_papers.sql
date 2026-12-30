-- Papers behind a badge on a tutor's page that not every tutor has: a UAE private tutor permit, a Saudi freelance
-- document and a police certificate. An admin records each one after seeing it. The badge ends on the paper's last day.
-- They are kept apart from tutor_checks, whose kinds are shown to families as they are. No number and no file is stored here.
CREATE TABLE IF NOT EXISTS tutor_papers(
 application_id uuid NOT NULL REFERENCES tutor_applications,
 kind text NOT NULL CHECK(kind IN ('permit','freelance','police')),
 expires_on date NOT NULL,
 checked_by uuid NOT NULL REFERENCES accounts,
 checked_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(application_id,kind)
);

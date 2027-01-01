-- The short AI summary above a parent's periodic report, in both languages. One per student and week, for weeks that are over.
-- facts is a fingerprint of the lessons the text was made from: when a tutor corrects a report, the summary is written again.
CREATE TABLE IF NOT EXISTS report_summaries(
 owner_id uuid NOT NULL REFERENCES accounts,
 learner_id uuid,
 week date NOT NULL,
 facts text NOT NULL,
 text_en text,
 text_ar text,
 attempts smallint NOT NULL DEFAULT 1,
 tried_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(owner_id,learner_id) REFERENCES learners(owner_id,id),
 UNIQUE NULLS NOT DISTINCT(owner_id,learner_id,week)
);

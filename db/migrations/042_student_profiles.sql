-- Parents give a name and WhatsApp number at sign-up. Only the owner and admins can read the number.
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS whatsapp varchar(16);
-- What a student learns, so a new request can be filled in from the profile. All optional: older students have only a name.
ALTER TABLE learners ADD COLUMN IF NOT EXISTS curriculum text;
ALTER TABLE learners ADD COLUMN IF NOT EXISTS other_curriculum text;
ALTER TABLE learners ADD COLUMN IF NOT EXISTS grade text;
ALTER TABLE learners ADD COLUMN IF NOT EXISTS subjects text[] NOT NULL DEFAULT '{}';
ALTER TABLE learners ADD COLUMN IF NOT EXISTS other_subject text;
ALTER TABLE learners ADD COLUMN IF NOT EXISTS study_times text[] NOT NULL DEFAULT '{}';
-- Copied from the student when the request is posted, so tutors see the times without seeing the profile.
ALTER TABLE learning_requests ADD COLUMN IF NOT EXISTS study_times text[] NOT NULL DEFAULT '{}';

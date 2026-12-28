-- Free text for "Other" choices on the tutor application (curriculum and subject).
ALTER TABLE tutor_applications ADD COLUMN IF NOT EXISTS other_curriculum text;
ALTER TABLE tutor_applications ADD COLUMN IF NOT EXISTS other_subject text;

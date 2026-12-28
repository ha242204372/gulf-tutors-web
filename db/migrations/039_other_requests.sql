-- "Other" course text for marketplace requests and assessment bookings. "other" is stored as the
-- curriculum or subject value; admins classify marketplace requests before they are published.
ALTER TABLE learning_requests ADD COLUMN IF NOT EXISTS other_curriculum text;
ALTER TABLE learning_requests ADD COLUMN IF NOT EXISTS other_subject text;
ALTER TABLE assessment_bookings ADD COLUMN IF NOT EXISTS other_curriculum text;
-- "other" is a real curricula row so requests and bookings can reference it. No tutor is linked to
-- it, so it never matches a tutor until an admin classifies the request.
INSERT INTO curricula (slug, name_en, name_ar) VALUES ('other', 'Other', 'أخرى') ON CONFLICT DO NOTHING;

ALTER TABLE lesson_ratings ADD COLUMN IF NOT EXISTS comment_text varchar(400),
 ADD COLUMN IF NOT EXISTS moderation text CHECK(moderation IN ('pending','published','hidden')),
 ADD COLUMN IF NOT EXISTS reviewed_by uuid REFERENCES accounts;
CREATE TABLE IF NOT EXISTS lesson_boards(
 booking_id uuid PRIMARY KEY REFERENCES assessment_bookings ON DELETE CASCADE,
 rev integer NOT NULL DEFAULT 0,
 lines jsonb NOT NULL DEFAULT '[]'
);

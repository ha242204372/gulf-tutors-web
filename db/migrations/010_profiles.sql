ALTER TABLE tutors ADD COLUMN IF NOT EXISTS intro_file text;
CREATE TABLE IF NOT EXISTS lesson_ratings(
 booking_id uuid PRIMARY KEY REFERENCES assessment_bookings(id),
 stars smallint NOT NULL CHECK (stars BETWEEN 1 AND 5),
 created_at timestamptz NOT NULL DEFAULT now()
);

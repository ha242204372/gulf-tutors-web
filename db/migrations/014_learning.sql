ALTER TABLE assessment_bookings ADD COLUMN IF NOT EXISTS attendance text
 CHECK(attendance IN ('present','late','absent')),
 ADD COLUMN IF NOT EXISTS attendance_at timestamptz;
ALTER TABLE assessment_reports ADD COLUMN IF NOT EXISTS subject text;

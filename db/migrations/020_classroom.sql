CREATE TABLE IF NOT EXISTS lesson_consent(
 booking_id uuid REFERENCES assessment_bookings, actor uuid REFERENCES accounts,
 allowed boolean NOT NULL, updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(booking_id,actor)
);
CREATE TABLE IF NOT EXISTS class_files(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid NOT NULL REFERENCES accounts,
 booking_id uuid REFERENCES assessment_bookings, application_id uuid REFERENCES tutor_applications,
 mime text NOT NULL, label varchar(96) NOT NULL, payload bytea NOT NULL,
 created_at timestamptz DEFAULT now(), published boolean NOT NULL DEFAULT false,
 CHECK(num_nonnulls(booking_id,application_id)=1)
);
CREATE UNIQUE INDEX IF NOT EXISTS intro_by_application ON class_files(application_id);
CREATE INDEX IF NOT EXISTS lesson_assets ON class_files(booking_id);
ALTER TABLE assessment_bookings ADD COLUMN IF NOT EXISTS attendance_auto boolean NOT NULL DEFAULT false;

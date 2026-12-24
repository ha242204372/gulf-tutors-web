ALTER TABLE tutors ADD COLUMN IF NOT EXISTS application_id uuid UNIQUE REFERENCES tutor_applications;
ALTER TABLE tutors ADD COLUMN IF NOT EXISTS teacher_account uuid UNIQUE REFERENCES accounts;
CREATE TABLE IF NOT EXISTS teaching_slots (
 teacher uuid NOT NULL REFERENCES accounts,
 starts_at timestamptz NOT NULL,
 PRIMARY KEY (teacher, starts_at),
 CHECK (mod(extract(epoch FROM starts_at),3600)=0)
);
CREATE TABLE IF NOT EXISTS assessment_reports (
 booking_id uuid PRIMARY KEY REFERENCES assessment_bookings,
 strengths text NOT NULL,
 next_steps text NOT NULL,
 recorded_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS favourites (
 parent_id uuid REFERENCES accounts ON DELETE CASCADE,
 tutor_id uuid REFERENCES tutors ON DELETE CASCADE,
 PRIMARY KEY(parent_id,tutor_id)
);
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS verified_at timestamptz;
CREATE TABLE IF NOT EXISTS email_checks (
 owner_id uuid PRIMARY KEY REFERENCES accounts ON DELETE CASCADE,
 digest text UNIQUE NOT NULL, expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS wa_preferences (
 owner_id uuid PRIMARY KEY REFERENCES accounts ON DELETE CASCADE,
 phone varchar(16) NOT NULL, opted_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS wa_queue (
 booking_id uuid REFERENCES assessment_bookings ON DELETE CASCADE,
 owner_id uuid REFERENCES accounts ON DELETE CASCADE,
 starts_at timestamptz NOT NULL,
 state text NOT NULL DEFAULT 'queued',
 PRIMARY KEY (booking_id,owner_id,starts_at)
);
CREATE TABLE IF NOT EXISTS tutor_changes (
 original uuid PRIMARY KEY REFERENCES assessment_bookings,
 replacement uuid UNIQUE NOT NULL REFERENCES assessment_bookings,
 changed_at timestamptz DEFAULT now()
);
CREATE OR REPLACE VIEW replacement_slots AS
 SELECT b.id AS booking,b.account_id,t.id AS tutor,t.teacher_account,t.full_name,s.starts_at,t.slug
 FROM assessment_bookings b JOIN tutors old ON old.id=b.tutor_id
 JOIN tutors t ON t.teacher_account<>b.teacher_account AND t.is_verified AND t.is_active
 JOIN tutor_applications a ON a.id=t.application_id AND a.status='accepted'
 JOIN teaching_slots s ON s.teacher=t.teacher_account
 LEFT JOIN package_orders p ON p.id=b.order_id
 WHERE b.status='scheduled' AND b.offer_id IS NULL AND p.offer_id IS NULL
 AND (b.order_id IS NULL OR p.status='paid')
 AND b.intro_time>now()+interval '10 minutes' AND s.starts_at>now()+interval '10 minutes'
 AND b.student_grade=ANY(t.grades)
 AND (old.gender<>'female' OR t.gender='female')
 AND EXISTS(SELECT FROM tutor_curricula tc JOIN curricula c ON c.id=tc.curriculum_id
 JOIN tutor_curricula oc ON oc.curriculum_id=tc.curriculum_id AND oc.tutor_id=old.id
 WHERE tc.tutor_id=t.id AND c.slug=b.curriculum_slug AND oc.subjects && tc.subjects)
 AND NOT EXISTS(SELECT FROM assessment_bookings x WHERE x.id<>b.id AND x.status<>'closed' AND x.intro_time=s.starts_at AND (x.teacher_account=s.teacher OR x.account_id=b.account_id));

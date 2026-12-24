CREATE TABLE IF NOT EXISTS courses(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),title text NOT NULL, overview text NOT NULL, creator uuid NOT NULL REFERENCES accounts,created_at timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS course_modules(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),course_id uuid NOT NULL REFERENCES courses,title text NOT NULL,position int NOT NULL,UNIQUE(course_id,position));
CREATE TABLE IF NOT EXISTS course_lessons(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),module_id uuid NOT NULL REFERENCES course_modules,title text NOT NULL,position int NOT NULL,UNIQUE(module_id,position));
CREATE TABLE IF NOT EXISTS course_batches(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), course_id uuid NOT NULL REFERENCES courses, capacity int NOT NULL CHECK(capacity BETWEEN 2 AND 50), price_sar int NOT NULL CHECK(price_sar>=0),starts_at timestamptz NOT NULL,closed boolean NOT NULL DEFAULT false,invite uuid UNIQUE);
CREATE TABLE IF NOT EXISTS batch_instructors(batch_id uuid REFERENCES course_batches,tutor_id uuid REFERENCES tutors,PRIMARY KEY(batch_id,tutor_id));
CREATE TABLE IF NOT EXISTS batch_sessions(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),batch_id uuid NOT NULL REFERENCES course_batches,starts_at timestamptz NOT NULL,minutes int NOT NULL CHECK(minutes BETWEEN 15 AND 180),UNIQUE(batch_id,starts_at),UNIQUE(batch_id,id));
CREATE TABLE IF NOT EXISTS batch_enrollments(
 batch_id uuid REFERENCES course_batches,learner_id uuid,owner_id uuid NOT NULL,created_at timestamptz DEFAULT now(),PRIMARY KEY(batch_id,learner_id),FOREIGN KEY(owner_id,learner_id) REFERENCES learners(owner_id,id));
CREATE TABLE IF NOT EXISTS seat_reservations(
 batch_id uuid REFERENCES course_batches,learner_id uuid,owner_id uuid NOT NULL,expires_at timestamptz NOT NULL,PRIMARY KEY(batch_id,learner_id),FOREIGN KEY(owner_id,learner_id) REFERENCES learners(owner_id,id));
CREATE TABLE IF NOT EXISTS course_waitlist(batch_id uuid,learner_id uuid,owner_id uuid NOT NULL,PRIMARY KEY(batch_id,learner_id),FOREIGN KEY(batch_id) REFERENCES course_batches,FOREIGN KEY(owner_id,learner_id) REFERENCES learners(owner_id,id),joined_at timestamptz DEFAULT now());

CREATE TABLE IF NOT EXISTS batch_attendance(batch_id uuid NOT NULL,session_id uuid,learner_id uuid,joined_at timestamptz NOT NULL,PRIMARY KEY(session_id,learner_id),FOREIGN KEY(batch_id,session_id) REFERENCES batch_sessions(batch_id,id),FOREIGN KEY(batch_id,learner_id) REFERENCES batch_enrollments);
CREATE TABLE IF NOT EXISTS course_materials(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),course_id uuid NOT NULL REFERENCES courses,object_key text NOT NULL);
CREATE TABLE IF NOT EXISTS course_assessments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),batch_id uuid NOT NULL REFERENCES course_batches,title text NOT NULL,UNIQUE(batch_id,id));
CREATE TABLE IF NOT EXISTS assessment_attempts(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),batch_id uuid NOT NULL,assessment_id uuid NOT NULL,learner_id uuid NOT NULL,score numeric CHECK(score BETWEEN 0 AND 100),FOREIGN KEY(batch_id,assessment_id) REFERENCES course_assessments(batch_id,id),FOREIGN KEY(batch_id,learner_id) REFERENCES batch_enrollments);
CREATE TABLE IF NOT EXISTS course_certificates(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),batch_id uuid NOT NULL,learner_id uuid NOT NULL,issued_at timestamptz DEFAULT now(),UNIQUE(batch_id,learner_id),FOREIGN KEY(batch_id,learner_id) REFERENCES batch_enrollments);
CREATE TABLE IF NOT EXISTS course_reviews(batch_id uuid,learner_id uuid,stars int NOT NULL CHECK(stars BETWEEN 1 AND 5),body text,PRIMARY KEY(batch_id,learner_id),FOREIGN KEY(batch_id,learner_id) REFERENCES batch_enrollments);
CREATE TABLE IF NOT EXISTS course_coupons(code text PRIMARY KEY,course_id uuid NOT NULL REFERENCES courses,percent int NOT NULL CHECK(percent BETWEEN 1 AND 100),expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS course_orders(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),batch_id uuid NOT NULL REFERENCES course_batches,owner_id uuid NOT NULL,learner_id uuid NOT NULL,amount_halalas int NOT NULL CHECK(amount_halalas>=0),provider_ref text UNIQUE,status text NOT NULL CHECK(status IN ('pending','paid','refunded','failed')),FOREIGN KEY(owner_id,learner_id) REFERENCES learners(owner_id,id));
CREATE TABLE IF NOT EXISTS batch_recordings(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),session_id uuid NOT NULL REFERENCES batch_sessions,object_key text UNIQUE NOT NULL,expires_at timestamptz NOT NULL);


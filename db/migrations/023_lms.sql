ALTER TABLE course_batches ADD COLUMN IF NOT EXISTS syllabus_live boolean NOT NULL DEFAULT false;
ALTER TABLE course_lessons ADD COLUMN IF NOT EXISTS notes text NOT NULL DEFAULT '';
ALTER TABLE course_assessments ADD COLUMN IF NOT EXISTS minutes int NOT NULL DEFAULT 15 CHECK(minutes BETWEEN 1 AND 180);
ALTER TABLE course_assessments ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'quiz' CHECK(kind IN ('quiz','mock','exam'));
CREATE TABLE IF NOT EXISTS question_bank(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),batch_id uuid NOT NULL REFERENCES course_batches,
 topic text NOT NULL,prompt text NOT NULL,choices jsonb NOT NULL,correct int NOT NULL CHECK(correct BETWEEN 0 AND 3),UNIQUE(batch_id,id));
CREATE TABLE IF NOT EXISTS assessment_items(
 batch_id uuid NOT NULL,assessment_id uuid NOT NULL,question_id uuid NOT NULL,position int NOT NULL,
 PRIMARY KEY(assessment_id,question_id),FOREIGN KEY(batch_id,assessment_id) REFERENCES course_assessments(batch_id,id),
 FOREIGN KEY(batch_id,question_id) REFERENCES question_bank(batch_id,id));
CREATE TABLE IF NOT EXISTS lesson_checks(
 batch_id uuid NOT NULL,learner_id uuid NOT NULL,lesson_id uuid REFERENCES course_lessons,
 PRIMARY KEY(batch_id,learner_id,lesson_id),FOREIGN KEY(batch_id,learner_id) REFERENCES batch_enrollments ON DELETE CASCADE);
ALTER TABLE assessment_attempts ADD COLUMN IF NOT EXISTS deadline timestamptz;
ALTER TABLE assessment_attempts ADD COLUMN IF NOT EXISTS answers jsonb NOT NULL DEFAULT '{}';
ALTER TABLE assessment_attempts ADD COLUMN IF NOT EXISTS submitted_at timestamptz;
CREATE UNIQUE INDEX IF NOT EXISTS active_attempt ON assessment_attempts(learner_id,assessment_id) WHERE score IS NULL;

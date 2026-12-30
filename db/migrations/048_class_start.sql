-- Who opened a class and when, and what happens when one side does not come.
ALTER TABLE assessment_bookings ADD COLUMN IF NOT EXISTS started_at timestamptz;
ALTER TABLE assessment_bookings ADD COLUMN IF NOT EXISTS student_joined_at timestamptz;
ALTER TABLE assessment_bookings ADD COLUMN IF NOT EXISTS no_show text CHECK(no_show IN ('tutor','student'));
ALTER TABLE batch_sessions ADD COLUMN IF NOT EXISTS started_at timestamptz;
-- Classes that already took place before this change were opened by definition.
UPDATE assessment_bookings SET started_at=attendance_at WHERE started_at IS NULL AND attendance_auto AND attendance_at IS NOT NULL;

-- Same as 017, except that a request that gets its first time is "booked", not "moved".
CREATE OR REPLACE FUNCTION notify_learning() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE family uuid; teacher uuid; event text;
BEGIN
 IF TG_TABLE_NAME='assessment_bookings' THEN
  family:=NEW.account_id; teacher:=NEW.teacher_account;
  IF NEW.cancelled_at IS NOT NULL THEN event:='cancelled';
  ELSIF NEW.status='scheduled' AND NEW.intro_time IS NOT NULL THEN
   IF TG_OP='UPDATE' AND OLD.intro_time IS NOT NULL AND OLD.intro_time IS DISTINCT FROM NEW.intro_time THEN event:='moved';
   ELSE event:='booked'; END IF;
  END IF;
 ELSIF TG_TABLE_NAME='teaching_offers' THEN
  SELECT owner_id INTO family FROM learning_requests WHERE id=NEW.request_id;
  event:='proposal';
 ELSIF TG_TABLE_NAME='tutor_applications' THEN
  INSERT INTO alerts(owner_id,kind) SELECT id,'application' FROM accounts WHERE role='admin';
  RETURN NEW;
 ELSE
  SELECT account_id,teacher_account INTO family,teacher FROM assessment_bookings WHERE id=NEW.booking_id;
  IF TG_TABLE_NAME='assessment_reports' THEN event:='report';teacher:=NULL;
  ELSIF TG_OP='INSERT' THEN event:='homework';teacher:=NULL;
  ELSIF NEW.score IS NOT NULL THEN event:='graded';teacher:=NULL;
  ELSE event:='submitted';family:=NULL; END IF;
 END IF;
 IF event IS NOT NULL THEN
  INSERT INTO alerts(owner_id,kind) SELECT recipient,event FROM unnest(ARRAY[family,teacher]) recipient WHERE recipient IS NOT NULL;
 END IF;
 RETURN NEW;
END $$;

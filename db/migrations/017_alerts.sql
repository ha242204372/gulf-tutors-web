CREATE TABLE IF NOT EXISTS alerts(
 id bigserial PRIMARY KEY,
 owner_id uuid NOT NULL REFERENCES accounts ON DELETE CASCADE,
 kind text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 seen_at timestamptz,
 ref text,
 UNIQUE(owner_id,kind,ref)
);
CREATE INDEX IF NOT EXISTS alert_feed ON alerts(owner_id,id DESC);
CREATE TABLE IF NOT EXISTS password_links(
 owner_id uuid PRIMARY KEY REFERENCES accounts ON DELETE CASCADE,
 digest text UNIQUE NOT NULL, expires_at timestamptz NOT NULL
);
CREATE OR REPLACE FUNCTION notify_learning() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE family uuid; teacher uuid; event text;
BEGIN
 IF TG_TABLE_NAME='assessment_bookings' THEN
  family:=NEW.account_id; teacher:=NEW.teacher_account;
  IF NEW.cancelled_at IS NOT NULL THEN event:='cancelled';
  ELSIF NEW.status='scheduled' AND NEW.intro_time IS NOT NULL THEN
   IF TG_OP='UPDATE' AND OLD.intro_time IS DISTINCT FROM NEW.intro_time THEN event:='moved';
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
CREATE OR REPLACE TRIGGER booking_alert AFTER INSERT OR UPDATE OF intro_time,cancelled_at ON assessment_bookings FOR EACH ROW EXECUTE FUNCTION notify_learning();
CREATE OR REPLACE TRIGGER offer_alert AFTER INSERT ON teaching_offers FOR EACH ROW EXECUTE FUNCTION notify_learning();
CREATE OR REPLACE TRIGGER report_alert AFTER INSERT ON assessment_reports FOR EACH ROW EXECUTE FUNCTION notify_learning();
CREATE OR REPLACE TRIGGER assignment_alert AFTER INSERT OR UPDATE ON homework FOR EACH ROW EXECUTE FUNCTION notify_learning();
CREATE OR REPLACE TRIGGER application_alert AFTER INSERT ON tutor_applications FOR EACH ROW EXECUTE FUNCTION notify_learning();
INSERT INTO alerts(owner_id,kind,ref)
 SELECT account_id,'report',id::text FROM assessment_bookings WHERE account_id IS NOT NULL AND EXISTS(SELECT FROM assessment_reports WHERE booking_id=assessment_bookings.id) ON CONFLICT DO NOTHING;
INSERT INTO alerts(owner_id,kind,ref)
 SELECT teacher_account,'booked',id::text FROM assessment_bookings WHERE teacher_account IS NOT NULL AND status='scheduled' AND intro_time>now() ON CONFLICT DO NOTHING;
INSERT INTO alerts(owner_id,kind,ref)
 SELECT a.id,'application',t.id::text FROM accounts a CROSS JOIN tutor_applications t WHERE a.role='admin' AND t.status='pending' ON CONFLICT DO NOTHING;

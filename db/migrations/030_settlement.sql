-- Internal accounting only. No external transfers or custody.
CREATE TABLE IF NOT EXISTS lesson_funds(
 booking_id uuid PRIMARY KEY REFERENCES assessment_bookings,
 order_id uuid NOT NULL REFERENCES package_orders,
 position integer NOT NULL CHECK(position>0),
 gross integer NOT NULL CHECK(gross>0), commission integer NOT NULL CHECK(commission>=0 AND commission<gross),
 state text NOT NULL DEFAULT 'held' CHECK(state IN ('held','audit','disputed','refund_pending','released','cancelled','legacy')),
 completed_at timestamptz, released_at timestamptz, issue text, resolved_by uuid REFERENCES accounts,
 batch_date date
);
CREATE UNIQUE INDEX IF NOT EXISTS active_fund ON lesson_funds(order_id,position) WHERE state<>'cancelled';
CREATE OR REPLACE FUNCTION reserve_lesson() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE o package_orders%ROWTYPE; n int; g int; fee int;
BEGIN
 IF NEW.order_id IS NULL THEN RETURN NEW; END IF;
 IF NEW.cancelled_at IS NOT NULL THEN
  UPDATE lesson_funds SET state='cancelled' WHERE booking_id=NEW.id AND state='held';
  IF EXISTS(SELECT FROM lesson_funds WHERE booking_id=NEW.id AND state<>'cancelled') THEN RAISE EXCEPTION 'locked lesson'; END IF;
  RETURN NEW;
 END IF;
 SELECT * INTO STRICT o FROM package_orders WHERE id=NEW.order_id AND status='paid' AND account_id=NEW.account_id FOR UPDATE;
 IF EXISTS(SELECT FROM lesson_funds WHERE booking_id=NEW.id) THEN RETURN NEW; END IF;
 SELECT i INTO n FROM generate_series(1,o.lesson_count) i WHERE NOT EXISTS(
 SELECT FROM lesson_funds WHERE order_id=o.id AND position=i AND state<>'cancelled') ORDER BY i LIMIT 1;
 IF n IS NULL THEN RAISE EXCEPTION 'no remaining credit'; END IF;
 g:=o.amount_minor/o.lesson_count + (n<=o.amount_minor%o.lesson_count)::int;
 fee:=round(o.amount_minor*o.fee_pct/100);
 INSERT INTO lesson_funds(booking_id,order_id,position,gross,commission)
 VALUES(NEW.id,o.id,n,g,fee/o.lesson_count+(n<=fee%o.lesson_count)::int);
 INSERT INTO alerts(owner_id,kind,ref) VALUES(NEW.account_id,'reserved',NEW.id::text) ON CONFLICT DO NOTHING;
 RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER reserve_paid AFTER INSERT OR UPDATE OF cancelled_at ON assessment_bookings FOR EACH ROW EXECUTE FUNCTION reserve_lesson();
-- Preserve historical earnings, never replay them. Reserve outstanding booked slots.
WITH existing AS (
 SELECT b.id,o.id oid,o.amount_minor,o.lesson_count,o.fee_pct,
 row_number() over(partition by o.id order by b.intro_time,b.id)::int n,b.status
 FROM assessment_bookings b JOIN package_orders o ON o.id=b.order_id
 WHERE o.status='paid' AND b.cancelled_at IS NULL
)
INSERT INTO lesson_funds(booking_id,order_id,position,gross,commission,state)
SELECT id,oid,n,amount_minor/lesson_count+(n<=amount_minor%lesson_count)::int,
 round(amount_minor*fee_pct/100)::int/lesson_count+(n<=round(amount_minor*fee_pct/100)::int%lesson_count)::int,CASE WHEN status='scheduled' THEN 'held' ELSE 'legacy' END
 FROM existing WHERE n<=lesson_count ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS lesson_splits(
 booking_id uuid PRIMARY KEY REFERENCES lesson_funds,
 tutor_id uuid NOT NULL REFERENCES accounts, currency text NOT NULL, environment text NOT NULL,
 gross integer NOT NULL, platform_minor integer NOT NULL CHECK(platform_minor>=0), tutor_minor integer NOT NULL CHECK(tutor_minor>0),
 posted_at timestamptz NOT NULL DEFAULT now(), CHECK(gross=platform_minor+tutor_minor)
);
CREATE OR REPLACE FUNCTION settle_lessons() RETURNS void LANGUAGE plpgsql AS $$
BEGIN
 WITH done AS (
 UPDATE lesson_funds f SET state='audit',completed_at=now() FROM assessment_bookings b,package_orders o
 WHERE f.booking_id=b.id AND f.order_id=o.id AND o.status='paid' AND f.state='held' AND b.cancelled_at IS NULL
 AND b.seconds_present>=2400 AND b.intro_time+interval '1 hour'<=now() AND b.teacher_account IS NOT NULL
 RETURNING f.*)
 INSERT INTO tutor_earnings(booking_id,amount_minor,available_at)
 SELECT booking_id,gross-commission,completed_at+interval '24 hours' FROM done;
 WITH cleared AS (
 UPDATE lesson_funds f SET state='released',released_at=now()
 FROM tutor_earnings e,assessment_bookings b,package_orders o
 WHERE f.state='audit' AND e.booking_id=f.booking_id AND b.id=f.booking_id AND o.id=f.order_id
 AND e.state='review' AND e.available_at<=now() AND f.completed_at<=now()-interval '24 hours'
 AND o.status='paid' AND b.cancelled_at IS NULL AND b.seconds_present>=2400
 AND NOT EXISTS(SELECT FROM support_cases WHERE order_id=o.id AND state IN ('open','approved'))
 RETURNING f.booking_id,b.teacher_account,o.currency,o.environment,f.gross,f.commission)
 INSERT INTO lesson_splits(booking_id,tutor_id,currency,environment,gross,platform_minor,tutor_minor)
 SELECT booking_id,teacher_account,currency,environment,gross,commission,gross-commission FROM cleared;
 INSERT INTO alerts(owner_id,kind,ref) SELECT tutor_id,'credited',booking_id::text FROM lesson_splits WHERE posted_at=now() ON CONFLICT DO NOTHING;
 IF extract(isodow FROM now() AT TIME ZONE 'Asia/Riyadh')=4 THEN
  WITH ready AS (
   SELECT f.booking_id,sum(s.tutor_minor) OVER(PARTITION BY s.tutor_id,s.environment) total
   FROM lesson_funds f JOIN lesson_splits s USING(booking_id) JOIN tutor_earnings e USING(booking_id)
   WHERE e.state='approved' AND f.batch_date IS NULL AND s.currency='SAR')
  UPDATE lesson_funds f SET batch_date=(now() AT TIME ZONE 'Asia/Riyadh')::date FROM ready r
   WHERE r.booking_id=f.booking_id AND r.total>=20000 AND f.batch_date IS NULL;
 END IF;
END $$;

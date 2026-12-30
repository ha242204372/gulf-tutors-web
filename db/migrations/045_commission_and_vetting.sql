-- Commission per tutor. Order of choice: the tutor's own rate, the rate of the tutor's tier, the standard rate in fee_history.
CREATE TABLE IF NOT EXISTS commission_tiers(
 code text PRIMARY KEY CHECK(code IN ('proven','top')),
 rate numeric(5,2) NOT NULL CHECK(rate>=0 AND rate<100),
 updated_by uuid REFERENCES accounts, updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO commission_tiers(code,rate) VALUES('proven',25),('top',20) ON CONFLICT DO NOTHING;
ALTER TABLE tutors ADD COLUMN IF NOT EXISTS commission_tier text REFERENCES commission_tiers,
 ADD COLUMN IF NOT EXISTS commission_rate numeric(5,2) CHECK(commission_rate>=0 AND commission_rate<100);
-- The standard rate moves from 40% to 30% for new orders. A rate an admin already chose is left alone.
INSERT INTO fee_history(rate) SELECT 30 WHERE (SELECT count(*) FROM fee_history)=1 AND EXISTS(SELECT FROM fee_history WHERE rate=40 AND actor IS NULL);

-- The rate used for each lesson. A package is bought before the tutor is known, so its order keeps the standard rate
-- and each lesson takes the rate of the tutor who teaches it.
ALTER TABLE lesson_funds ADD COLUMN IF NOT EXISTS fee_pct numeric(5,2);
UPDATE lesson_funds f SET fee_pct=o.fee_pct FROM package_orders o WHERE o.id=f.order_id AND f.fee_pct IS NULL;

CREATE OR REPLACE FUNCTION tutor_fee(teacher uuid) RETURNS numeric LANGUAGE sql STABLE AS $$
 SELECT coalesce(t.commission_rate,c.rate) FROM tutors t LEFT JOIN commission_tiers c ON c.code=t.commission_tier WHERE t.teacher_account=teacher LIMIT 1
$$;
CREATE OR REPLACE FUNCTION snapshot_fee() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 -- The plan of a chosen bid belongs to one tutor, so the tutor's rate is fixed when the order is made.
 IF NEW.offer_id IS NOT NULL THEN
  SELECT tutor_fee(tutor_id) INTO NEW.fee_pct FROM teaching_offers WHERE id=NEW.offer_id;
 ELSE
  NEW.fee_pct:=NULL;
 END IF;
 IF NEW.fee_pct IS NULL THEN SELECT rate INTO NEW.fee_pct FROM fee_history ORDER BY id DESC LIMIT 1; END IF;
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION reserve_lesson() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE o package_orders%ROWTYPE; n int; g int; pct numeric; fee int;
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
 pct:=CASE WHEN o.offer_id IS NULL THEN coalesce(tutor_fee(NEW.teacher_account),o.fee_pct) ELSE o.fee_pct END;
 fee:=round(o.amount_minor*pct/100);
 INSERT INTO lesson_funds(booking_id,order_id,position,gross,commission,fee_pct)
 VALUES(NEW.id,o.id,n,g,fee/o.lesson_count+(n<=fee%o.lesson_count)::int,pct);
 INSERT INTO alerts(owner_id,kind,ref) VALUES(NEW.account_id,'reserved',NEW.id::text) ON CONFLICT DO NOTHING;
 RETURN NEW;
END $$;

-- The four checks families see on a tutor's page. Each one shows only after an admin ticks it.
ALTER TABLE tutor_checks DROP CONSTRAINT IF EXISTS tutor_checks_kind_check;
ALTER TABLE tutor_checks ADD CONSTRAINT tutor_checks_kind_check CHECK(kind IN ('identity','degree','audit','demo','english','arabic'));
-- Tutor's permit or freelance document, as typed in the application. Seen by admins only.
ALTER TABLE tutor_applications ADD COLUMN IF NOT EXISTS permit_number varchar(60);

INSERT INTO curricula(slug,name_en,name_ar,description_en,description_ar) VALUES
 ('cbse','Indian CBSE','المنهج الهندي CBSE','CBSE classes 6 to 12, with board exam practice for classes 10 and 12.','منهج CBSE للصفوف 6 إلى 12 مع التدريب على اختبارات الصفين 10 و12.'),
 ('american','American curriculum','المنهج الأمريكي','American curriculum middle and high school subjects.','مواد المرحلتين المتوسطة والثانوية في المنهج الأمريكي.')
ON CONFLICT (slug) DO NOTHING;

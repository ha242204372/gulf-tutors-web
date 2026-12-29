-- Complete payment flow: webhook log, refunds, tutor payouts and numbered documents.
ALTER TABLE package_orders DROP CONSTRAINT IF EXISTS package_orders_status_check;
ALTER TABLE package_orders ADD CONSTRAINT package_orders_status_check CHECK(status IN ('creating','open','paid','expired','canceled','failed','refunded'));
ALTER TABLE package_orders ADD COLUMN IF NOT EXISTS payment_id text;
ALTER TABLE package_orders ADD COLUMN IF NOT EXISTS checked_at timestamptz;
-- Set when unused lessons are being refunded. No new lesson can be booked on the order after that.
ALTER TABLE package_orders ADD COLUMN IF NOT EXISTS credits_closed_at timestamptz;
ALTER TABLE course_orders ADD COLUMN IF NOT EXISTS payment_id text;
ALTER TABLE course_orders ADD COLUMN IF NOT EXISTS checked_at timestamptz;
ALTER TABLE course_orders ADD COLUMN IF NOT EXISTS paid_at timestamptz;
ALTER TABLE course_orders ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE offer_promotions ADD COLUMN IF NOT EXISTS checked_at timestamptz;
ALTER TABLE lesson_funds DROP CONSTRAINT IF EXISTS lesson_funds_state_check;
ALTER TABLE lesson_funds ADD CONSTRAINT lesson_funds_state_check CHECK(state IN ('held','audit','disputed','refund_pending','refunded','released','cancelled','legacy'));
ALTER TABLE tutor_earnings DROP CONSTRAINT IF EXISTS tutor_earnings_state_check;
ALTER TABLE tutor_earnings ADD CONSTRAINT tutor_earnings_state_check CHECK(state IN ('review','disputed','requested','approved','paid','void'));

-- Only identifiers are kept from a webhook. The payment itself is always read back from Moyasar.
CREATE TABLE IF NOT EXISTS payment_events(
 id text PRIMARY KEY, type text NOT NULL, invoice_id text, payment_id text,
 received_at timestamptz NOT NULL DEFAULT now(), handled_at timestamptz
);
CREATE INDEX IF NOT EXISTS payment_events_waiting ON payment_events(received_at) WHERE handled_at IS NULL;

CREATE TABLE IF NOT EXISTS refunds(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 package_order uuid REFERENCES package_orders, course_order uuid REFERENCES course_orders,
 booking_id uuid REFERENCES assessment_bookings, case_id uuid REFERENCES support_cases,
 environment text NOT NULL CHECK(environment IN ('test','live')), currency text NOT NULL,
 amount_minor integer NOT NULL CHECK(amount_minor>0), reason text NOT NULL,
 status text NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','processing','succeeded','failed')),
 method text NOT NULL DEFAULT 'moyasar' CHECK(method IN ('moyasar','bank','dashboard')),
 invoice_id text, payment_id text, refunded_before integer, reference text, failure text,
 created_by uuid REFERENCES accounts, created_at timestamptz NOT NULL DEFAULT now(),
 started_at timestamptz, finished_at timestamptz,
 CHECK(num_nonnulls(package_order,course_order)=1)
);
CREATE INDEX IF NOT EXISTS refunds_package ON refunds(package_order);
CREATE INDEX IF NOT EXISTS refunds_course ON refunds(course_order);
CREATE UNIQUE INDEX IF NOT EXISTS one_lesson_refund ON refunds(booking_id) WHERE booking_id IS NOT NULL;
-- Moyasar refunds carry no idempotency key, so one payment never has two refunds in flight.
CREATE UNIQUE INDEX IF NOT EXISTS one_refund_in_flight ON refunds(invoice_id) WHERE status='processing';
-- A decided case no longer blocks a later request for lessons that were cancelled afterwards.
DROP INDEX IF EXISTS refund_hold;
CREATE UNIQUE INDEX IF NOT EXISTS refund_hold ON support_cases(order_id) WHERE order_id IS NOT NULL AND state='open';

CREATE TABLE IF NOT EXISTS payout_accounts(
 tutor_id uuid PRIMARY KEY REFERENCES accounts ON DELETE CASCADE,
 name text NOT NULL, iban text NOT NULL, city text NOT NULL, mobile text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS payouts(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tutor_id uuid NOT NULL REFERENCES accounts,
 environment text NOT NULL CHECK(environment IN ('test','live')), currency text NOT NULL,
 amount_minor integer NOT NULL CHECK(amount_minor>0), lessons integer NOT NULL,
 state text NOT NULL DEFAULT 'requested' CHECK(state IN ('requested','processing','paid','failed','rejected')),
 method text CHECK(method IN ('moyasar','bank')),
 -- Bank details as they were at the request, so a later edit cannot redirect it.
 name text, iban text, city text, mobile text,
 -- Sent to Moyasar as given_id. Repeating a request with it returns the same payout.
 attempt uuid, reference text, failure text,
 requested_at timestamptz NOT NULL DEFAULT now(), decided_by uuid REFERENCES accounts,
 started_at timestamptz, paid_at timestamptz, checked_at timestamptz
);
CREATE INDEX IF NOT EXISTS payouts_tutor ON payouts(tutor_id,requested_at);
ALTER TABLE tutor_earnings ADD COLUMN IF NOT EXISTS payout_id uuid REFERENCES payouts;
CREATE INDEX IF NOT EXISTS earnings_payout ON tutor_earnings(payout_id);

CREATE TABLE IF NOT EXISTS payment_documents(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), environment text NOT NULL, number integer NOT NULL,
 kind text NOT NULL CHECK(kind IN ('receipt','refund')), order_id uuid NOT NULL, refund_id uuid UNIQUE REFERENCES refunds,
 owner_id uuid NOT NULL REFERENCES accounts, label text NOT NULL,
 amount_minor integer NOT NULL, vat_minor integer NOT NULL DEFAULT 0, vat_rate numeric(5,2), currency text NOT NULL,
 seller text NOT NULL, vat_number text, issued_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(environment,number)
);
CREATE UNIQUE INDEX IF NOT EXISTS one_receipt ON payment_documents(order_id) WHERE kind='receipt';
CREATE INDEX IF NOT EXISTS documents_owner ON payment_documents(owner_id);

-- Unbooked lessons of an order in minor units, less what was already refunded for them.
CREATE OR REPLACE FUNCTION unused_minor(p_order uuid) RETURNS integer LANGUAGE sql STABLE AS $$
 SELECT greatest(0,coalesce((SELECT sum(o.amount_minor/o.lesson_count+(i<=o.amount_minor%o.lesson_count)::int)
   FROM generate_series(1,o.lesson_count) i
   WHERE NOT EXISTS(SELECT FROM lesson_funds f WHERE f.order_id=o.id AND f.position=i AND f.state<>'cancelled')),0)
  -coalesce((SELECT sum(r.amount_minor) FROM refunds r WHERE r.package_order=o.id AND r.booking_id IS NULL),0))::int
 FROM package_orders o WHERE o.id=p_order AND o.status='paid'
$$;

CREATE OR REPLACE FUNCTION issue_document(p_kind text,p_order uuid,p_refund uuid,p_owner uuid,p_env text,p_label text,
 p_amount integer,p_currency text,p_seller text,p_vat text,p_rate numeric) RETURNS void LANGUAGE plpgsql AS $$
DECLARE taxed boolean:=p_vat IS NOT NULL AND p_currency='SAR';
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('payment_documents'));
 IF EXISTS(SELECT FROM payment_documents WHERE CASE WHEN p_refund IS NULL THEN order_id=p_order AND kind='receipt' ELSE refund_id=p_refund END) THEN RETURN; END IF;
 INSERT INTO payment_documents(environment,number,kind,order_id,refund_id,owner_id,label,amount_minor,vat_minor,vat_rate,currency,seller,vat_number)
 SELECT p_env,coalesce(max(number),0)+1,p_kind,p_order,p_refund,p_owner,p_label,p_amount,
  CASE WHEN taxed THEN round(p_amount*p_rate/(100+p_rate)) ELSE 0 END,CASE WHEN taxed THEN p_rate END,p_currency,p_seller,CASE WHEN taxed THEN p_vat END
 FROM payment_documents WHERE environment=p_env;
END $$;

CREATE OR REPLACE FUNCTION mark_package_paid(p_order uuid,p_payment text,p_seller text,p_vat text,p_rate numeric) RETURNS text LANGUAGE plpgsql AS $$
DECLARE o package_orders%ROWTYPE; l text;
BEGIN
 SELECT * INTO STRICT o FROM package_orders WHERE id=p_order FOR UPDATE;
 IF o.status IN ('paid','refunded') THEN RETURN o.status; END IF;
 SELECT coalesce(o.agreed_label,(SELECT name_en FROM packages WHERE id=o.package_id)) INTO l;
 BEGIN
  UPDATE package_orders SET status='paid',paid_at=now(),payment_id=p_payment WHERE id=p_order;
 EXCEPTION WHEN unique_violation THEN
  -- The same tutor plan was already paid through another order: send this payment back.
  IF NOT EXISTS(SELECT FROM refunds WHERE package_order=p_order) THEN
   INSERT INTO refunds(package_order,environment,currency,amount_minor,reason,invoice_id)
   VALUES(p_order,o.environment,o.currency,o.amount_minor,'Duplicate payment for the same plan',o.invoice_id);
  END IF;
  RETURN o.status;
 END;
 INSERT INTO package_receipts(order_id,amount_minor,currency,package_name) VALUES(p_order,o.amount_minor,o.currency,l) ON CONFLICT DO NOTHING;
 PERFORM issue_document('receipt',p_order,NULL,o.account_id,o.environment,l,o.amount_minor,o.currency,p_seller,p_vat,p_rate);
 INSERT INTO alerts(owner_id,kind,ref) VALUES(o.account_id,'paid',p_order::text) ON CONFLICT DO NOTHING;
 RETURN 'paid';
END $$;

CREATE OR REPLACE FUNCTION finish_refund(p_refund uuid,p_seller text,p_vat text,p_rate numeric) RETURNS void LANGUAGE plpgsql AS $$
DECLARE r refunds%ROWTYPE; total int; price int; owner uuid; l text;
BEGIN
 SELECT * INTO STRICT r FROM refunds WHERE id=p_refund FOR UPDATE;
 IF r.status='succeeded' THEN RETURN; END IF;
 IF r.package_order IS NOT NULL THEN
  SELECT o.amount_minor,o.account_id,coalesce(o.agreed_label,(SELECT name_en FROM packages WHERE id=o.package_id)) INTO price,owner,l
  FROM package_orders o WHERE o.id=r.package_order FOR UPDATE;
 ELSE
  SELECT o.amount_halalas,o.owner_id,(SELECT c.title FROM course_batches b JOIN courses c ON c.id=b.course_id WHERE b.id=o.batch_id) INTO price,owner,l
  FROM course_orders o WHERE o.id=r.course_order FOR UPDATE;
 END IF;
 UPDATE refunds SET status='succeeded',finished_at=now(),failure=NULL WHERE id=p_refund;
 SELECT sum(amount_minor) INTO total FROM refunds WHERE status='succeeded' AND (package_order=r.package_order OR course_order=r.course_order);
 IF total>=price THEN
  UPDATE package_orders SET status='refunded',credits_closed_at=coalesce(credits_closed_at,now()) WHERE id=r.package_order;
  UPDATE course_orders SET status='refunded',needs_review=false WHERE id=r.course_order;
 END IF;
 UPDATE lesson_funds SET state='refunded' WHERE booking_id=r.booking_id AND state='refund_pending';
 PERFORM issue_document('refund',coalesce(r.package_order,r.course_order),r.id,owner,r.environment,l,r.amount_minor,r.currency,p_seller,p_vat,p_rate);
 INSERT INTO alerts(owner_id,kind,ref) VALUES(owner,'refunded',r.id::text) ON CONFLICT DO NOTHING;
END $$;

-- As before, except: a decided refund no longer blocks lessons that were taught, and transfers are tracked
-- in payouts instead of a weekly batch date.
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
 AND NOT EXISTS(SELECT FROM support_cases WHERE order_id=o.id AND state='open')
 RETURNING f.booking_id,b.teacher_account,o.currency,o.environment,f.gross,f.commission)
 INSERT INTO lesson_splits(booking_id,tutor_id,currency,environment,gross,platform_minor,tutor_minor)
 SELECT booking_id,teacher_account,currency,environment,gross,commission,gross-commission FROM cleared;
 INSERT INTO alerts(owner_id,kind,ref) SELECT tutor_id,'credited',booking_id::text FROM lesson_splits WHERE posted_at=now() ON CONFLICT DO NOTHING;
END $$;

-- Existing records. Nothing here sends money: earlier approvals become "failed" refunds, which an admin
-- either retries or marks as already returned by bank.
UPDATE package_orders SET credits_closed_at=now() WHERE credits_closed_at IS NULL AND id IN (SELECT order_id FROM support_cases WHERE state='approved');
INSERT INTO refunds(package_order,case_id,environment,currency,amount_minor,reason,status,invoice_id,failure,created_by)
 SELECT o.id,s.id,o.environment,o.currency,unused_minor(o.id),'Approved support request','failed',o.invoice_id,'Approved before refunds were automatic. Check whether it was already returned.',s.agent
 FROM support_cases s JOIN package_orders o ON o.id=s.order_id WHERE s.state='approved' AND unused_minor(o.id)>0;
INSERT INTO refunds(package_order,booking_id,environment,currency,amount_minor,reason,status,invoice_id,failure,created_by)
 SELECT o.id,f.booking_id,o.environment,o.currency,f.gross,coalesce(f.issue,'Lesson dispute'),'failed',o.invoice_id,'Approved before refunds were automatic. Check whether it was already returned.',f.resolved_by
 FROM lesson_funds f JOIN package_orders o ON o.id=f.order_id WHERE f.state='refund_pending' ON CONFLICT DO NOTHING;
WITH open AS (
 SELECT e.booking_id,b.teacher_account,o.environment,o.currency,e.amount_minor FROM tutor_earnings e
 JOIN assessment_bookings b ON b.id=e.booking_id JOIN package_orders o ON o.id=b.order_id
 WHERE e.state IN ('requested','approved') AND e.payout_id IS NULL AND b.teacher_account IS NOT NULL
),made AS (
 INSERT INTO payouts(tutor_id,environment,currency,amount_minor,lessons)
 SELECT teacher_account,environment,currency,sum(amount_minor),count(*) FROM open GROUP BY 1,2,3 RETURNING *
)
UPDATE tutor_earnings e SET payout_id=m.id,state='requested' FROM open o JOIN made m ON m.tutor_id=o.teacher_account AND m.environment=o.environment AND m.currency=o.currency
 WHERE e.booking_id=o.booking_id;
INSERT INTO payment_documents(environment,number,kind,order_id,owner_id,label,amount_minor,currency,seller,issued_at)
 SELECT o.environment,row_number() OVER(PARTITION BY o.environment ORDER BY r.issued_at,o.id),'receipt',o.id,o.account_id,r.package_name,r.amount_minor,r.currency,'Vizprolms',r.issued_at
 FROM package_receipts r JOIN package_orders o ON o.id=r.order_id ON CONFLICT DO NOTHING;

-- Same as 040, except: when the student misses a paid lesson the tutor came to, the tutor earns it too,
-- after the same 24-hour review.
CREATE OR REPLACE FUNCTION settle_lessons() RETURNS void LANGUAGE plpgsql AS $$
BEGIN
 WITH done AS (
 UPDATE lesson_funds f SET state='audit',completed_at=now() FROM assessment_bookings b,package_orders o
 WHERE f.booking_id=b.id AND f.order_id=o.id AND o.status='paid' AND f.state='held' AND b.cancelled_at IS NULL
 AND (b.seconds_present>=2400 OR b.no_show='student') AND b.intro_time+interval '1 hour'<=now() AND b.teacher_account IS NOT NULL
 RETURNING f.*)
 INSERT INTO tutor_earnings(booking_id,amount_minor,available_at)
 SELECT booking_id,gross-commission,completed_at+interval '24 hours' FROM done;
 WITH cleared AS (
 UPDATE lesson_funds f SET state='released',released_at=now()
 FROM tutor_earnings e,assessment_bookings b,package_orders o
 WHERE f.state='audit' AND e.booking_id=f.booking_id AND b.id=f.booking_id AND o.id=f.order_id
 AND e.state='review' AND e.available_at<=now() AND f.completed_at<=now()-interval '24 hours'
 AND o.status='paid' AND b.cancelled_at IS NULL AND (b.seconds_present>=2400 OR b.no_show='student')
 AND NOT EXISTS(SELECT FROM support_cases WHERE order_id=o.id AND state='open')
 RETURNING f.booking_id,b.teacher_account,o.currency,o.environment,f.gross,f.commission)
 INSERT INTO lesson_splits(booking_id,tutor_id,currency,environment,gross,platform_minor,tutor_minor)
 SELECT booking_id,teacher_account,currency,environment,gross,commission,gross-commission FROM cleared;
 INSERT INTO alerts(owner_id,kind,ref) SELECT tutor_id,'credited',booking_id::text FROM lesson_splits WHERE posted_at=now() ON CONFLICT DO NOTHING;
END $$;

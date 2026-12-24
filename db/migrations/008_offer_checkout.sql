ALTER TABLE package_orders ALTER COLUMN package_id DROP NOT NULL,
 ADD COLUMN IF NOT EXISTS offer_id uuid REFERENCES teaching_offers,
 ADD COLUMN IF NOT EXISTS agreed_label text;
DO $$ BEGIN
 IF NOT EXISTS(SELECT FROM pg_constraint WHERE conrelid='package_orders'::regclass AND conname='single_product') THEN
 ALTER TABLE package_orders ADD CONSTRAINT single_product CHECK(num_nonnulls(package_id,offer_id)=1);
 END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS one_offer_purchase ON package_orders(offer_id,environment) WHERE status IN ('creating','open','paid');
CREATE OR REPLACE VIEW matched_plans AS
 SELECT f.id,f.plan,f.amount,f.tutor_id,r.owner_id,r.sessions,r.currency,r.grade,r.curriculum,r.subject,t.slug,t.full_name,
 (t.is_verified AND t.is_active AND a.status='accepted' AND r.grade=ANY(t.grades)
 AND EXISTS(SELECT FROM tutor_curricula tc JOIN curricula cu ON cu.id=tc.curriculum_id WHERE tc.tutor_id=t.id AND cu.slug=r.curriculum)) AS ready
 FROM teaching_offers f JOIN learning_requests r ON r.id=f.request_id
 JOIN assessment_bookings b ON b.offer_id=f.id AND b.account_id=r.owner_id AND b.teacher_account=f.tutor_id
 JOIN tutor_applications a ON a.id=f.application_id AND a.account_id=f.tutor_id
 LEFT JOIN tutors t ON t.application_id=a.id AND t.teacher_account=f.tutor_id
 WHERE f.shortlisted AND r.state='matched';

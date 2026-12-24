-- Indexes on foreign-key and lookup columns used by per-request queries.
-- Safe to re-run. Plain CREATE INDEX locks writes on large tables; on production
-- data run these CONCURRENTLY outside a transaction instead.
CREATE INDEX IF NOT EXISTS idx_tutor_applications_account ON tutor_applications (account_id);
CREATE INDEX IF NOT EXISTS idx_sessions_account ON sessions (account_id);
CREATE INDEX IF NOT EXISTS idx_learning_requests_owner ON learning_requests (owner_id);
CREATE INDEX IF NOT EXISTS idx_teaching_offers_tutor ON teaching_offers (tutor_id);
CREATE INDEX IF NOT EXISTS idx_lesson_messages_sender ON lesson_messages (sender);
CREATE INDEX IF NOT EXISTS idx_package_orders_package ON package_orders (package_id);
CREATE INDEX IF NOT EXISTS idx_wa_queue_owner ON wa_queue (owner_id);
CREATE INDEX IF NOT EXISTS idx_report_outbox_owner ON report_outbox (owner_id);
CREATE INDEX IF NOT EXISTS idx_booking_changes_booking ON booking_changes (booking_id);

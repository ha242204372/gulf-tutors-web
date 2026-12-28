-- Freelancer-style award: the tutor gets 36 hours to accept an award. Accepting creates the booking;
-- the other offers on the request are then marked not selected.
ALTER TABLE teaching_offers ADD COLUMN IF NOT EXISTS awarded_at timestamptz;
ALTER TABLE teaching_offers ADD COLUMN IF NOT EXISTS accept_by timestamptz;
ALTER TABLE teaching_offers ADD COLUMN IF NOT EXISTS accepted_at timestamptz;
ALTER TABLE teaching_offers ADD COLUMN IF NOT EXISTS declined_at timestamptz;
ALTER TABLE teaching_offers ADD COLUMN IF NOT EXISTS not_selected_at timestamptz;

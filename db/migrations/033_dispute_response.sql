ALTER TABLE demo_milestone_holds ADD COLUMN IF NOT EXISTS response_due timestamptz;
ALTER TABLE demo_milestone_holds ADD COLUMN IF NOT EXISTS tutor_response text;
ALTER TABLE demo_milestone_holds ADD COLUMN IF NOT EXISTS responded_at timestamptz;

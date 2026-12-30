-- A parent can ask the team for a phone call. The advisor then writes the request for the parent, who still chooses the tutor.
-- The phone number, the parent's note and the team's note are never sent to tutors.
CREATE TABLE IF NOT EXISTS call_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id uuid NOT NULL REFERENCES accounts ON DELETE CASCADE,
 phone varchar(16) NOT NULL,
 best_time text NOT NULL CHECK(best_time IN ('any','morning','afternoon','evening')),
 note text CHECK(length(note)<=300),
 state text NOT NULL DEFAULT 'waiting' CHECK(state IN ('waiting','done','closed','cancelled')),
 tries integer NOT NULL DEFAULT 0,
 last_try timestamptz,
 team_note text CHECK(length(team_note)<=300),
 request_id uuid REFERENCES learning_requests ON DELETE SET NULL,
 handled_by uuid REFERENCES accounts ON DELETE SET NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 ended_at timestamptz
);
-- One waiting call per parent. Asking again changes it.
CREATE UNIQUE INDEX IF NOT EXISTS one_waiting_call ON call_requests(owner_id) WHERE state='waiting';
-- The advisor who wrote the request, when the parent did not write it.
ALTER TABLE learning_requests ADD COLUMN IF NOT EXISTS written_by uuid REFERENCES accounts ON DELETE SET NULL;

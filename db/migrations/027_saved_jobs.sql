CREATE TABLE IF NOT EXISTS saved_jobs(
 tutor_id uuid REFERENCES accounts ON DELETE CASCADE,
 request_id uuid REFERENCES learning_requests ON DELETE CASCADE,
 saved_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(tutor_id,request_id)
);

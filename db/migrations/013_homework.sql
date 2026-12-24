CREATE TABLE IF NOT EXISTS homework (
 booking_id uuid PRIMARY KEY REFERENCES assessment_bookings,
 task varchar(600) NOT NULL,
 due_date date NOT NULL,
 answer varchar(600),
 submitted_at timestamptz,
 score smallint CHECK(score BETWEEN 0 AND 100),
 feedback varchar(600),
 graded_at timestamptz,
 CHECK((answer IS NULL)=(submitted_at IS NULL)),
 CHECK((score IS NULL)=(feedback IS NULL) AND (score IS NULL)=(graded_at IS NULL)),
 CHECK(score IS NULL OR answer IS NOT NULL)
);

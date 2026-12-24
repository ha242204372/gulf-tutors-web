ALTER TABLE learning_requests
 ADD COLUMN IF NOT EXISTS target_grade varchar(5),
 ADD COLUMN IF NOT EXISTS exam_date date;

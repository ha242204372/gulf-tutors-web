ALTER TABLE accounts ADD COLUMN IF NOT EXISTS display_name varchar(48),
 ADD COLUMN IF NOT EXISTS avatar text CHECK(length(avatar)<=80000);

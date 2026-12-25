-- Accounts created or reset by an admin get a temporary password and must choose their own at next sign-in.
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS must_change_password boolean NOT NULL DEFAULT false;

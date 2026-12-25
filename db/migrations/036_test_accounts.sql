-- Test accounts can be entered by an admin for testing. Impersonated sessions record who entered them.
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS test_account boolean NOT NULL DEFAULT false;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS impersonator_id uuid REFERENCES accounts;

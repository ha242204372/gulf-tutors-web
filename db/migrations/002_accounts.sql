CREATE TABLE IF NOT EXISTS accounts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text UNIQUE NOT NULL,
 password_hash text NOT NULL, role text CHECK(role IN ('parent','tutor','admin')) NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (
 digest text PRIMARY KEY, account_id uuid NOT NULL REFERENCES accounts ON DELETE CASCADE,
 expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires_at);
ALTER TABLE assessment_bookings ADD COLUMN IF NOT EXISTS account_id uuid REFERENCES accounts;
ALTER TABLE tutor_applications ADD COLUMN IF NOT EXISTS account_id uuid REFERENCES accounts;
CREATE TABLE IF NOT EXISTS review_log (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, admin_id uuid NOT NULL REFERENCES accounts,
 entity text NOT NULL, item uuid NOT NULL, status text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS package_orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), account_id uuid NOT NULL REFERENCES accounts,
 package_id uuid NOT NULL REFERENCES packages, amount_minor integer NOT NULL CHECK(amount_minor>0),
 currency text NOT NULL CHECK(currency IN ('SAR','AED')),
 status text NOT NULL DEFAULT 'creating' CHECK(status IN ('creating','open','paid','expired','canceled','failed')),
 invoice_id text UNIQUE, checkout_url text, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS one_pending_invoice ON package_orders(account_id,package_id,currency) WHERE status IN ('creating','open');

CREATE TABLE IF NOT EXISTS fee_history(
 id bigserial PRIMARY KEY, rate numeric(5,2) NOT NULL CHECK(rate>=0 AND rate<100),
 actor uuid REFERENCES accounts, created_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO fee_history(rate) SELECT 40 WHERE NOT EXISTS(SELECT FROM fee_history);
ALTER TABLE package_orders ADD COLUMN IF NOT EXISTS fee_pct numeric(5,2) NOT NULL DEFAULT 40;
CREATE OR REPLACE FUNCTION snapshot_fee() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 SELECT rate INTO NEW.fee_pct FROM fee_history ORDER BY id DESC LIMIT 1;
 RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER order_fee BEFORE INSERT ON package_orders FOR EACH ROW EXECUTE FUNCTION snapshot_fee();
CREATE TABLE IF NOT EXISTS support_cases(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid NOT NULL REFERENCES accounts,
 order_id uuid REFERENCES package_orders, body text NOT NULL, reply text,
 state text NOT NULL DEFAULT 'open' CHECK(state IN ('open','resolved','approved','declined')),
 created_at timestamptz NOT NULL DEFAULT now(), decided_at timestamptz, agent uuid REFERENCES accounts
);
CREATE UNIQUE INDEX IF NOT EXISTS refund_hold ON support_cases(order_id) WHERE order_id IS NOT NULL AND state IN ('open','approved');
CREATE INDEX IF NOT EXISTS support_owner ON support_cases(owner_id,created_at);

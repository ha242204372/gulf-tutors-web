-- Facts that only the owner can confirm. Empty means the public pages say nothing about them.
ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS pay_methods text[] NOT NULL DEFAULT '{}'
 CHECK (pay_methods <@ ARRAY['mada','visa','mastercard','amex','applepay','samsungpay','stcpay']);
ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS cr_number text;
ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS nelc_number text;
ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS mohre_number text;

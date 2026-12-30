-- Navy and white, aqua, and one bright colour: coral for everyone now, with electric lime as another choice.
ALTER TABLE site_settings DROP CONSTRAINT IF EXISTS site_settings_palette_check;
ALTER TABLE site_settings ADD CONSTRAINT site_settings_palette_check
 CHECK(palette IN ('coral','lime','orange','gold','lavender','rose','sky'));
ALTER TABLE site_settings ALTER COLUMN palette SET DEFAULT 'coral';
UPDATE site_settings SET palette='coral',updated_at=now();

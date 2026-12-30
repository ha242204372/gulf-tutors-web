-- One row of site-wide choices made by an admin. The palette names match src/palettes.css.
CREATE TABLE IF NOT EXISTS site_settings(
 id boolean PRIMARY KEY DEFAULT true CHECK(id),
 palette text NOT NULL DEFAULT 'sky' CHECK(palette IN ('coral','orange','gold','lavender','rose','sky')),
 updated_by uuid REFERENCES accounts ON DELETE SET NULL,
 updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO site_settings DEFAULT VALUES ON CONFLICT DO NOTHING;

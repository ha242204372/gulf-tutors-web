-- Portable PostgreSQL schema for Gulf Tutors.
-- Safe to re-run: objects are created only when missing.
-- Requires PostgreSQL 13+ (gen_random_uuid via pgcrypto).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS schema_migrations (
  id TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS curricula (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  description_en TEXT,
  description_ar TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tutors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  full_name_ar TEXT,
  origin_country TEXT NOT NULL,
  origin_country_ar TEXT,
  gender TEXT NOT NULL,
  languages TEXT[] NOT NULL DEFAULT '{}',
  bio_en TEXT,
  bio_ar TEXT,
  exam_highlight_en TEXT,
  exam_highlight_ar TEXT,
  years_experience INTEGER NOT NULL DEFAULT 0,
  monthly_price_aed NUMERIC(10, 2) NOT NULL,
  monthly_price_sar NUMERIC(10, 2) NOT NULL,
  grades TEXT[] NOT NULL DEFAULT '{}',
  initials TEXT,
  accent TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT tutors_gender_check CHECK (gender IN ('female', 'male')),
  CONSTRAINT tutors_years_experience_check CHECK (years_experience >= 0),
  CONSTRAINT tutors_price_aed_check CHECK (monthly_price_aed >= 0),
  CONSTRAINT tutors_price_sar_check CHECK (monthly_price_sar >= 0)
);

CREATE TABLE IF NOT EXISTS tutor_curricula (
  tutor_id UUID NOT NULL REFERENCES tutors (id) ON DELETE CASCADE,
  curriculum_id UUID NOT NULL REFERENCES curricula (id) ON DELETE CASCADE,
  subjects TEXT[] NOT NULL DEFAULT '{}',
  PRIMARY KEY (tutor_id, curriculum_id)
);

CREATE TABLE IF NOT EXISTS packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  sessions_per_month INTEGER,
  price_aed NUMERIC(10, 2) NOT NULL,
  price_sar NUMERIC(10, 2) NOT NULL,
  billing_cycle TEXT NOT NULL DEFAULT 'monthly',
  badge_en TEXT,
  badge_ar TEXT,
  features_en JSONB NOT NULL DEFAULT '[]'::jsonb,
  features_ar JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT packages_sessions_check CHECK (sessions_per_month IS NULL OR sessions_per_month > 0),
  CONSTRAINT packages_price_aed_check CHECK (price_aed >= 0),
  CONSTRAINT packages_price_sar_check CHECK (price_sar >= 0),
  CONSTRAINT packages_billing_cycle_check CHECK (billing_cycle IN ('monthly', 'exam_season'))
);

CREATE TABLE IF NOT EXISTS assessment_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_id UUID REFERENCES tutors (id) ON DELETE SET NULL,
  parent_name TEXT NOT NULL,
  parent_whatsapp TEXT,
  parent_email TEXT,
  student_grade TEXT NOT NULL,
  curriculum_slug TEXT NOT NULL,
  preferred_gender TEXT NOT NULL DEFAULT 'any',
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT assessment_bookings_contact_check CHECK (
    (parent_whatsapp IS NOT NULL AND length(trim(parent_whatsapp)) > 0)
    OR (parent_email IS NOT NULL AND length(trim(parent_email)) > 0)
  ),
  CONSTRAINT assessment_bookings_gender_check CHECK (preferred_gender IN ('any', 'female', 'male')),
  CONSTRAINT assessment_bookings_status_check CHECK (status IN ('pending', 'contacted', 'scheduled', 'closed'))
);

CREATE TABLE IF NOT EXISTS tutor_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  country TEXT NOT NULL,
  gender TEXT NOT NULL,
  curricula TEXT[] NOT NULL DEFAULT '{}',
  subjects TEXT[] NOT NULL DEFAULT '{}',
  qualifications TEXT NOT NULL,
  years_experience INTEGER NOT NULL DEFAULT 0,
  demo_availability TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT tutor_applications_gender_check CHECK (gender IN ('female', 'male')),
  CONSTRAINT tutor_applications_years_check CHECK (years_experience >= 0),
  CONSTRAINT tutor_applications_status_check CHECK (status IN ('pending', 'reviewing', 'accepted', 'rejected'))
);

CREATE INDEX IF NOT EXISTS idx_tutors_gender ON tutors (gender);
CREATE INDEX IF NOT EXISTS idx_tutors_active_verified ON tutors (is_active, is_verified);
CREATE INDEX IF NOT EXISTS idx_tutor_curricula_curriculum ON tutor_curricula (curriculum_id);
CREATE INDEX IF NOT EXISTS idx_packages_sort ON packages (sort_order, slug);
CREATE INDEX IF NOT EXISTS idx_assessment_bookings_status ON assessment_bookings (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_assessment_bookings_tutor ON assessment_bookings (tutor_id);
CREATE INDEX IF NOT EXISTS idx_tutor_applications_status ON tutor_applications (status, created_at DESC);

INSERT INTO schema_migrations (id)
VALUES ('001_initial_schema')
ON CONFLICT (id) DO NOTHING;

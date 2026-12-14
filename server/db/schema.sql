-- Karnataka CivicConnect - Production PostgreSQL + PostGIS Schema
-- Supports full 6-tier Karnataka geographical hierarchy:
-- District -> Taluk -> Hobli -> Village/City -> Gram Panchayat/Municipality -> Ward

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  phone VARCHAR(20),
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('citizen', 'officer', 'admin')),
  preferred_language VARCHAR(5) NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'kn')),
  department_id VARCHAR(40),
  district_id VARCHAR(40),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS districts (
  id VARCHAR(40) PRIMARY KEY,
  name_en VARCHAR(100) NOT NULL,
  name_kn VARCHAR(120) NOT NULL,
  region VARCHAR(60) NOT NULL,
  hq_name VARCHAR(100) NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  geom GEOGRAPHY(Point, 4326) NOT NULL,
  population INTEGER DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX IF NOT EXISTS idx_districts_geom ON districts USING GIST (geom);

CREATE TABLE IF NOT EXISTS departments (
  id VARCHAR(40) PRIMARY KEY,
  code VARCHAR(20) UNIQUE NOT NULL,
  name_en VARCHAR(140) NOT NULL,
  name_kn VARCHAR(180) NOT NULL,
  description_en TEXT NOT NULL,
  description_kn TEXT NOT NULL,
  category VARCHAR(40) NOT NULL,
  sla_hours INTEGER NOT NULL DEFAULT 72,
  helpline VARCHAR(40),
  icon VARCHAR(40) NOT NULL,
  accent_color VARCHAR(20) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tracking_id VARCHAR(32) UNIQUE NOT NULL,
  citizen_id UUID REFERENCES users(id) ON DELETE SET NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(80) NOT NULL,
  department_id VARCHAR(40) NOT NULL REFERENCES departments(id),
  priority VARCHAR(20) NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Critical')),
  status VARCHAR(30) NOT NULL DEFAULT 'Submitted' CHECK (
    status IN ('Submitted', 'Verified', 'Assigned', 'In Progress', 'Resolved', 'Citizen Verified', 'Reopened')
  ),
  area_type VARCHAR(16) NOT NULL CHECK (area_type IN ('rural', 'urban')),
  district_id VARCHAR(40) NOT NULL REFERENCES districts(id),
  taluk VARCHAR(100) NOT NULL,
  hobli VARCHAR(100) NOT NULL,
  locality_name VARCHAR(120) NOT NULL, -- Village or City
  local_body VARCHAR(140) NOT NULL,    -- Gram Panchayat or Municipality/Corporation
  ward VARCHAR(80) NOT NULL,
  address_landmark TEXT,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  geom GEOGRAPHY(Point, 4326) NOT NULL,
  ai_classification JSONB,
  ai_image_analysis JSONB,
  duplicate_of_id UUID REFERENCES complaints(id),
  assigned_officer_id UUID REFERENCES users(id),
  field_worker_name VARCHAR(120),
  field_worker_phone VARCHAR(20),
  resolution_notes TEXT,
  citizen_rating INTEGER CHECK (citizen_rating BETWEEN 1 AND 5),
  citizen_feedback TEXT,
  reopen_reason TEXT,
  is_escalated BOOLEAN NOT NULL DEFAULT FALSE,
  escalated_reason TEXT,
  sla_deadline TIMESTAMPTZ NOT NULL,
  resolved_at TIMESTAMPTZ,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_complaints_geom ON complaints USING GIST (geom);
CREATE INDEX IF NOT EXISTS idx_complaints_district ON complaints(district_id);
CREATE INDEX IF NOT EXISTS idx_complaints_department ON complaints(department_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);

CREATE TABLE IF NOT EXISTS complaint_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  uploaded_by UUID REFERENCES users(id),
  media_stage VARCHAR(20) NOT NULL CHECK (media_stage IN ('evidence', 'before', 'after')),
  media_type VARCHAR(20) NOT NULL CHECK (media_type IN ('image', 'video')),
  file_path TEXT NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(80) NOT NULL,
  size_bytes INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS complaint_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  from_status VARCHAR(30),
  to_status VARCHAR(30) NOT NULL,
  changed_by UUID REFERENCES users(id),
  remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_en VARCHAR(180) NOT NULL,
  title_kn VARCHAR(220) NOT NULL,
  department_id VARCHAR(40) NOT NULL REFERENCES departments(id),
  district_id VARCHAR(40) NOT NULL REFERENCES districts(id),
  locality_name VARCHAR(120) NOT NULL,
  area_type VARCHAR(16) NOT NULL CHECK (area_type IN ('rural', 'urban')),
  budget_lakhs NUMERIC(10,2) NOT NULL,
  completion_date DATE NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  geom GEOGRAPHY(Point, 4326) NOT NULL,
  summary_en TEXT NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  complaint_id UUID REFERENCES complaints(id) ON DELETE CASCADE,
  title VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES users(id),
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(40) NOT NULL,
  entity_id VARCHAR(80) NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

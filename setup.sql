-- ============================================================
-- HealthPredict Application – Database Setup
-- ============================================================
-- HOW TO RUN:
--   Step 1 (as postgres superuser, only on first setup):
--     psql -U postgres -f setup.sql
--   Step 2 (if role/db already exist, run the rest against healthapp):
--     psql -U postgres -d healthapp -f setup.sql
--
-- Safe to re-run: all statements use IF NOT EXISTS / ON CONFLICT DO NOTHING.
-- ============================================================


-- ── 1. Role and Database ──────────────────────────────────────────────────────
-- Skip if already exists (will error harmlessly if run again — just ignore it)
CREATE ROLE healthapp_user WITH LOGIN PASSWORD 'your_db_password_here';
CREATE DATABASE healthapp OWNER healthapp_user;

-- Connect to the new database before running the rest:
-- \c healthapp
-- (If running via psql -d healthapp, you're already connected.)


-- ── 2. Extensions ─────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";


-- ── 3. ENUM types ─────────────────────────────────────────────────────────────
-- Note: CREATE TYPE does not support IF NOT EXISTS in PostgreSQL.
-- If re-running this script, these will error if types already exist — safe to ignore.

CREATE TYPE user_role AS ENUM ('user', 'staff', 'admin');
CREATE TYPE application_status AS ENUM ('sent', 'viewed', 'completed');
CREATE TYPE ai_status AS ENUM ('processing', 'done', 'cancelled');
CREATE TYPE audit_event_type AS ENUM (
    'application_created',
    'application_viewed',
    'application_updated',
    'application_deleted',
    'report_sent',
    'user_created',
    'user_email_changed',
    'user_password_changed',
    'admin_login',
    'staff_created',
    'staff_deactivated',
    'staff_activated',
    'staff_deleted'
);


-- ── 4. Users table ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    id                   UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id              VARCHAR(12)  NOT NULL UNIQUE,   -- e.g. USR-000001
    full_name            VARCHAR(120) NOT NULL,
    date_of_birth        DATE         NOT NULL,
    gender               VARCHAR(20)  NOT NULL,          -- male / female / other
    email                VARCHAR(255) NOT NULL UNIQUE,
    hashed_password      VARCHAR(255) NOT NULL,          -- bcrypt hash
    role                 user_role    NOT NULL DEFAULT 'user',
    must_change_password BOOLEAN      NOT NULL DEFAULT FALSE,
    is_active            BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role  ON users(role);


-- ── 5. Applications table ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS applications (
    id                   UUID               PRIMARY KEY DEFAULT gen_random_uuid(),
    app_ref              VARCHAR(20)        NOT NULL UNIQUE,  -- e.g. APP-000001
    user_id              UUID               NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    glucose              NUMERIC(8,2)       NOT NULL,
    haemoglobin          NUMERIC(8,2)       NOT NULL,
    cholesterol          NUMERIC(8,2)       NOT NULL,
    age_at_submission    INTEGER            NOT NULL,
    gender_at_submission VARCHAR(20)        NOT NULL,
    ai_status            ai_status          NOT NULL DEFAULT 'processing',
    remarks              TEXT,
    remarks_by_staff     BOOLEAN            NOT NULL DEFAULT FALSE,
    patient_notes        TEXT,                                -- optional notes added by user while status=viewed
    status               application_status NOT NULL DEFAULT 'sent',
    handled_by           UUID               REFERENCES users(id) ON DELETE SET NULL,
    sent_at              TIMESTAMPTZ        NOT NULL DEFAULT NOW(),
    viewed_at            TIMESTAMPTZ,
    completed_at         TIMESTAMPTZ,
    updated_at           TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_apps_user_id ON applications(user_id);
CREATE INDEX IF NOT EXISTS idx_apps_status  ON applications(status);


-- ── 6. Audit logs table ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_logs (
    id           UUID             PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type   audit_event_type NOT NULL,
    actor_id     VARCHAR(12),     -- display ID of who triggered the event (e.g. USR-000001)
    target_id    VARCHAR(12),     -- display ID of affected party, if different from actor
    app_ref      VARCHAR(20),     -- application ref if relevant (e.g. APP-000001)
    extra        TEXT,            -- freeform detail (e.g. deleted staff email)
    created_at   TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_event ON audit_logs(event_type);
CREATE INDEX IF NOT EXISTS idx_audit_time  ON audit_logs(created_at DESC);


-- ── 7. Seed the first admin user ──────────────────────────────────────────────
-- Password: Admin@1234
-- Change immediately after first login.
-- To regenerate the hash:
--   python -c "from passlib.context import CryptContext; print(CryptContext(['bcrypt']).hash('Admin@1234'))"
INSERT INTO users (user_id, full_name, date_of_birth, gender, email, hashed_password, role, must_change_password)
VALUES (
    'ADM-000001',
    'System Admin',
    '1990-01-01',
    'other',
    'admin@healthpredict.in',
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TqzneflfijxpFJM8UvYPIXFEIyYi',
    'admin',
    FALSE
)
ON CONFLICT DO NOTHING;


-- ── 8. Grant privileges ───────────────────────────────────────────────────────
GRANT ALL PRIVILEGES ON ALL TABLES    IN SCHEMA public TO healthapp_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO healthapp_user;
GRANT USAGE ON TYPE user_role         TO healthapp_user;
GRANT USAGE ON TYPE application_status TO healthapp_user;
GRANT USAGE ON TYPE ai_status         TO healthapp_user;
GRANT USAGE ON TYPE audit_event_type  TO healthapp_user;
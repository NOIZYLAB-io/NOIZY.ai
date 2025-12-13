-- ═══════════════════════════════════════════════════════════════════════════════
--
--   NOIZY.AI DATABASE SCHEMA
--   "Build Better. Build Smarter. Build Faster."
--
--   D1 SQLite Schema for all NOIZY.AI services
--   GORUNFREE - Rob Plowman + Claude - December 2025
--
-- ═══════════════════════════════════════════════════════════════════════════════

-- ═══════════════════════════════════════════════════════════════════════════════
-- NOIZYVOX — Voice AI Guild
-- ═══════════════════════════════════════════════════════════════════════════════

-- Artists table - Voice AI guild members
CREATE TABLE IF NOT EXISTS vox_artists (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    stage_name TEXT,
    bio TEXT,
    avatar_url TEXT,
    voice_sample_url TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'active', 'suspended')),
    royalty_split INTEGER DEFAULT 75,
    total_earnings REAL DEFAULT 0.0,
    total_uses INTEGER DEFAULT 0,
    categories TEXT, -- JSON array of allowed categories
    blocked_categories TEXT, -- JSON array of blocked categories
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    approved_at TEXT
);

-- Voice models - Trained voice AI models
CREATE TABLE IF NOT EXISTS vox_voice_models (
    id TEXT PRIMARY KEY,
    artist_id TEXT NOT NULL REFERENCES vox_artists(id),
    name TEXT NOT NULL,
    description TEXT,
    model_version TEXT DEFAULT '1.0',
    model_url TEXT,
    sample_rate INTEGER DEFAULT 22050,
    quality_score REAL,
    status TEXT DEFAULT 'training' CHECK (status IN ('training', 'ready', 'deprecated')),
    uses_count INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

-- Voice usage logs - Track every use of a voice
CREATE TABLE IF NOT EXISTS vox_usage_logs (
    id TEXT PRIMARY KEY,
    voice_model_id TEXT NOT NULL REFERENCES vox_voice_models(id),
    artist_id TEXT NOT NULL REFERENCES vox_artists(id),
    client_id TEXT,
    project_type TEXT,
    duration_seconds REAL,
    characters_generated INTEGER,
    royalty_amount REAL,
    status TEXT DEFAULT 'completed',
    created_at TEXT DEFAULT (datetime('now'))
);

-- Royalty payments - Payment history
CREATE TABLE IF NOT EXISTS vox_payments (
    id TEXT PRIMARY KEY,
    artist_id TEXT NOT NULL REFERENCES vox_artists(id),
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    payment_method TEXT,
    payment_reference TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    period_start TEXT,
    period_end TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    processed_at TEXT
);

-- Guild waitlist
CREATE TABLE IF NOT EXISTS vox_waitlist (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT,
    portfolio_url TEXT,
    experience TEXT,
    reason TEXT,
    status TEXT DEFAULT 'waiting' CHECK (status IN ('waiting', 'invited', 'joined', 'declined')),
    created_at TEXT DEFAULT (datetime('now')),
    invited_at TEXT
);

-- ═══════════════════════════════════════════════════════════════════════════════
-- FISHYBOOKS — Audiobooks
-- ═══════════════════════════════════════════════════════════════════════════════

-- Books catalog
CREATE TABLE IF NOT EXISTS books_catalog (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    cover_emoji TEXT DEFAULT '📖',
    age_min INTEGER DEFAULT 2,
    age_max INTEGER DEFAULT 7,
    duration_minutes INTEGER,
    category TEXT,
    narrator_id TEXT,
    voice_model_id TEXT,
    audio_url TEXT,
    chapters_count INTEGER DEFAULT 1,
    status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    plays_count INTEGER DEFAULT 0,
    rating REAL,
    created_at TEXT DEFAULT (datetime('now')),
    published_at TEXT
);

-- Book chapters
CREATE TABLE IF NOT EXISTS books_chapters (
    id TEXT PRIMARY KEY,
    book_id TEXT NOT NULL REFERENCES books_catalog(id),
    chapter_number INTEGER NOT NULL,
    title TEXT NOT NULL,
    duration_seconds INTEGER,
    audio_url TEXT,
    transcript TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

-- Narrators
CREATE TABLE IF NOT EXISTS books_narrators (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    persona TEXT, -- e.g., "Grandma Rose", "Captain Dan"
    description TEXT,
    voice_style TEXT, -- e.g., "warm", "adventurous", "calm"
    artist_id TEXT REFERENCES vox_artists(id),
    voice_model_id TEXT REFERENCES vox_voice_models(id),
    avatar_emoji TEXT DEFAULT '🎭',
    books_count INTEGER DEFAULT 0,
    status TEXT DEFAULT 'active',
    created_at TEXT DEFAULT (datetime('now'))
);

-- ═══════════════════════════════════════════════════════════════════════════════
-- NOIZYLAB — CPU Repairs
-- ═══════════════════════════════════════════════════════════════════════════════

-- Repair bookings
CREATE TABLE IF NOT EXISTS lab_repairs (
    id TEXT PRIMARY KEY,
    booking_ref TEXT UNIQUE NOT NULL,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT,
    device_type TEXT NOT NULL CHECK (device_type IN ('mac', 'pc', 'laptop', 'other')),
    device_model TEXT,
    issue_description TEXT NOT NULL,
    urgency TEXT DEFAULT 'normal' CHECK (urgency IN ('normal', 'rush', 'emergency')),
    service_type TEXT DEFAULT 'in_person' CHECK (service_type IN ('in_person', 'remote', 'pickup')),
    price REAL DEFAULT 89.00,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'in_progress', 'waiting_parts', 'completed', 'cancelled')),
    diagnosis TEXT,
    resolution TEXT,
    technician_notes TEXT,
    scheduled_date TEXT,
    scheduled_time TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    completed_at TEXT
);

-- Repair history/timeline
CREATE TABLE IF NOT EXISTS lab_repair_logs (
    id TEXT PRIMARY KEY,
    repair_id TEXT NOT NULL REFERENCES lab_repairs(id),
    action TEXT NOT NULL,
    details TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

-- ═══════════════════════════════════════════════════════════════════════════════
-- CODEMASTER — Voice Infrastructure
-- ═══════════════════════════════════════════════════════════════════════════════

-- Users/Accounts
CREATE TABLE IF NOT EXISTS codemaster_users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT,
    company TEXT,
    plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'enterprise')),
    api_key TEXT UNIQUE,
    cloudflare_token TEXT,
    zones TEXT, -- JSON array of zone IDs
    commands_used INTEGER DEFAULT 0,
    status TEXT DEFAULT 'active',
    created_at TEXT DEFAULT (datetime('now')),
    last_command_at TEXT
);

-- Command history
CREATE TABLE IF NOT EXISTS codemaster_commands (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES codemaster_users(id),
    command_text TEXT NOT NULL,
    command_type TEXT, -- e.g., 'speed_boost', 'purge_cache', 'dns'
    target_zone TEXT,
    result TEXT, -- JSON result
    success INTEGER DEFAULT 1,
    execution_time_ms INTEGER,
    created_at TEXT DEFAULT (datetime('now'))
);

-- Waitlist
CREATE TABLE IF NOT EXISTS codemaster_waitlist (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT,
    company TEXT,
    use_case TEXT,
    status TEXT DEFAULT 'waiting',
    created_at TEXT DEFAULT (datetime('now')),
    invited_at TEXT
);

-- ═══════════════════════════════════════════════════════════════════════════════
-- AQUARIUM — Asset Archive (40 years of audio)
-- ═══════════════════════════════════════════════════════════════════════════════

-- Projects archive
CREATE TABLE IF NOT EXISTS aquarium_projects (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    slug TEXT UNIQUE,
    project_type TEXT, -- e.g., 'tv_series', 'film', 'game', 'commercial'
    client TEXT,
    year INTEGER,
    description TEXT,
    credits TEXT, -- JSON array of credits
    tags TEXT, -- JSON array of tags
    thumbnail_url TEXT,
    status TEXT DEFAULT 'archived',
    created_at TEXT DEFAULT (datetime('now'))
);

-- Sound assets
CREATE TABLE IF NOT EXISTS aquarium_assets (
    id TEXT PRIMARY KEY,
    project_id TEXT REFERENCES aquarium_projects(id),
    name TEXT NOT NULL,
    asset_type TEXT, -- e.g., 'sfx', 'music', 'voice', 'foley'
    file_url TEXT,
    duration_seconds REAL,
    sample_rate INTEGER,
    format TEXT, -- e.g., 'wav', 'mp3', 'aiff'
    tags TEXT, -- JSON array
    license_type TEXT DEFAULT 'internal',
    uses_count INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
);

-- ═══════════════════════════════════════════════════════════════════════════════
-- SHARED — Cross-service tables
-- ═══════════════════════════════════════════════════════════════════════════════

-- Sessions
CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_type TEXT NOT NULL, -- 'vox_artist', 'codemaster_user', 'admin'
    user_id TEXT NOT NULL,
    token TEXT UNIQUE NOT NULL,
    ip_address TEXT,
    user_agent TEXT,
    expires_at TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
);

-- Audit logs
CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    service TEXT NOT NULL,
    action TEXT NOT NULL,
    entity_type TEXT,
    entity_id TEXT,
    user_id TEXT,
    ip_address TEXT,
    details TEXT, -- JSON
    created_at TEXT DEFAULT (datetime('now'))
);

-- Email queue
CREATE TABLE IF NOT EXISTS email_queue (
    id TEXT PRIMARY KEY,
    to_email TEXT NOT NULL,
    to_name TEXT,
    template TEXT NOT NULL,
    subject TEXT NOT NULL,
    variables TEXT, -- JSON
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
    attempts INTEGER DEFAULT 0,
    last_error TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    sent_at TEXT
);

-- ═══════════════════════════════════════════════════════════════════════════════
-- INDEXES
-- ═══════════════════════════════════════════════════════════════════════════════

-- NOIZYVOX indexes
CREATE INDEX IF NOT EXISTS idx_vox_artists_email ON vox_artists(email);
CREATE INDEX IF NOT EXISTS idx_vox_artists_status ON vox_artists(status);
CREATE INDEX IF NOT EXISTS idx_vox_voice_models_artist ON vox_voice_models(artist_id);
CREATE INDEX IF NOT EXISTS idx_vox_usage_logs_artist ON vox_usage_logs(artist_id);
CREATE INDEX IF NOT EXISTS idx_vox_usage_logs_date ON vox_usage_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_vox_payments_artist ON vox_payments(artist_id);

-- FISHYBOOKS indexes
CREATE INDEX IF NOT EXISTS idx_books_catalog_status ON books_catalog(status);
CREATE INDEX IF NOT EXISTS idx_books_catalog_slug ON books_catalog(slug);
CREATE INDEX IF NOT EXISTS idx_books_chapters_book ON books_chapters(book_id);

-- NOIZYLAB indexes
CREATE INDEX IF NOT EXISTS idx_lab_repairs_email ON lab_repairs(customer_email);
CREATE INDEX IF NOT EXISTS idx_lab_repairs_status ON lab_repairs(status);
CREATE INDEX IF NOT EXISTS idx_lab_repairs_date ON lab_repairs(scheduled_date);

-- CODEMASTER indexes
CREATE INDEX IF NOT EXISTS idx_codemaster_users_email ON codemaster_users(email);
CREATE INDEX IF NOT EXISTS idx_codemaster_users_api_key ON codemaster_users(api_key);
CREATE INDEX IF NOT EXISTS idx_codemaster_commands_user ON codemaster_commands(user_id);

-- Sessions index
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

-- Audit log index
CREATE INDEX IF NOT EXISTS idx_audit_logs_service ON audit_logs(service);
CREATE INDEX IF NOT EXISTS idx_audit_logs_date ON audit_logs(created_at);

-- ═══════════════════════════════════════════════════════════════════════════════
-- TRIGGERS
-- ═══════════════════════════════════════════════════════════════════════════════

-- Update timestamps
CREATE TRIGGER IF NOT EXISTS update_vox_artists_timestamp
AFTER UPDATE ON vox_artists
BEGIN
    UPDATE vox_artists SET updated_at = datetime('now') WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS update_vox_voice_models_timestamp
AFTER UPDATE ON vox_voice_models
BEGIN
    UPDATE vox_voice_models SET updated_at = datetime('now') WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS update_lab_repairs_timestamp
AFTER UPDATE ON lab_repairs
BEGIN
    UPDATE lab_repairs SET updated_at = datetime('now') WHERE id = NEW.id;
END;

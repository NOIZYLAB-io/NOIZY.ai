-- ═══════════════════════════════════════════════════════════════════════════════
--
--   NOIZY.AI GALAXY — D1 Database Schemas
--   "Where Data Lives and Breathes"
--
--   This file contains all table definitions for the NOIZY.AI platform.
--   Run these migrations against your D1 databases.
--
--   GORUNFREE - Rob Plowman + Claude - December 2025
--
-- ═══════════════════════════════════════════════════════════════════════════════

-- ═══════════════════════════════════════════════════════════════════════════════
-- DB_REPAIRS (noizylab-repairs) — NOIZYLAB Repair Bookings
-- ═══════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS repairs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    -- Customer Information
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT,

    -- Device Information
    device_type TEXT NOT NULL CHECK (device_type IN ('mac', 'pc', 'laptop', 'desktop', 'other')),
    device_brand TEXT,
    device_model TEXT,

    -- Repair Details
    issue_description TEXT NOT NULL,
    issue_category TEXT CHECK (issue_category IN ('hardware', 'software', 'performance', 'virus', 'data', 'other')),

    -- Service Options
    service_type TEXT NOT NULL DEFAULT 'standard' CHECK (service_type IN ('standard', 'remote', 'priority')),
    price_cents INTEGER NOT NULL DEFAULT 8900, -- $89 in cents

    -- Booking Status
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled')),

    -- Scheduling
    preferred_date TEXT,
    preferred_time TEXT,
    scheduled_at TEXT,
    completed_at TEXT,

    -- Internal Notes
    technician_notes TEXT,
    internal_notes TEXT,

    -- Timestamps
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Indexes for repairs
CREATE INDEX IF NOT EXISTS idx_repairs_email ON repairs(customer_email);
CREATE INDEX IF NOT EXISTS idx_repairs_status ON repairs(status);
CREATE INDEX IF NOT EXISTS idx_repairs_created ON repairs(created_at);

-- ═══════════════════════════════════════════════════════════════════════════════
-- DB_MEMORY (agent-memory) — NOIZYVOX Artist & User Data
-- ═══════════════════════════════════════════════════════════════════════════════

-- Artists Table
CREATE TABLE IF NOT EXISTS artists (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    -- Identity
    email TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    legal_name TEXT,

    -- Profile
    bio TEXT,
    avatar_url TEXT,
    website_url TEXT,

    -- Voice Information
    voice_style TEXT, -- 'warm', 'professional', 'playful', etc.
    voice_categories TEXT, -- JSON array: ["narration", "character", "commercial"]
    voice_sample_url TEXT,
    voice_model_id TEXT, -- Reference to AI model

    -- Settings
    allow_ai_training INTEGER DEFAULT 1,
    allow_commercial INTEGER DEFAULT 1,
    blocked_categories TEXT, -- JSON array of categories they don't want

    -- Revenue & Stats
    revenue_split INTEGER DEFAULT 75, -- Artist's percentage (default 75%)
    total_earnings_cents INTEGER DEFAULT 0,
    total_uses INTEGER DEFAULT 0,

    -- Status
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'active', 'suspended', 'inactive')),
    verified_at TEXT,

    -- Timestamps
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Indexes for artists
CREATE INDEX IF NOT EXISTS idx_artists_email ON artists(email);
CREATE INDEX IF NOT EXISTS idx_artists_status ON artists(status);
CREATE INDEX IF NOT EXISTS idx_artists_style ON artists(voice_style);

-- Voice Usage Tracking
CREATE TABLE IF NOT EXISTS voice_usage (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    artist_id INTEGER NOT NULL REFERENCES artists(id),

    -- Usage Details
    usage_type TEXT NOT NULL, -- 'narration', 'character', 'commercial', etc.
    client_id TEXT, -- Who used the voice
    project_name TEXT,

    -- Revenue
    revenue_cents INTEGER NOT NULL DEFAULT 0,
    artist_share_cents INTEGER NOT NULL DEFAULT 0,
    platform_share_cents INTEGER NOT NULL DEFAULT 0,

    -- Metadata
    duration_seconds INTEGER,
    character_count INTEGER,

    -- Status
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processed', 'paid', 'disputed')),
    paid_at TEXT,

    -- Timestamps
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Indexes for voice_usage
CREATE INDEX IF NOT EXISTS idx_voice_usage_artist ON voice_usage(artist_id);
CREATE INDEX IF NOT EXISTS idx_voice_usage_status ON voice_usage(status);
CREATE INDEX IF NOT EXISTS idx_voice_usage_created ON voice_usage(created_at);

-- Waitlist & Signups (General)
CREATE TABLE IF NOT EXISTS signups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    -- Contact
    email TEXT UNIQUE NOT NULL,
    name TEXT,

    -- Source
    source TEXT NOT NULL, -- 'vox', 'codemaster', 'books', 'lab', 'portal'
    referrer TEXT,

    -- Interest
    interest_type TEXT, -- 'artist', 'listener', 'developer', 'customer'
    notes TEXT,

    -- Status
    status TEXT NOT NULL DEFAULT 'subscribed' CHECK (status IN ('subscribed', 'unsubscribed', 'converted')),
    converted_at TEXT,

    -- Timestamps
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Indexes for signups
CREATE INDEX IF NOT EXISTS idx_signups_email ON signups(email);
CREATE INDEX IF NOT EXISTS idx_signups_source ON signups(source);
CREATE INDEX IF NOT EXISTS idx_signups_status ON signups(status);

-- ═══════════════════════════════════════════════════════════════════════════════
-- DB_AQUARIUM (aquarium-archive) — Fish Music Asset Library
-- ═══════════════════════════════════════════════════════════════════════════════

-- Audio Assets
CREATE TABLE IF NOT EXISTS audio_assets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    -- Identity
    title TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,

    -- Classification
    category TEXT NOT NULL, -- 'music', 'sfx', 'ambience', 'voice'
    subcategory TEXT,
    tags TEXT, -- JSON array

    -- Audio Properties
    duration_seconds REAL,
    sample_rate INTEGER,
    bit_depth INTEGER,
    channels INTEGER,
    format TEXT, -- 'mp3', 'wav', 'flac'
    file_size_bytes INTEGER,

    -- Storage
    storage_url TEXT NOT NULL,
    preview_url TEXT,
    waveform_url TEXT,

    -- Metadata
    description TEXT,
    composer TEXT,
    performer TEXT,
    year_created INTEGER,

    -- Credits (Fish Music legacy)
    production TEXT, -- 'Ed Edd n Eddy', 'Dragon Tales', etc.
    episode TEXT,
    usage_notes TEXT,

    -- Licensing
    license_type TEXT DEFAULT 'internal',
    usage_allowed TEXT, -- JSON array of allowed uses

    -- Stats
    play_count INTEGER DEFAULT 0,
    download_count INTEGER DEFAULT 0,

    -- Status
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived', 'hidden')),

    -- Timestamps
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Indexes for audio_assets
CREATE INDEX IF NOT EXISTS idx_audio_assets_slug ON audio_assets(slug);
CREATE INDEX IF NOT EXISTS idx_audio_assets_category ON audio_assets(category);
CREATE INDEX IF NOT EXISTS idx_audio_assets_production ON audio_assets(production);
CREATE INDEX IF NOT EXISTS idx_audio_assets_status ON audio_assets(status);

-- Full-text search for audio assets
CREATE VIRTUAL TABLE IF NOT EXISTS audio_assets_fts USING fts5(
    title,
    description,
    tags,
    production,
    content='audio_assets',
    content_rowid='id'
);

-- Playlists / Collections
CREATE TABLE IF NOT EXISTS playlists (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    -- Identity
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,

    -- Classification
    playlist_type TEXT DEFAULT 'general', -- 'general', 'product', 'mood', 'theme'
    product TEXT, -- 'fishybooks', 'noizyvox', 'codemaster', etc.

    -- Cover
    cover_url TEXT,
    color_theme TEXT, -- Hex color

    -- Status
    is_public INTEGER DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active',

    -- Timestamps
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Playlist Items (join table)
CREATE TABLE IF NOT EXISTS playlist_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    playlist_id INTEGER NOT NULL REFERENCES playlists(id) ON DELETE CASCADE,
    asset_id INTEGER NOT NULL REFERENCES audio_assets(id) ON DELETE CASCADE,
    position INTEGER NOT NULL DEFAULT 0,

    UNIQUE(playlist_id, asset_id)
);

-- Indexes for playlists
CREATE INDEX IF NOT EXISTS idx_playlists_slug ON playlists(slug);
CREATE INDEX IF NOT EXISTS idx_playlist_items_playlist ON playlist_items(playlist_id);

-- ═══════════════════════════════════════════════════════════════════════════════
-- COMMON TABLES (Used across services)
-- ═══════════════════════════════════════════════════════════════════════════════

-- API Request Logs (for analytics)
CREATE TABLE IF NOT EXISTS api_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    -- Request Info
    service TEXT NOT NULL,
    method TEXT NOT NULL,
    path TEXT NOT NULL,

    -- Client Info
    client_ip TEXT,
    user_agent TEXT,
    referer TEXT,

    -- Response
    status_code INTEGER NOT NULL,
    response_time_ms INTEGER,

    -- Error Info
    error_message TEXT,

    -- Timestamps
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Index for api_logs
CREATE INDEX IF NOT EXISTS idx_api_logs_service ON api_logs(service);
CREATE INDEX IF NOT EXISTS idx_api_logs_created ON api_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_api_logs_status ON api_logs(status_code);

-- Feature Flags
CREATE TABLE IF NOT EXISTS feature_flags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    description TEXT,
    enabled INTEGER DEFAULT 0,
    percentage INTEGER DEFAULT 100, -- For gradual rollouts
    allowed_emails TEXT, -- JSON array for beta testers
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ═══════════════════════════════════════════════════════════════════════════════
-- TRIGGERS for updated_at
-- ═══════════════════════════════════════════════════════════════════════════════

CREATE TRIGGER IF NOT EXISTS update_repairs_timestamp
    AFTER UPDATE ON repairs
    BEGIN
        UPDATE repairs SET updated_at = datetime('now') WHERE id = NEW.id;
    END;

CREATE TRIGGER IF NOT EXISTS update_artists_timestamp
    AFTER UPDATE ON artists
    BEGIN
        UPDATE artists SET updated_at = datetime('now') WHERE id = NEW.id;
    END;

CREATE TRIGGER IF NOT EXISTS update_audio_assets_timestamp
    AFTER UPDATE ON audio_assets
    BEGIN
        UPDATE audio_assets SET updated_at = datetime('now') WHERE id = NEW.id;
    END;

CREATE TRIGGER IF NOT EXISTS update_playlists_timestamp
    AFTER UPDATE ON playlists
    BEGIN
        UPDATE playlists SET updated_at = datetime('now') WHERE id = NEW.id;
    END;

CREATE TRIGGER IF NOT EXISTS update_feature_flags_timestamp
    AFTER UPDATE ON feature_flags
    BEGIN
        UPDATE feature_flags SET updated_at = datetime('now') WHERE id = NEW.id;
    END;

-- ═══════════════════════════════════════════════════════════════════════════════
-- SEED DATA (Optional)
-- ═══════════════════════════════════════════════════════════════════════════════

-- Insert default feature flags
INSERT OR IGNORE INTO feature_flags (name, description, enabled) VALUES
    ('voice_ai', 'Enable NOIZYVOX voice synthesis', 1),
    ('books_narration', 'Enable FISHYBOOKS narration feature', 1),
    ('codemaster_execute', 'Allow CODEMASTER to execute real commands', 0),
    ('lab_booking', 'Enable NOIZYLAB repair booking', 1),
    ('admin_api', 'Enable Admin API access', 1);

-- ═══════════════════════════════════════════════════════════════════════════════
-- END OF SCHEMA
-- ═══════════════════════════════════════════════════════════════════════════════

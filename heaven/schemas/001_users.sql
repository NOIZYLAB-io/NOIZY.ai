-- ═══════════════════════════════════════════════════════════════════════════════
-- NOIZY.AI — Users Database Schema (DB_USERS)
-- Core user accounts, profiles, and authentication
-- ═══════════════════════════════════════════════════════════════════════════════

-- Users table - core account data
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    email TEXT UNIQUE NOT NULL,
    email_verified INTEGER DEFAULT 0,
    password_hash TEXT, -- NULL for OAuth-only users

    -- Profile
    username TEXT UNIQUE,
    display_name TEXT,
    avatar_url TEXT,
    bio TEXT,

    -- Contact
    phone TEXT,
    phone_verified INTEGER DEFAULT 0,

    -- Status
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'deleted', 'pending')),
    role TEXT DEFAULT 'user' CHECK (role IN ('user', 'artist', 'admin', 'superadmin')),

    -- Preferences
    locale TEXT DEFAULT 'en',
    timezone TEXT DEFAULT 'UTC',
    theme TEXT DEFAULT 'dark',
    sound_enabled INTEGER DEFAULT 1,

    -- Metadata
    metadata JSON DEFAULT '{}',

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    last_login_at TEXT,
    deleted_at TEXT
);

-- Indexes for users
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at);

-- OAuth accounts linked to users
CREATE TABLE IF NOT EXISTS oauth_accounts (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL CHECK (provider IN ('google', 'github', 'discord', 'twitter', 'apple')),
    provider_account_id TEXT NOT NULL,

    -- OAuth tokens (encrypted)
    access_token TEXT,
    refresh_token TEXT,
    token_expires_at TEXT,

    -- Provider profile data
    provider_email TEXT,
    provider_name TEXT,
    provider_avatar TEXT,

    -- Metadata
    scopes TEXT, -- JSON array of granted scopes
    raw_profile JSON,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),

    UNIQUE(provider, provider_account_id)
);

CREATE INDEX IF NOT EXISTS idx_oauth_user_id ON oauth_accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_oauth_provider ON oauth_accounts(provider, provider_account_id);

-- Artist profiles (extends users)
CREATE TABLE IF NOT EXISTS artist_profiles (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    -- Artist info
    stage_name TEXT NOT NULL,
    genre TEXT,
    description TEXT,

    -- Media
    banner_url TEXT,
    sample_audio_url TEXT,

    -- Voice AI specific
    voice_model_id TEXT,
    voice_sample_url TEXT,
    voice_approved INTEGER DEFAULT 0,

    -- Revenue
    payout_email TEXT,
    payout_method TEXT CHECK (payout_method IN ('stripe', 'paypal', 'bank')),
    payout_details JSON,
    total_earnings REAL DEFAULT 0,
    pending_payout REAL DEFAULT 0,

    -- Stats
    total_uses INTEGER DEFAULT 0,
    rating REAL DEFAULT 0,
    review_count INTEGER DEFAULT 0,

    -- Status
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'suspended')),
    verified INTEGER DEFAULT 0,
    featured INTEGER DEFAULT 0,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    approved_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_artist_user_id ON artist_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_artist_status ON artist_profiles(status);
CREATE INDEX IF NOT EXISTS idx_artist_featured ON artist_profiles(featured);

-- User API keys for developers
CREATE TABLE IF NOT EXISTS api_keys (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    -- Key info
    name TEXT NOT NULL,
    key_hash TEXT NOT NULL, -- Hashed API key
    key_prefix TEXT NOT NULL, -- First 8 chars for identification

    -- Permissions
    scopes TEXT DEFAULT '[]', -- JSON array of allowed scopes
    rate_limit INTEGER DEFAULT 1000, -- Requests per hour

    -- Usage
    last_used_at TEXT,
    use_count INTEGER DEFAULT 0,

    -- Status
    active INTEGER DEFAULT 1,
    expires_at TEXT,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    revoked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_api_keys_user_id ON api_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_prefix ON api_keys(key_prefix);

-- Password reset tokens
CREATE TABLE IF NOT EXISTS password_resets (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    used INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_password_resets_user ON password_resets(user_id);
CREATE INDEX IF NOT EXISTS idx_password_resets_expires ON password_resets(expires_at);

-- Email verification tokens
CREATE TABLE IF NOT EXISTS email_verifications (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    token_hash TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    verified INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_email_verify_user ON email_verifications(user_id);
CREATE INDEX IF NOT EXISTS idx_email_verify_email ON email_verifications(email);

-- User preferences
CREATE TABLE IF NOT EXISTS user_preferences (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,

    -- Notification preferences
    email_marketing INTEGER DEFAULT 1,
    email_updates INTEGER DEFAULT 1,
    email_security INTEGER DEFAULT 1,
    push_enabled INTEGER DEFAULT 1,
    sms_enabled INTEGER DEFAULT 0,

    -- AI preferences
    preferred_agent TEXT DEFAULT 'nova',
    voice_speed REAL DEFAULT 1.0,
    voice_pitch REAL DEFAULT 1.0,
    auto_play_audio INTEGER DEFAULT 1,

    -- Privacy
    profile_public INTEGER DEFAULT 1,
    show_activity INTEGER DEFAULT 1,
    allow_analytics INTEGER DEFAULT 1,

    -- Custom settings
    custom_settings JSON DEFAULT '{}',

    updated_at TEXT DEFAULT (datetime('now'))
);

-- User activity log (for security auditing)
CREATE TABLE IF NOT EXISTS user_activity_log (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,

    -- Activity details
    action TEXT NOT NULL,
    resource_type TEXT,
    resource_id TEXT,

    -- Context
    ip_address TEXT,
    user_agent TEXT,
    country TEXT,
    city TEXT,

    -- Result
    success INTEGER DEFAULT 1,
    error_message TEXT,

    -- Metadata
    metadata JSON DEFAULT '{}',

    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_activity_user ON user_activity_log(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_action ON user_activity_log(action);
CREATE INDEX IF NOT EXISTS idx_activity_created ON user_activity_log(created_at);

-- ═══════════════════════════════════════════════════════════════════════════════
-- Triggers
-- ═══════════════════════════════════════════════════════════════════════════════

-- Update timestamp trigger for users
CREATE TRIGGER IF NOT EXISTS update_users_timestamp
    AFTER UPDATE ON users
    FOR EACH ROW
BEGIN
    UPDATE users SET updated_at = datetime('now') WHERE id = NEW.id;
END;

-- Update timestamp trigger for artist_profiles
CREATE TRIGGER IF NOT EXISTS update_artist_timestamp
    AFTER UPDATE ON artist_profiles
    FOR EACH ROW
BEGIN
    UPDATE artist_profiles SET updated_at = datetime('now') WHERE id = NEW.id;
END;

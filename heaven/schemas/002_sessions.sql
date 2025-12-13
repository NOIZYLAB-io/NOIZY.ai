-- ═══════════════════════════════════════════════════════════════════════════════
-- NOIZY.AI — Sessions Database Schema (DB_SESSIONS)
-- User sessions, authentication state, and real-time presence
-- ═══════════════════════════════════════════════════════════════════════════════

-- Active sessions
CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL,

    -- Token info
    token_hash TEXT NOT NULL UNIQUE,
    refresh_token_hash TEXT,

    -- Session metadata
    device_id TEXT,
    device_type TEXT CHECK (device_type IN ('web', 'mobile', 'desktop', 'api', 'cli')),
    device_name TEXT,

    -- Location/context
    ip_address TEXT,
    user_agent TEXT,
    country TEXT,
    city TEXT,

    -- Status
    active INTEGER DEFAULT 1,
    last_activity_at TEXT DEFAULT (datetime('now')),

    -- Expiration
    expires_at TEXT NOT NULL,
    refresh_expires_at TEXT,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    revoked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_sessions_active ON sessions(active);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_sessions_device ON sessions(device_id);

-- User presence (online/offline status)
CREATE TABLE IF NOT EXISTS presence (
    user_id TEXT PRIMARY KEY,

    -- Status
    status TEXT DEFAULT 'offline' CHECK (status IN ('online', 'away', 'busy', 'offline')),
    custom_status TEXT,

    -- Location
    current_page TEXT,
    current_app TEXT CHECK (current_app IN ('portal', 'vox', 'books', 'lab', 'codemaster', 'lifeluv', 'admin')),

    -- Connection info
    connection_id TEXT,
    connected_at TEXT,

    -- Last seen
    last_seen_at TEXT DEFAULT (datetime('now')),
    last_action TEXT,

    -- Metadata
    metadata JSON DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS idx_presence_status ON presence(status);
CREATE INDEX IF NOT EXISTS idx_presence_app ON presence(current_app);

-- WebSocket connections
CREATE TABLE IF NOT EXISTS ws_connections (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    session_id TEXT REFERENCES sessions(id) ON DELETE CASCADE,

    -- Connection info
    connected_at TEXT DEFAULT (datetime('now')),
    last_ping_at TEXT,

    -- State
    subscriptions TEXT DEFAULT '[]', -- JSON array of channels

    -- Metadata
    ip_address TEXT,
    user_agent TEXT,

    -- Status
    active INTEGER DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_ws_user ON ws_connections(user_id);
CREATE INDEX IF NOT EXISTS idx_ws_session ON ws_connections(session_id);
CREATE INDEX IF NOT EXISTS idx_ws_active ON ws_connections(active);

-- MFA (Multi-Factor Authentication) sessions
CREATE TABLE IF NOT EXISTS mfa_sessions (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL,

    -- Challenge
    challenge_type TEXT NOT NULL CHECK (challenge_type IN ('totp', 'sms', 'email', 'webauthn')),
    challenge_code_hash TEXT, -- For SMS/email codes

    -- Status
    verified INTEGER DEFAULT 0,
    attempts INTEGER DEFAULT 0,

    -- Expiration
    expires_at TEXT NOT NULL,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    verified_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_mfa_user ON mfa_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_mfa_expires ON mfa_sessions(expires_at);

-- Login attempts (for rate limiting and security)
CREATE TABLE IF NOT EXISTS login_attempts (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- Identifier (email or username)
    identifier TEXT NOT NULL,

    -- Request info
    ip_address TEXT NOT NULL,
    user_agent TEXT,

    -- Result
    success INTEGER DEFAULT 0,
    failure_reason TEXT,

    -- Timestamp
    attempted_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_login_identifier ON login_attempts(identifier);
CREATE INDEX IF NOT EXISTS idx_login_ip ON login_attempts(ip_address);
CREATE INDEX IF NOT EXISTS idx_login_time ON login_attempts(attempted_at);

-- Trusted devices (remember this device)
CREATE TABLE IF NOT EXISTS trusted_devices (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL,

    -- Device fingerprint
    device_hash TEXT NOT NULL,
    device_name TEXT,
    device_type TEXT,

    -- Trust info
    trusted_at TEXT DEFAULT (datetime('now')),
    expires_at TEXT,

    -- Last use
    last_used_at TEXT,
    use_count INTEGER DEFAULT 0,

    -- Status
    revoked INTEGER DEFAULT 0,
    revoked_at TEXT,

    UNIQUE(user_id, device_hash)
);

CREATE INDEX IF NOT EXISTS idx_trusted_user ON trusted_devices(user_id);
CREATE INDEX IF NOT EXISTS idx_trusted_device ON trusted_devices(device_hash);

-- OAuth state tokens (for OAuth flow CSRF protection)
CREATE TABLE IF NOT EXISTS oauth_states (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- State token
    state TEXT NOT NULL UNIQUE,

    -- Flow info
    provider TEXT NOT NULL,
    redirect_uri TEXT,

    -- Optional: existing user linking
    user_id TEXT,

    -- Expiration
    expires_at TEXT NOT NULL,

    -- Status
    used INTEGER DEFAULT 0,

    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_oauth_state ON oauth_states(state);
CREATE INDEX IF NOT EXISTS idx_oauth_expires ON oauth_states(expires_at);

-- Session permissions cache
CREATE TABLE IF NOT EXISTS session_permissions (
    session_id TEXT PRIMARY KEY REFERENCES sessions(id) ON DELETE CASCADE,

    -- Cached permissions
    permissions TEXT DEFAULT '[]', -- JSON array
    roles TEXT DEFAULT '[]', -- JSON array

    -- Cache info
    cached_at TEXT DEFAULT (datetime('now')),
    expires_at TEXT
);

-- Active conversations (for AI chat sessions)
CREATE TABLE IF NOT EXISTS active_conversations (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL,
    session_id TEXT REFERENCES sessions(id) ON DELETE CASCADE,

    -- Conversation info
    agent_id TEXT NOT NULL,
    title TEXT,

    -- State
    context JSON DEFAULT '{}',
    message_count INTEGER DEFAULT 0,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    last_message_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_convo_user ON active_conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_convo_session ON active_conversations(session_id);
CREATE INDEX IF NOT EXISTS idx_convo_agent ON active_conversations(agent_id);

-- ═══════════════════════════════════════════════════════════════════════════════
-- Cleanup Views
-- ═══════════════════════════════════════════════════════════════════════════════

-- Expired sessions to clean up
CREATE VIEW IF NOT EXISTS expired_sessions AS
SELECT id, user_id, expires_at
FROM sessions
WHERE expires_at < datetime('now')
   OR revoked_at IS NOT NULL;

-- Stale connections (no ping in 5 minutes)
CREATE VIEW IF NOT EXISTS stale_connections AS
SELECT id, user_id, last_ping_at
FROM ws_connections
WHERE last_ping_at < datetime('now', '-5 minutes')
  AND active = 1;

-- ═══════════════════════════════════════════════════════════════════════════════
-- Triggers
-- ═══════════════════════════════════════════════════════════════════════════════

-- Update conversation timestamp on activity
CREATE TRIGGER IF NOT EXISTS update_conversation_timestamp
    AFTER UPDATE ON active_conversations
    FOR EACH ROW
BEGIN
    UPDATE active_conversations SET updated_at = datetime('now') WHERE id = NEW.id;
END;

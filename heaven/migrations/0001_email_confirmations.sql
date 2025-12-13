-- ═══════════════════════════════════════════════════════════════════════════════
-- NOIZY.AI GALAXY - Email Confirmation Schema
-- Part of HEAVEN — The NOIZY.AI Galaxy
-- GORUNFREE - Rob Plowman + Claude - December 2025
-- ═══════════════════════════════════════════════════════════════════════════════

-- Users table (shared across all NOIZY.AI services)
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    email_verified INTEGER DEFAULT 0,
    name TEXT,
    source TEXT NOT NULL,  -- 'vox', 'codemaster', 'lab', 'books', 'portal'
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    metadata TEXT  -- JSON blob for service-specific data
);

-- Email confirmation tokens
CREATE TABLE IF NOT EXISTS email_confirmations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    token TEXT UNIQUE NOT NULL,
    email TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    confirmed_at TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Email log (for tracking sent emails)
CREATE TABLE IF NOT EXISTS email_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    email TEXT NOT NULL,
    email_type TEXT NOT NULL,  -- 'confirmation', 'welcome', 'booking', 'notification'
    subject TEXT,
    status TEXT DEFAULT 'sent',  -- 'sent', 'delivered', 'failed', 'bounced'
    sent_at TEXT DEFAULT (datetime('now')),
    metadata TEXT  -- JSON blob for additional data
);

-- NOIZYVOX Artists (Voice AI Guild members)
CREATE TABLE IF NOT EXISTS vox_artists (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER UNIQUE NOT NULL,
    stage_name TEXT,
    voice_categories TEXT,  -- JSON array: ['narration', 'character', 'commercial']
    bio TEXT,
    status TEXT DEFAULT 'pending',  -- 'pending', 'active', 'suspended'
    revenue_split INTEGER DEFAULT 75,  -- Artist percentage
    total_earnings REAL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- CODEMASTER Waitlist
CREATE TABLE IF NOT EXISTS codemaster_waitlist (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER UNIQUE NOT NULL,
    priority INTEGER DEFAULT 0,  -- Higher = earlier access
    use_case TEXT,
    accessibility_needs TEXT,
    notified_at TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- NOIZYLAB Bookings (CPU Repair Service)
CREATE TABLE IF NOT EXISTS lab_bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    email TEXT NOT NULL,
    name TEXT NOT NULL,
    phone TEXT,
    device_type TEXT,  -- 'mac', 'pc', 'laptop', 'other'
    issue_description TEXT,
    preferred_date TEXT,
    status TEXT DEFAULT 'pending',  -- 'pending', 'confirmed', 'in_progress', 'completed', 'cancelled'
    price REAL DEFAULT 89.00,
    booking_code TEXT UNIQUE,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_source ON users(source);
CREATE INDEX IF NOT EXISTS idx_confirmations_token ON email_confirmations(token);
CREATE INDEX IF NOT EXISTS idx_confirmations_expires ON email_confirmations(expires_at);
CREATE INDEX IF NOT EXISTS idx_email_log_user ON email_log(user_id);
CREATE INDEX IF NOT EXISTS idx_vox_status ON vox_artists(status);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON lab_bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_code ON lab_bookings(booking_code);

-- ═══════════════════════════════════════════════════════════════════════════════════════════════
-- NOIZY.AI DATABASE SCHEMA
-- Initial migration - Creates all tables for Email, Repairs, and Newsletter systems
--
-- Run with: wrangler d1 execute DB --file=./schema/001_initial.sql
--
-- GORUNFREE - Rob Plowman + Claude - December 2025
-- ═══════════════════════════════════════════════════════════════════════════════════════════════

-- ═══════════════════════════════════════════════════════════════════════════════════════════════
-- REPAIRS SYSTEM
-- ═══════════════════════════════════════════════════════════════════════════════════════════════

-- Main repairs table
CREATE TABLE IF NOT EXISTS repairs (
    id TEXT PRIMARY KEY,                           -- REP-XXXXX format
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT DEFAULT '',
    device_type TEXT NOT NULL,                     -- MacBook Pro, Desktop PC, etc.
    issue TEXT NOT NULL,                           -- Customer description of problem
    diagnosis TEXT DEFAULT '',                     -- Tech diagnosis notes
    repair_notes TEXT DEFAULT '',                  -- Internal repair notes
    status TEXT NOT NULL DEFAULT 'new',            -- new, diagnosed, quoted, approved, in_progress, waiting_parts, testing, complete, delivered, cancelled
    price INTEGER NOT NULL DEFAULT 89,             -- Price in dollars
    urgency TEXT NOT NULL DEFAULT 'normal',        -- normal, rush
    source TEXT NOT NULL DEFAULT 'web',            -- web, email, phone, walk-in
    contact_preference TEXT DEFAULT 'email',       -- email, phone, text
    payment_status TEXT DEFAULT 'pending',         -- pending, paid, refunded
    stripe_session_id TEXT DEFAULT '',             -- Stripe checkout session ID
    technician TEXT DEFAULT '',                    -- Assigned technician
    notes TEXT DEFAULT '',                         -- Additional notes from customer
    created_at TEXT NOT NULL,
    updated_at TEXT DEFAULT ''
);

-- Indexes for repairs
CREATE INDEX IF NOT EXISTS idx_repairs_status ON repairs(status);
CREATE INDEX IF NOT EXISTS idx_repairs_email ON repairs(customer_email);
CREATE INDEX IF NOT EXISTS idx_repairs_created ON repairs(created_at);
CREATE INDEX IF NOT EXISTS idx_repairs_urgency ON repairs(urgency);

-- Repair timeline events (public-facing status updates)
CREATE TABLE IF NOT EXISTS repair_timeline (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    repair_id TEXT NOT NULL,
    event_type TEXT NOT NULL,                      -- created, status_change, payment, note
    title TEXT NOT NULL,                           -- Human-readable title
    note TEXT DEFAULT '',                          -- Additional details
    created_at TEXT NOT NULL,
    FOREIGN KEY (repair_id) REFERENCES repairs(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_timeline_repair ON repair_timeline(repair_id);

-- Internal repair notes (admin-only)
CREATE TABLE IF NOT EXISTS repair_notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    repair_id TEXT NOT NULL,
    content TEXT NOT NULL,
    author TEXT DEFAULT 'Admin',
    created_at TEXT NOT NULL,
    FOREIGN KEY (repair_id) REFERENCES repairs(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_notes_repair ON repair_notes(repair_id);


-- ═══════════════════════════════════════════════════════════════════════════════════════════════
-- EMAIL SYSTEM
-- ═══════════════════════════════════════════════════════════════════════════════════════════════

-- Incoming emails log
CREATE TABLE IF NOT EXISTS emails (
    id TEXT PRIMARY KEY,                           -- EML-XXXXX format
    from_addr TEXT NOT NULL,
    to_addr TEXT NOT NULL,
    subject TEXT DEFAULT '',
    raw_content TEXT DEFAULT '',                   -- Full email body
    status TEXT DEFAULT 'received',                -- received, processed, forwarded, error, queued
    notes TEXT DEFAULT '',                         -- Processing notes
    created_at TEXT NOT NULL,
    updated_at TEXT DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_emails_from ON emails(from_addr);
CREATE INDEX IF NOT EXISTS idx_emails_to ON emails(to_addr);
CREATE INDEX IF NOT EXISTS idx_emails_status ON emails(status);
CREATE INDEX IF NOT EXISTS idx_emails_created ON emails(created_at);

-- Outgoing emails log
CREATE TABLE IF NOT EXISTS email_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    to_addr TEXT NOT NULL,
    subject TEXT NOT NULL,
    template TEXT DEFAULT '',                      -- Template name if used
    status TEXT NOT NULL DEFAULT 'sent',           -- sent, failed
    error TEXT DEFAULT '',                         -- Error message if failed
    sent_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_email_log_to ON email_log(to_addr);
CREATE INDEX IF NOT EXISTS idx_email_log_status ON email_log(status);
CREATE INDEX IF NOT EXISTS idx_email_log_sent ON email_log(sent_at);


-- ═══════════════════════════════════════════════════════════════════════════════════════════════
-- NEWSLETTER SYSTEM
-- ═══════════════════════════════════════════════════════════════════════════════════════════════

-- Newsletter subscribers
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    source TEXT DEFAULT 'web',                     -- web, email, api, import
    status TEXT DEFAULT 'active',                  -- active, unsubscribed, bounced
    subscribed_at TEXT NOT NULL,
    unsubscribed_at TEXT DEFAULT NULL
);

CREATE INDEX IF NOT EXISTS idx_subscribers_email ON newsletter_subscribers(email);
CREATE INDEX IF NOT EXISTS idx_subscribers_status ON newsletter_subscribers(status);


-- ═══════════════════════════════════════════════════════════════════════════════════════════════
-- BOOKINGS SYSTEM (for future calendar integration)
-- ═══════════════════════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY,                           -- BKG-XXXXX format
    repair_id TEXT DEFAULT '',                     -- Link to repair if applicable
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT DEFAULT '',
    booking_type TEXT NOT NULL,                    -- dropoff, pickup, consultation
    scheduled_date TEXT NOT NULL,                  -- Date of appointment
    scheduled_time TEXT NOT NULL,                  -- Time slot
    duration_minutes INTEGER DEFAULT 30,
    status TEXT DEFAULT 'pending',                 -- pending, confirmed, completed, cancelled, no_show
    notes TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_email ON bookings(customer_email);


-- ═══════════════════════════════════════════════════════════════════════════════════════════════
-- ADMIN / SETTINGS
-- ═══════════════════════════════════════════════════════════════════════════════════════════════

-- System settings (key-value store in DB as backup to KV)
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

-- Admin activity log
CREATE TABLE IF NOT EXISTS admin_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    action TEXT NOT NULL,                          -- login, repair_update, email_sent, etc.
    resource_type TEXT DEFAULT '',                 -- repairs, emails, settings
    resource_id TEXT DEFAULT '',                   -- ID of affected resource
    details TEXT DEFAULT '',                       -- JSON details
    admin_user TEXT DEFAULT 'admin',
    ip_address TEXT DEFAULT '',
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_admin_log_action ON admin_log(action);
CREATE INDEX IF NOT EXISTS idx_admin_log_created ON admin_log(created_at);


-- ═══════════════════════════════════════════════════════════════════════════════════════════════
-- SEED DATA
-- ═══════════════════════════════════════════════════════════════════════════════════════════════

-- Default settings
INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES
    ('business_name', 'NOIZYLAB', datetime('now')),
    ('business_email', 'help@noizylab.ca', datetime('now')),
    ('admin_email', 'rsplowman@icloud.com', datetime('now')),
    ('standard_price', '89', datetime('now')),
    ('rush_price', '119', datetime('now')),
    ('phone_number', '(613) 555-1234', datetime('now')),
    ('location', 'Ottawa, Ontario', datetime('now'));

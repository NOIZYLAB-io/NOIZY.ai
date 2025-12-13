-- ═══════════════════════════════════════════════════════════════════════════════
-- EMAIL COMMAND CENTER DATABASE
-- Email Routing, Templates, and Automation
-- GORUNFREE - Rob Plowman + Claude - December 2025
-- ═══════════════════════════════════════════════════════════════════════════════

-- Emails table
CREATE TABLE IF NOT EXISTS emails (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    from_addr TEXT NOT NULL,
    to_addr TEXT NOT NULL,
    subject TEXT,
    body TEXT,
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'sent', 'failed', 'bounced', 'received')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Templates table
CREATE TABLE IF NOT EXISTS templates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    variables TEXT -- JSON array of variable names like ["name", "date", "amount"]
);

-- Routing rules table
CREATE TABLE IF NOT EXISTS routing_rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    match_pattern TEXT NOT NULL,
    action TEXT NOT NULL CHECK(action IN ('forward', 'reply', 'archive', 'delete', 'tag', 'webhook')),
    destination TEXT
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_emails_status ON emails(status);
CREATE INDEX IF NOT EXISTS idx_emails_from ON emails(from_addr);
CREATE INDEX IF NOT EXISTS idx_emails_to ON emails(to_addr);
CREATE INDEX IF NOT EXISTS idx_emails_created ON emails(created_at);

-- Seed some default templates
INSERT OR IGNORE INTO templates (name, subject, body, variables) VALUES
    ('welcome', 'Welcome to NOIZY.AI!', 'Hello {{name}},\n\nWelcome to the NOIZY.AI galaxy! We''re excited to have you here.\n\nGORUNFREE,\nThe NOIZY.AI Team', '["name"]'),
    ('repair_received', 'Your Repair Request Received', 'Hi {{name}},\n\nWe received your {{device}} for repair. Tracking ID: {{tracking_id}}\n\nExpected completion: 24-48 hours.\n\nNOIZYLAB', '["name", "device", "tracking_id"]'),
    ('guild_invite', 'Join the NOIZYVOX Guild', 'Hey {{name}},\n\nYou''ve been invited to join the NOIZYVOX Voice AI Guild!\n\n75% artist split. Your voice, your rules.\n\nJoin now: {{invite_link}}', '["name", "invite_link"]');

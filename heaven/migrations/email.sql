-- ═══════════════════════════════════════════════════════════════════════════════
--
--   Email Database Schema
--
--   Database: email-command-center
--
--   Tracks incoming/outgoing emails and templates
--
--   GORUNFREE - Rob Plowman + Claude - December 2025
--
-- ═══════════════════════════════════════════════════════════════════════════════

-- Emails - log of all emails
CREATE TABLE IF NOT EXISTS emails (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  message_id TEXT UNIQUE,
  from_addr TEXT NOT NULL,
  to_addr TEXT NOT NULL,
  cc TEXT,
  bcc TEXT,
  subject TEXT,
  raw_content TEXT,
  html_content TEXT,
  plain_content TEXT,
  status TEXT DEFAULT 'received' CHECK(status IN ('received', 'processed', 'sent', 'failed', 'bounced', 'spam')),
  direction TEXT DEFAULT 'inbound' CHECK(direction IN ('inbound', 'outbound')),
  category TEXT,           -- support, booking, info, etc.
  priority TEXT DEFAULT 'normal',
  processed_at TEXT,
  error_message TEXT,
  created_at TEXT NOT NULL
);

-- Email templates - reusable templates
CREATE TABLE IF NOT EXISTS email_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  html_body TEXT,
  variables TEXT,          -- JSON array of variable names
  category TEXT,
  active INTEGER DEFAULT 1,
  times_used INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT
);

-- Email queue - outbound email queue
CREATE TABLE IF NOT EXISTS email_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  to_addr TEXT NOT NULL,
  from_addr TEXT DEFAULT 'noreply@noizylab.ca',
  subject TEXT,
  body TEXT,
  html_body TEXT,
  template_name TEXT,
  variables TEXT,          -- JSON object for template variables
  priority INTEGER DEFAULT 5,
  scheduled_at TEXT,
  attempts INTEGER DEFAULT 0,
  max_attempts INTEGER DEFAULT 3,
  status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'processing', 'sent', 'failed')),
  error_message TEXT,
  created_at TEXT NOT NULL,
  sent_at TEXT
);

-- Email rules - automation rules for incoming emails
CREATE TABLE IF NOT EXISTS email_rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  condition_type TEXT NOT NULL, -- from, to, subject, body, any
  condition_pattern TEXT NOT NULL,
  action_type TEXT NOT NULL,    -- reply, forward, tag, create_ticket
  action_config TEXT,           -- JSON config for the action
  priority INTEGER DEFAULT 10,
  active INTEGER DEFAULT 1,
  times_triggered INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT
);

-- Email contacts - address book
CREATE TABLE IF NOT EXISTS email_contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  organization TEXT,
  notes TEXT,
  tags TEXT,               -- JSON array of tags
  last_contacted TEXT,
  total_emails INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_emails_status ON emails(status);
CREATE INDEX IF NOT EXISTS idx_emails_from ON emails(from_addr);
CREATE INDEX IF NOT EXISTS idx_emails_to ON emails(to_addr);
CREATE INDEX IF NOT EXISTS idx_emails_created ON emails(created_at);
CREATE INDEX IF NOT EXISTS idx_emails_direction ON emails(direction);
CREATE INDEX IF NOT EXISTS idx_emails_category ON emails(category);
CREATE INDEX IF NOT EXISTS idx_queue_status ON email_queue(status);
CREATE INDEX IF NOT EXISTS idx_queue_scheduled ON email_queue(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_templates_name ON email_templates(name);
CREATE INDEX IF NOT EXISTS idx_contacts_email ON email_contacts(email);

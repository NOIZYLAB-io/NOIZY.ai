-- Migration: 0007_notifications
-- NOIZY.ai Notifications Schema

CREATE TABLE IF NOT EXISTS notification_templates (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    channel TEXT NOT NULL CHECK (channel IN ('email', 'sms', 'push', 'in_app')),
    subject TEXT,
    body TEXT NOT NULL,
    variables TEXT DEFAULT '[]',
    is_system INTEGER DEFAULT 0,
    is_active INTEGER DEFAULT 1,
    metadata TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    UNIQUE(organization_id, slug, channel)
);

CREATE INDEX idx_templates_org ON notification_templates(organization_id);
CREATE INDEX idx_templates_slug ON notification_templates(slug);

CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    organization_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
    template_id TEXT REFERENCES notification_templates(id) ON DELETE SET NULL,
    type TEXT NOT NULL,
    channel TEXT NOT NULL CHECK (channel IN ('email', 'sms', 'push', 'in_app')),
    title TEXT,
    body TEXT NOT NULL,
    data TEXT DEFAULT '{}',
    action_url TEXT,
    read_at TEXT,
    clicked_at TEXT,
    archived_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_notifs_user ON notifications(user_id);
CREATE INDEX idx_notifs_type ON notifications(type);
CREATE INDEX idx_notifs_read ON notifications(read_at);
CREATE INDEX idx_notifs_created ON notifications(created_at);

CREATE TABLE IF NOT EXISTS email_logs (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    organization_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    contact_id TEXT REFERENCES contacts(id) ON DELETE SET NULL,
    template_id TEXT REFERENCES notification_templates(id) ON DELETE SET NULL,
    to_email TEXT NOT NULL,
    from_email TEXT NOT NULL,
    from_name TEXT,
    subject TEXT NOT NULL,
    body_html TEXT,
    body_text TEXT,
    status TEXT DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'delivered', 'opened', 'clicked', 'bounced', 'complained', 'failed')),
    provider TEXT CHECK (provider IN ('sendgrid', 'ses', 'postmark', 'mailgun', 'resend')),
    provider_message_id TEXT,
    error_message TEXT,
    opened_at TEXT,
    clicked_at TEXT,
    bounced_at TEXT,
    metadata TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_email_logs_org ON email_logs(organization_id);
CREATE INDEX idx_email_logs_user ON email_logs(user_id);
CREATE INDEX idx_email_logs_status ON email_logs(status);
CREATE INDEX idx_email_logs_to ON email_logs(to_email);

CREATE TABLE IF NOT EXISTS sms_logs (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    organization_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    contact_id TEXT REFERENCES contacts(id) ON DELETE SET NULL,
    to_phone TEXT NOT NULL,
    from_phone TEXT NOT NULL,
    body TEXT NOT NULL,
    direction TEXT DEFAULT 'outbound' CHECK (direction IN ('inbound', 'outbound')),
    status TEXT DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'delivered', 'failed', 'received')),
    provider TEXT DEFAULT 'twilio' CHECK (provider IN ('twilio', 'vonage', 'plivo')),
    provider_message_id TEXT,
    segments INTEGER DEFAULT 1,
    price REAL,
    error_code TEXT,
    error_message TEXT,
    metadata TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_sms_logs_org ON sms_logs(organization_id);
CREATE INDEX idx_sms_logs_user ON sms_logs(user_id);
CREATE INDEX idx_sms_logs_to ON sms_logs(to_phone);
CREATE INDEX idx_sms_logs_status ON sms_logs(status);

CREATE TABLE IF NOT EXISTS push_subscriptions (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    endpoint TEXT UNIQUE NOT NULL,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    user_agent TEXT,
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_push_subs_user ON push_subscriptions(user_id);
CREATE INDEX idx_push_subs_endpoint ON push_subscriptions(endpoint);

CREATE TABLE IF NOT EXISTS push_logs (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    subscription_id TEXT REFERENCES push_subscriptions(id) ON DELETE SET NULL,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    icon TEXT,
    badge TEXT,
    data TEXT DEFAULT '{}',
    action_url TEXT,
    status TEXT DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'delivered', 'clicked', 'failed')),
    error_message TEXT,
    clicked_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_push_logs_user ON push_logs(user_id);
CREATE INDEX idx_push_logs_status ON push_logs(status);

-- ═══════════════════════════════════════════════════════════════════════════
-- EMAIL COMMAND CENTER
-- Routing, Templates, Logs for all NOIZY.AI email operations
-- ═══════════════════════════════════════════════════════════════════════════

-- Email Accounts
CREATE TABLE IF NOT EXISTS email_accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    name TEXT,
    type TEXT NOT NULL, -- 'inbound', 'outbound', 'both'
    service TEXT NOT NULL, -- 'cloudflare', 'sendgrid', 'ses', 'mailgun'
    domain TEXT NOT NULL,
    purpose TEXT, -- 'support', 'notifications', 'marketing', 'transactional'
    is_active BOOLEAN DEFAULT TRUE,
    daily_limit INTEGER DEFAULT 1000,
    sent_today INTEGER DEFAULT 0,
    config TEXT, -- JSON for service-specific config
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Routing Rules
CREATE TABLE IF NOT EXISTS routing_rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    priority INTEGER DEFAULT 100,
    is_active BOOLEAN DEFAULT TRUE,
    from_pattern TEXT, -- Regex or exact match
    to_pattern TEXT, -- Regex or exact match
    subject_pattern TEXT,
    action TEXT NOT NULL, -- 'forward', 'reply', 'tag', 'archive', 'delete', 'ai_process'
    action_params TEXT, -- JSON: {forward_to: 'x@y.com'} or {ai_agent: 'support'}
    conditions TEXT, -- JSON for additional conditions
    match_count INTEGER DEFAULT 0,
    last_matched DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Email Templates
CREATE TABLE IF NOT EXISTS templates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    template_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    category TEXT, -- 'welcome', 'notification', 'marketing', 'transactional', 'support'
    subject TEXT NOT NULL,
    body_html TEXT,
    body_text TEXT,
    variables TEXT, -- JSON array of variable names: ['name', 'order_id']
    from_account_id INTEGER,
    is_active BOOLEAN DEFAULT TRUE,
    version INTEGER DEFAULT 1,
    usage_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (from_account_id) REFERENCES email_accounts(id)
);

-- Inbound Email Log
CREATE TABLE IF NOT EXISTS inbound_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    message_id TEXT UNIQUE NOT NULL,
    from_email TEXT NOT NULL,
    from_name TEXT,
    to_email TEXT NOT NULL,
    cc TEXT, -- JSON array
    bcc TEXT, -- JSON array
    subject TEXT,
    body_text TEXT,
    body_html TEXT,
    headers TEXT, -- JSON
    attachments TEXT, -- JSON array of {filename, size, content_type}
    spam_score REAL,
    is_spam BOOLEAN DEFAULT FALSE,
    routing_rule_id INTEGER,
    action_taken TEXT,
    processed BOOLEAN DEFAULT FALSE,
    processed_at DATETIME,
    ai_response_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (routing_rule_id) REFERENCES routing_rules(id)
);

-- Outbound Email Log
CREATE TABLE IF NOT EXISTS outbound_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    message_id TEXT UNIQUE NOT NULL,
    account_id INTEGER NOT NULL,
    template_id INTEGER,
    to_email TEXT NOT NULL,
    to_name TEXT,
    cc TEXT, -- JSON array
    bcc TEXT, -- JSON array
    subject TEXT NOT NULL,
    body_html TEXT,
    body_text TEXT,
    variables_used TEXT, -- JSON of template variables
    status TEXT DEFAULT 'pending', -- pending, sent, delivered, bounced, failed
    error_message TEXT,
    sent_at DATETIME,
    delivered_at DATETIME,
    opened_at DATETIME,
    clicked_at DATETIME,
    bounced_at DATETIME,
    bounce_type TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (account_id) REFERENCES email_accounts(id),
    FOREIGN KEY (template_id) REFERENCES templates(id)
);

-- Contacts / Subscribers
CREATE TABLE IF NOT EXISTS contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    name TEXT,
    source TEXT, -- 'signup', 'import', 'purchase', 'manual'
    lists TEXT, -- JSON array of list names
    tags TEXT, -- JSON array
    status TEXT DEFAULT 'active', -- active, unsubscribed, bounced, complained
    unsubscribed_at DATETIME,
    bounce_count INTEGER DEFAULT 0,
    last_email_sent DATETIME,
    last_email_opened DATETIME,
    email_count INTEGER DEFAULT 0,
    open_count INTEGER DEFAULT 0,
    click_count INTEGER DEFAULT 0,
    metadata TEXT, -- JSON for custom fields
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Send Queue
CREATE TABLE IF NOT EXISTS send_queue (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    template_id INTEGER NOT NULL,
    contact_id INTEGER NOT NULL,
    variables TEXT, -- JSON
    priority INTEGER DEFAULT 100,
    scheduled_for DATETIME,
    status TEXT DEFAULT 'queued', -- queued, processing, sent, failed
    attempts INTEGER DEFAULT 0,
    last_attempt DATETIME,
    error_message TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (template_id) REFERENCES templates(id),
    FOREIGN KEY (contact_id) REFERENCES contacts(id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_inbound_from ON inbound_log(from_email);
CREATE INDEX IF NOT EXISTS idx_inbound_date ON inbound_log(created_at);
CREATE INDEX IF NOT EXISTS idx_outbound_status ON outbound_log(status);
CREATE INDEX IF NOT EXISTS idx_outbound_date ON outbound_log(created_at);
CREATE INDEX IF NOT EXISTS idx_contacts_email ON contacts(email);
CREATE INDEX IF NOT EXISTS idx_contacts_status ON contacts(status);
CREATE INDEX IF NOT EXISTS idx_queue_status ON send_queue(status);
CREATE INDEX IF NOT EXISTS idx_routing_priority ON routing_rules(priority);

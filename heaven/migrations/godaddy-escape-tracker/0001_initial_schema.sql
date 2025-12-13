-- ═══════════════════════════════════════════════════════════════════════════
-- GODADDY ESCAPE TRACKER
-- Domain Migration Status from GoDaddy to Cloudflare
-- ═══════════════════════════════════════════════════════════════════════════

-- Domains to Migrate
CREATE TABLE IF NOT EXISTS domains (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    domain TEXT UNIQUE NOT NULL,
    tld TEXT NOT NULL, -- 'com', 'ai', 'io', etc
    source_registrar TEXT DEFAULT 'godaddy',
    target_registrar TEXT DEFAULT 'cloudflare',
    registration_date DATETIME,
    expiry_date DATETIME,
    auto_renew BOOLEAN DEFAULT TRUE,
    privacy_enabled BOOLEAN DEFAULT TRUE,
    locked BOOLEAN DEFAULT TRUE,
    status TEXT DEFAULT 'pending', -- pending, auth_code_requested, transferring, completed, failed
    priority TEXT DEFAULT 'normal', -- low, normal, high, critical
    dns_provider TEXT, -- current dns: 'godaddy', 'cloudflare', 'other'
    nameservers TEXT, -- JSON array of current nameservers
    hosting_type TEXT, -- 'cloudflare_pages', 'workers', 'external', 'none'
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- DNS Records (pre-migration snapshot)
CREATE TABLE IF NOT EXISTS dns_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    domain_id INTEGER NOT NULL,
    record_type TEXT NOT NULL, -- 'A', 'AAAA', 'CNAME', 'MX', 'TXT', 'NS', etc
    name TEXT NOT NULL, -- '@', 'www', 'mail', etc
    value TEXT NOT NULL,
    ttl INTEGER DEFAULT 3600,
    priority INTEGER, -- for MX records
    proxied BOOLEAN DEFAULT FALSE, -- Cloudflare proxy status
    migrated BOOLEAN DEFAULT FALSE,
    migration_status TEXT, -- 'pending', 'created', 'verified', 'failed'
    source TEXT DEFAULT 'godaddy', -- where this record came from
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (domain_id) REFERENCES domains(id)
);

-- Migration Tasks
CREATE TABLE IF NOT EXISTS migration_tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    domain_id INTEGER NOT NULL,
    task_type TEXT NOT NULL, -- 'unlock', 'get_auth_code', 'initiate_transfer', 'verify_dns', 'update_nameservers'
    status TEXT DEFAULT 'pending', -- pending, in_progress, completed, failed, blocked
    started_at DATETIME,
    completed_at DATETIME,
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,
    depends_on INTEGER, -- Previous task that must complete first
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (domain_id) REFERENCES domains(id),
    FOREIGN KEY (depends_on) REFERENCES migration_tasks(id)
);

-- Auth Codes (encrypted reference only)
CREATE TABLE IF NOT EXISTS auth_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    domain_id INTEGER UNIQUE NOT NULL,
    code_ref TEXT NOT NULL, -- Reference to encrypted code in KV
    requested_at DATETIME,
    expires_at DATETIME,
    used BOOLEAN DEFAULT FALSE,
    used_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (domain_id) REFERENCES domains(id)
);

-- Cost Tracking
CREATE TABLE IF NOT EXISTS costs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    domain_id INTEGER,
    cost_type TEXT NOT NULL, -- 'registration', 'renewal', 'transfer', 'privacy'
    registrar TEXT NOT NULL, -- 'godaddy', 'cloudflare'
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    date DATETIME,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (domain_id) REFERENCES domains(id)
);

-- Timeline / History
CREATE TABLE IF NOT EXISTS migration_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    domain_id INTEGER NOT NULL,
    event_type TEXT NOT NULL, -- 'status_change', 'dns_update', 'transfer_init', 'transfer_complete', 'error'
    old_value TEXT,
    new_value TEXT,
    details TEXT,
    performed_by TEXT, -- 'system', 'manual', 'api'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (domain_id) REFERENCES domains(id)
);

-- Savings Report
CREATE TABLE IF NOT EXISTS savings_report (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    report_date DATE UNIQUE NOT NULL,
    total_domains INTEGER,
    migrated_domains INTEGER,
    pending_domains INTEGER,
    godaddy_annual_cost REAL,
    cloudflare_annual_cost REAL,
    projected_savings REAL,
    actual_savings REAL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_domains_status ON domains(status);
CREATE INDEX IF NOT EXISTS idx_domains_expiry ON domains(expiry_date);
CREATE INDEX IF NOT EXISTS idx_dns_domain ON dns_records(domain_id);
CREATE INDEX IF NOT EXISTS idx_tasks_domain ON migration_tasks(domain_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON migration_tasks(status);
CREATE INDEX IF NOT EXISTS idx_history_domain ON migration_history(domain_id);

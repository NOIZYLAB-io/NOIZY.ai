-- ═══════════════════════════════════════════════════════════════════════════════
-- GODADDY ESCAPE TRACKER DATABASE
-- Domain Migration & DNS Management
-- GORUNFREE - Rob Plowman + Claude - December 2025
-- ═══════════════════════════════════════════════════════════════════════════════

-- Domains table
CREATE TABLE IF NOT EXISTS domains (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    domain_name TEXT NOT NULL UNIQUE,
    registrar TEXT DEFAULT 'godaddy',
    expiry DATE,
    dns_provider TEXT,
    status TEXT DEFAULT 'active' CHECK(status IN ('active', 'migrating', 'migrated', 'expired', 'pending'))
);

-- Migrations table
CREATE TABLE IF NOT EXISTS migrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    domain_id INTEGER NOT NULL,
    from_provider TEXT NOT NULL,
    to_provider TEXT NOT NULL,
    step TEXT DEFAULT 'initiated' CHECK(step IN ('initiated', 'dns_updated', 'nameservers_changed', 'propagating', 'verified', 'completed', 'failed')),
    completed_at DATETIME,
    FOREIGN KEY (domain_id) REFERENCES domains(id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_domains_status ON domains(status);
CREATE INDEX IF NOT EXISTS idx_domains_registrar ON domains(registrar);
CREATE INDEX IF NOT EXISTS idx_migrations_domain ON migrations(domain_id);
CREATE INDEX IF NOT EXISTS idx_migrations_step ON migrations(step);

-- Seed with the main domain
INSERT OR IGNORE INTO domains (domain_name, registrar, dns_provider, status) VALUES
    ('noizy.ai', 'cloudflare', 'cloudflare', 'active');

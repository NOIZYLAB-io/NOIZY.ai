-- Migration: 0010_security
-- NOIZY.ai Security & Audit Schema

CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    organization_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    resource_type TEXT NOT NULL,
    resource_id TEXT,
    old_values TEXT,
    new_values TEXT,
    ip_address TEXT,
    user_agent TEXT,
    session_id TEXT,
    request_id TEXT,
    status TEXT DEFAULT 'success' CHECK (status IN ('success', 'failure', 'partial')),
    error_message TEXT,
    duration_ms INTEGER,
    metadata TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_audit_org ON audit_logs(organization_id);
CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_action ON audit_logs(action);
CREATE INDEX idx_audit_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_created ON audit_logs(created_at);

CREATE TABLE IF NOT EXISTS security_events (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    organization_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    event_type TEXT NOT NULL CHECK (event_type IN (
        'login_success', 'login_failure', 'logout', 'password_change', 'password_reset',
        'mfa_enabled', 'mfa_disabled', 'mfa_challenge', 'mfa_failure',
        'api_key_created', 'api_key_revoked', 'api_key_used',
        'permission_granted', 'permission_revoked',
        'suspicious_activity', 'brute_force_detected', 'rate_limit_exceeded',
        'data_export', 'data_deletion', 'account_locked', 'account_unlocked'
    )),
    severity TEXT DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'error', 'critical')),
    description TEXT,
    ip_address TEXT,
    user_agent TEXT,
    location TEXT,
    device_fingerprint TEXT,
    risk_score INTEGER,
    blocked INTEGER DEFAULT 0,
    metadata TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_security_org ON security_events(organization_id);
CREATE INDEX idx_security_user ON security_events(user_id);
CREATE INDEX idx_security_type ON security_events(event_type);
CREATE INDEX idx_security_severity ON security_events(severity);
CREATE INDEX idx_security_created ON security_events(created_at);

CREATE TABLE IF NOT EXISTS rate_limits (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
    identifier TEXT NOT NULL,
    identifier_type TEXT NOT NULL CHECK (identifier_type IN ('ip', 'user', 'api_key', 'org')),
    endpoint TEXT NOT NULL,
    window_seconds INTEGER NOT NULL DEFAULT 60,
    max_requests INTEGER NOT NULL DEFAULT 100,
    current_count INTEGER DEFAULT 0,
    window_start TEXT NOT NULL,
    blocked_until TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    UNIQUE(identifier, identifier_type, endpoint)
);

CREATE INDEX idx_rate_limits_identifier ON rate_limits(identifier, identifier_type);
CREATE INDEX idx_rate_limits_endpoint ON rate_limits(endpoint);

CREATE TABLE IF NOT EXISTS blocked_entities (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('ip', 'email', 'domain', 'user', 'api_key', 'phone')),
    entity_value TEXT NOT NULL,
    reason TEXT NOT NULL,
    blocked_by TEXT REFERENCES users(id),
    expires_at TEXT,
    is_permanent INTEGER DEFAULT 0,
    metadata TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now')),
    UNIQUE(entity_type, entity_value)
);

CREATE INDEX idx_blocked_type ON blocked_entities(entity_type);
CREATE INDEX idx_blocked_value ON blocked_entities(entity_value);

CREATE TABLE IF NOT EXISTS permissions (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    name TEXT UNIQUE NOT NULL,
    description TEXT,
    resource TEXT NOT NULL,
    action TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS roles (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    is_system INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    UNIQUE(organization_id, name)
);

CREATE INDEX idx_roles_org ON roles(organization_id);

CREATE TABLE IF NOT EXISTS role_permissions (
    role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id TEXT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    created_at TEXT DEFAULT (datetime('now')),
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS user_roles (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    created_at TEXT DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, role_id, organization_id)
);

CREATE INDEX idx_user_roles_user ON user_roles(user_id);
CREATE INDEX idx_user_roles_org ON user_roles(organization_id);

CREATE TABLE IF NOT EXISTS webhooks (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    url TEXT NOT NULL,
    secret TEXT NOT NULL,
    events TEXT NOT NULL DEFAULT '[]',
    is_active INTEGER DEFAULT 1,
    failure_count INTEGER DEFAULT 0,
    last_triggered_at TEXT,
    last_success_at TEXT,
    last_failure_at TEXT,
    last_failure_reason TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_webhooks_org ON webhooks(organization_id);

CREATE TABLE IF NOT EXISTS webhook_deliveries (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    webhook_id TEXT NOT NULL REFERENCES webhooks(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL,
    payload TEXT NOT NULL,
    response_status INTEGER,
    response_body TEXT,
    duration_ms INTEGER,
    attempt INTEGER DEFAULT 1,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'success', 'failed', 'retrying')),
    next_retry_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_webhook_deliveries_webhook ON webhook_deliveries(webhook_id);
CREATE INDEX idx_webhook_deliveries_status ON webhook_deliveries(status);

-- Insert default permissions
INSERT INTO permissions (id, name, description, resource, action) VALUES
    ('perm_users_read', 'users:read', 'View users', 'users', 'read'),
    ('perm_users_write', 'users:write', 'Create/edit users', 'users', 'write'),
    ('perm_users_delete', 'users:delete', 'Delete users', 'users', 'delete'),
    ('perm_org_read', 'organization:read', 'View organization', 'organization', 'read'),
    ('perm_org_write', 'organization:write', 'Edit organization', 'organization', 'write'),
    ('perm_billing_read', 'billing:read', 'View billing', 'billing', 'read'),
    ('perm_billing_write', 'billing:write', 'Manage billing', 'billing', 'write'),
    ('perm_contacts_read', 'contacts:read', 'View contacts', 'contacts', 'read'),
    ('perm_contacts_write', 'contacts:write', 'Create/edit contacts', 'contacts', 'write'),
    ('perm_contacts_delete', 'contacts:delete', 'Delete contacts', 'contacts', 'delete'),
    ('perm_deals_read', 'deals:read', 'View deals', 'deals', 'read'),
    ('perm_deals_write', 'deals:write', 'Create/edit deals', 'deals', 'write'),
    ('perm_calendar_read', 'calendar:read', 'View calendar', 'calendar', 'read'),
    ('perm_calendar_write', 'calendar:write', 'Manage calendar', 'calendar', 'write'),
    ('perm_analytics_read', 'analytics:read', 'View analytics', 'analytics', 'read'),
    ('perm_settings_read', 'settings:read', 'View settings', 'settings', 'read'),
    ('perm_settings_write', 'settings:write', 'Edit settings', 'settings', 'write'),
    ('perm_api_keys', 'api_keys:manage', 'Manage API keys', 'api_keys', 'manage'),
    ('perm_webhooks', 'webhooks:manage', 'Manage webhooks', 'webhooks', 'manage'),
    ('perm_audit_read', 'audit:read', 'View audit logs', 'audit', 'read');

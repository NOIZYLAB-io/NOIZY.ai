-- Migration: 0008_analytics
-- NOIZY.ai Analytics & Events Schema

CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    organization_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    session_id TEXT,
    event_name TEXT NOT NULL,
    event_category TEXT,
    event_action TEXT,
    event_label TEXT,
    event_value REAL,
    page_url TEXT,
    page_title TEXT,
    referrer TEXT,
    utm_source TEXT,
    utm_medium TEXT,
    utm_campaign TEXT,
    utm_term TEXT,
    utm_content TEXT,
    device_type TEXT CHECK (device_type IN ('desktop', 'mobile', 'tablet')),
    browser TEXT,
    browser_version TEXT,
    os TEXT,
    os_version TEXT,
    screen_resolution TEXT,
    viewport_size TEXT,
    language TEXT,
    country TEXT,
    region TEXT,
    city TEXT,
    ip_address TEXT,
    user_agent TEXT,
    properties TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_events_org ON events(organization_id);
CREATE INDEX idx_events_user ON events(user_id);
CREATE INDEX idx_events_name ON events(event_name);
CREATE INDEX idx_events_session ON events(session_id);
CREATE INDEX idx_events_created ON events(created_at);

CREATE TABLE IF NOT EXISTS page_views (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    organization_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    session_id TEXT,
    page_url TEXT NOT NULL,
    page_path TEXT,
    page_title TEXT,
    referrer TEXT,
    time_on_page INTEGER,
    scroll_depth INTEGER,
    exit_page INTEGER DEFAULT 0,
    device_type TEXT,
    country TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_pageviews_org ON page_views(organization_id);
CREATE INDEX idx_pageviews_session ON page_views(session_id);
CREATE INDEX idx_pageviews_path ON page_views(page_path);
CREATE INDEX idx_pageviews_created ON page_views(created_at);

CREATE TABLE IF NOT EXISTS sessions_analytics (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    organization_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    session_id TEXT UNIQUE NOT NULL,
    started_at TEXT NOT NULL,
    ended_at TEXT,
    duration INTEGER,
    page_views INTEGER DEFAULT 0,
    events_count INTEGER DEFAULT 0,
    entry_page TEXT,
    exit_page TEXT,
    referrer TEXT,
    utm_source TEXT,
    utm_medium TEXT,
    utm_campaign TEXT,
    device_type TEXT,
    browser TEXT,
    os TEXT,
    country TEXT,
    region TEXT,
    city TEXT,
    is_bounce INTEGER DEFAULT 0,
    is_new_user INTEGER DEFAULT 0,
    properties TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_sessions_org ON sessions_analytics(organization_id);
CREATE INDEX idx_sessions_user ON sessions_analytics(user_id);
CREATE INDEX idx_sessions_started ON sessions_analytics(started_at);

CREATE TABLE IF NOT EXISTS conversions (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    session_id TEXT,
    goal_name TEXT NOT NULL,
    goal_type TEXT CHECK (goal_type IN ('pageview', 'event', 'transaction', 'duration', 'pages_per_session')),
    value REAL DEFAULT 0,
    currency TEXT DEFAULT 'USD',
    attribution_source TEXT,
    attribution_medium TEXT,
    attribution_campaign TEXT,
    properties TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_conversions_org ON conversions(organization_id);
CREATE INDEX idx_conversions_goal ON conversions(goal_name);
CREATE INDEX idx_conversions_created ON conversions(created_at);

CREATE TABLE IF NOT EXISTS goals (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    type TEXT NOT NULL CHECK (type IN ('pageview', 'event', 'transaction', 'duration', 'pages_per_session')),
    target_value TEXT,
    target_event TEXT,
    target_url_pattern TEXT,
    value REAL DEFAULT 0,
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_goals_org ON goals(organization_id);

CREATE TABLE IF NOT EXISTS dashboards (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    is_default INTEGER DEFAULT 0,
    is_shared INTEGER DEFAULT 0,
    layout TEXT DEFAULT '[]',
    filters TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_dashboards_org ON dashboards(organization_id);
CREATE INDEX idx_dashboards_user ON dashboards(user_id);

CREATE TABLE IF NOT EXISTS widgets (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    dashboard_id TEXT NOT NULL REFERENCES dashboards(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('metric', 'chart', 'table', 'list', 'map', 'funnel', 'cohort')),
    name TEXT NOT NULL,
    query TEXT NOT NULL,
    config TEXT DEFAULT '{}',
    position_x INTEGER DEFAULT 0,
    position_y INTEGER DEFAULT 0,
    width INTEGER DEFAULT 4,
    height INTEGER DEFAULT 2,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_widgets_dashboard ON widgets(dashboard_id);

CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    type TEXT NOT NULL CHECK (type IN ('scheduled', 'one_time', 'triggered')),
    query TEXT NOT NULL,
    schedule TEXT,
    recipients TEXT DEFAULT '[]',
    format TEXT DEFAULT 'pdf' CHECK (format IN ('pdf', 'csv', 'xlsx', 'html')),
    last_run_at TEXT,
    next_run_at TEXT,
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_reports_org ON reports(organization_id);

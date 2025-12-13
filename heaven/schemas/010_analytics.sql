-- ═══════════════════════════════════════════════════════════════════════════════
-- NOIZY.AI — Analytics Database Schema (DB_ANALYTICS)
-- Events, metrics, reporting, and business intelligence
-- ═══════════════════════════════════════════════════════════════════════════════

-- Raw events (append-only event log)
CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- Event identification
    event_name TEXT NOT NULL,
    event_category TEXT NOT NULL, -- page_view, interaction, conversion, system

    -- User context
    user_id TEXT,
    session_id TEXT,
    anonymous_id TEXT, -- For non-logged-in users

    -- Event data
    properties JSON DEFAULT '{}',

    -- Context
    app TEXT CHECK (app IN ('portal', 'vox', 'books', 'lab', 'codemaster', 'lifeluv', 'admin', 'api')),
    page_url TEXT,
    page_title TEXT,
    referrer TEXT,

    -- Device info
    device_type TEXT,
    browser TEXT,
    os TEXT,
    screen_resolution TEXT,

    -- Location (from IP)
    country TEXT,
    region TEXT,
    city TEXT,

    -- UTM parameters
    utm_source TEXT,
    utm_medium TEXT,
    utm_campaign TEXT,
    utm_content TEXT,
    utm_term TEXT,

    -- Timestamp
    created_at TEXT DEFAULT (datetime('now')),

    -- Partition key for efficient querying
    event_date TEXT DEFAULT (date('now'))
);

CREATE INDEX IF NOT EXISTS idx_events_name ON events(event_name);
CREATE INDEX IF NOT EXISTS idx_events_category ON events(event_category);
CREATE INDEX IF NOT EXISTS idx_events_user ON events(user_id);
CREATE INDEX IF NOT EXISTS idx_events_session ON events(session_id);
CREATE INDEX IF NOT EXISTS idx_events_app ON events(app);
CREATE INDEX IF NOT EXISTS idx_events_date ON events(event_date);
CREATE INDEX IF NOT EXISTS idx_events_created ON events(created_at);

-- Page views (optimized for pageview analytics)
CREATE TABLE IF NOT EXISTS page_views (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- User
    user_id TEXT,
    session_id TEXT,

    -- Page info
    page_url TEXT NOT NULL,
    page_path TEXT NOT NULL, -- URL path only
    page_title TEXT,
    app TEXT,

    -- Timing
    time_on_page_seconds INTEGER,
    scroll_depth_percent INTEGER,

    -- Referrer
    referrer TEXT,
    referrer_domain TEXT,

    -- Timestamp
    viewed_at TEXT DEFAULT (datetime('now')),
    view_date TEXT DEFAULT (date('now'))
);

CREATE INDEX IF NOT EXISTS idx_pageviews_path ON page_views(page_path);
CREATE INDEX IF NOT EXISTS idx_pageviews_user ON page_views(user_id);
CREATE INDEX IF NOT EXISTS idx_pageviews_date ON page_views(view_date);
CREATE INDEX IF NOT EXISTS idx_pageviews_app ON page_views(app);

-- Sessions (aggregated session data)
CREATE TABLE IF NOT EXISTS sessions_analytics (
    id TEXT PRIMARY KEY, -- Session ID
    user_id TEXT,

    -- Timing
    started_at TEXT NOT NULL,
    ended_at TEXT,
    duration_seconds INTEGER,

    -- Engagement
    page_count INTEGER DEFAULT 0,
    event_count INTEGER DEFAULT 0,
    interaction_count INTEGER DEFAULT 0,

    -- Entry/Exit
    landing_page TEXT,
    exit_page TEXT,

    -- Conversion
    converted INTEGER DEFAULT 0,
    conversion_value REAL DEFAULT 0,

    -- Source
    referrer TEXT,
    utm_source TEXT,
    utm_medium TEXT,
    utm_campaign TEXT,

    -- Device
    device_type TEXT,
    browser TEXT,
    country TEXT,

    -- App
    app TEXT,

    -- Date (for partitioning)
    session_date TEXT DEFAULT (date('now'))
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions_analytics(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_date ON sessions_analytics(session_date);
CREATE INDEX IF NOT EXISTS idx_sessions_converted ON sessions_analytics(converted);

-- Daily metrics (aggregated daily stats)
CREATE TABLE IF NOT EXISTS daily_metrics (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    metric_date TEXT NOT NULL,
    app TEXT,

    -- Traffic
    page_views INTEGER DEFAULT 0,
    unique_visitors INTEGER DEFAULT 0,
    sessions INTEGER DEFAULT 0,
    new_users INTEGER DEFAULT 0,

    -- Engagement
    avg_session_duration_seconds REAL DEFAULT 0,
    bounce_rate REAL DEFAULT 0,
    pages_per_session REAL DEFAULT 0,

    -- Conversions
    signups INTEGER DEFAULT 0,
    subscriptions INTEGER DEFAULT 0,
    orders INTEGER DEFAULT 0,
    revenue REAL DEFAULT 0,

    -- Product-specific
    voice_syntheses INTEGER DEFAULT 0, -- VOX
    books_read INTEGER DEFAULT 0, -- Books
    repairs_booked INTEGER DEFAULT 0, -- Lab
    ai_messages INTEGER DEFAULT 0, -- All AI interactions

    -- Calculated at
    calculated_at TEXT DEFAULT (datetime('now')),

    UNIQUE(metric_date, app)
);

CREATE INDEX IF NOT EXISTS idx_daily_metrics_date ON daily_metrics(metric_date);
CREATE INDEX IF NOT EXISTS idx_daily_metrics_app ON daily_metrics(app);

-- Funnel tracking
CREATE TABLE IF NOT EXISTS funnels (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    steps JSON NOT NULL, -- Array of step definitions
    app TEXT,
    active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
);

-- Funnel step completions
CREATE TABLE IF NOT EXISTS funnel_steps (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    funnel_id TEXT NOT NULL REFERENCES funnels(id) ON DELETE CASCADE,
    user_id TEXT,
    session_id TEXT,

    step_number INTEGER NOT NULL,
    step_name TEXT NOT NULL,

    completed_at TEXT DEFAULT (datetime('now')),
    completion_date TEXT DEFAULT (date('now'))
);

CREATE INDEX IF NOT EXISTS idx_funnel_steps_funnel ON funnel_steps(funnel_id);
CREATE INDEX IF NOT EXISTS idx_funnel_steps_user ON funnel_steps(user_id);
CREATE INDEX IF NOT EXISTS idx_funnel_steps_date ON funnel_steps(completion_date);

-- Goals / Conversions
CREATE TABLE IF NOT EXISTS goals (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    name TEXT NOT NULL UNIQUE,
    description TEXT,

    -- Goal type
    type TEXT NOT NULL CHECK (type IN ('event', 'pageview', 'duration', 'pages_per_session')),

    -- Goal definition
    event_name TEXT, -- For event goals
    page_path TEXT, -- For pageview goals
    threshold_value REAL, -- For duration/pages goals

    -- Value
    value REAL DEFAULT 0, -- Monetary value of conversion

    -- Status
    active INTEGER DEFAULT 1,

    created_at TEXT DEFAULT (datetime('now'))
);

-- Goal completions
CREATE TABLE IF NOT EXISTS goal_completions (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
    user_id TEXT,
    session_id TEXT,

    value REAL,

    completed_at TEXT DEFAULT (datetime('now')),
    completion_date TEXT DEFAULT (date('now'))
);

CREATE INDEX IF NOT EXISTS idx_goal_completions_goal ON goal_completions(goal_id);
CREATE INDEX IF NOT EXISTS idx_goal_completions_date ON goal_completions(completion_date);

-- A/B Test experiments
CREATE TABLE IF NOT EXISTS experiments (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    name TEXT NOT NULL UNIQUE,
    description TEXT,

    -- Variants
    variants JSON NOT NULL, -- Array of variant definitions

    -- Traffic allocation
    traffic_percent REAL DEFAULT 100, -- % of users in experiment

    -- Goals
    primary_goal_id TEXT REFERENCES goals(id),
    secondary_goal_ids JSON DEFAULT '[]',

    -- Status
    status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'running', 'paused', 'completed')),

    -- Results
    winner_variant TEXT,
    statistical_significance REAL,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    started_at TEXT,
    ended_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_experiments_status ON experiments(status);

-- Experiment assignments
CREATE TABLE IF NOT EXISTS experiment_assignments (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    experiment_id TEXT NOT NULL REFERENCES experiments(id) ON DELETE CASCADE,
    user_id TEXT,
    anonymous_id TEXT,

    variant TEXT NOT NULL,

    assigned_at TEXT DEFAULT (datetime('now')),

    UNIQUE(experiment_id, user_id),
    UNIQUE(experiment_id, anonymous_id)
);

CREATE INDEX IF NOT EXISTS idx_exp_assignments_exp ON experiment_assignments(experiment_id);
CREATE INDEX IF NOT EXISTS idx_exp_assignments_user ON experiment_assignments(user_id);

-- Error tracking
CREATE TABLE IF NOT EXISTS errors (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- Error info
    error_type TEXT NOT NULL,
    message TEXT NOT NULL,
    stack_trace TEXT,

    -- Context
    user_id TEXT,
    session_id TEXT,
    app TEXT,
    page_url TEXT,

    -- Request info
    request_url TEXT,
    request_method TEXT,
    request_headers JSON,

    -- Browser/device
    browser TEXT,
    os TEXT,
    device_type TEXT,

    -- Grouping
    fingerprint TEXT, -- Hash for grouping similar errors

    -- Timestamps
    occurred_at TEXT DEFAULT (datetime('now')),
    error_date TEXT DEFAULT (date('now'))
);

CREATE INDEX IF NOT EXISTS idx_errors_type ON errors(error_type);
CREATE INDEX IF NOT EXISTS idx_errors_fingerprint ON errors(fingerprint);
CREATE INDEX IF NOT EXISTS idx_errors_app ON errors(app);
CREATE INDEX IF NOT EXISTS idx_errors_date ON errors(error_date);

-- API usage tracking
CREATE TABLE IF NOT EXISTS api_requests (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- Request info
    endpoint TEXT NOT NULL,
    method TEXT NOT NULL,
    status_code INTEGER,

    -- User/Auth
    user_id TEXT,
    api_key_id TEXT,

    -- Performance
    latency_ms INTEGER,
    request_size_bytes INTEGER,
    response_size_bytes INTEGER,

    -- Request details
    query_params JSON,
    ip_address TEXT,
    user_agent TEXT,

    -- Timestamp
    requested_at TEXT DEFAULT (datetime('now')),
    request_date TEXT DEFAULT (date('now'))
);

CREATE INDEX IF NOT EXISTS idx_api_requests_endpoint ON api_requests(endpoint);
CREATE INDEX IF NOT EXISTS idx_api_requests_user ON api_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_api_requests_date ON api_requests(request_date);
CREATE INDEX IF NOT EXISTS idx_api_requests_status ON api_requests(status_code);

-- Audit log (for compliance and security)
CREATE TABLE IF NOT EXISTS audit_log (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- Actor
    user_id TEXT,
    user_email TEXT,
    ip_address TEXT,

    -- Action
    action TEXT NOT NULL,
    resource_type TEXT NOT NULL,
    resource_id TEXT,

    -- Details
    old_value JSON,
    new_value JSON,
    metadata JSON DEFAULT '{}',

    -- Result
    success INTEGER DEFAULT 1,

    -- Timestamp
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_audit_user ON audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_log(action);
CREATE INDEX IF NOT EXISTS idx_audit_resource ON audit_log(resource_type, resource_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_log(created_at);

-- ═══════════════════════════════════════════════════════════════════════════════
-- Views for Reporting
-- ═══════════════════════════════════════════════════════════════════════════════

-- Traffic overview (last 30 days)
CREATE VIEW IF NOT EXISTS traffic_overview AS
SELECT
    metric_date,
    SUM(page_views) as total_page_views,
    SUM(unique_visitors) as total_unique_visitors,
    SUM(sessions) as total_sessions,
    AVG(avg_session_duration_seconds) as avg_session_duration,
    AVG(bounce_rate) as avg_bounce_rate
FROM daily_metrics
WHERE metric_date >= date('now', '-30 days')
GROUP BY metric_date
ORDER BY metric_date DESC;

-- Revenue by app (last 30 days)
CREATE VIEW IF NOT EXISTS revenue_by_app AS
SELECT
    app,
    SUM(revenue) as total_revenue,
    SUM(orders) as total_orders,
    SUM(subscriptions) as total_subscriptions
FROM daily_metrics
WHERE metric_date >= date('now', '-30 days')
GROUP BY app;

-- Top pages (last 7 days)
CREATE VIEW IF NOT EXISTS top_pages AS
SELECT
    page_path,
    COUNT(*) as views,
    COUNT(DISTINCT user_id) as unique_users,
    AVG(time_on_page_seconds) as avg_time_on_page
FROM page_views
WHERE view_date >= date('now', '-7 days')
GROUP BY page_path
ORDER BY views DESC
LIMIT 50;

-- Error summary (last 24 hours)
CREATE VIEW IF NOT EXISTS recent_errors AS
SELECT
    error_type,
    message,
    COUNT(*) as occurrences,
    COUNT(DISTINCT user_id) as affected_users,
    MAX(occurred_at) as last_occurred
FROM errors
WHERE occurred_at >= datetime('now', '-24 hours')
GROUP BY fingerprint
ORDER BY occurrences DESC;

-- ═══════════════════════════════════════════════════════════════════════════════
-- Default Funnels
-- ═══════════════════════════════════════════════════════════════════════════════

INSERT OR IGNORE INTO funnels (id, name, description, steps) VALUES
    ('signup-funnel', 'User Signup', 'Track user registration flow', '[
        {"step": 1, "name": "Landing Page", "event": "page_view", "path": "/"},
        {"step": 2, "name": "Signup Start", "event": "signup_start"},
        {"step": 3, "name": "Email Entered", "event": "signup_email_entered"},
        {"step": 4, "name": "Account Created", "event": "signup_complete"}
    ]'),
    ('vox-artist-funnel', 'VOX Artist Signup', 'Track artist registration flow', '[
        {"step": 1, "name": "VOX Landing", "event": "page_view", "path": "/vox"},
        {"step": 2, "name": "Join Guild Click", "event": "vox_join_click"},
        {"step": 3, "name": "Form Started", "event": "vox_form_start"},
        {"step": 4, "name": "Form Submitted", "event": "vox_form_submit"},
        {"step": 5, "name": "Voice Sample Uploaded", "event": "vox_sample_uploaded"}
    ]'),
    ('repair-booking-funnel', 'Repair Booking', 'Track repair booking flow', '[
        {"step": 1, "name": "Lab Landing", "event": "page_view", "path": "/lab"},
        {"step": 2, "name": "Book Repair Click", "event": "lab_book_click"},
        {"step": 3, "name": "Device Info Entered", "event": "lab_device_info"},
        {"step": 4, "name": "Contact Info Entered", "event": "lab_contact_info"},
        {"step": 5, "name": "Booking Confirmed", "event": "lab_booking_complete"}
    ]');

-- Default Goals
INSERT OR IGNORE INTO goals (id, name, description, type, event_name, value) VALUES
    ('signup-goal', 'User Signup', 'User completes registration', 'event', 'signup_complete', 10),
    ('subscription-goal', 'New Subscription', 'User subscribes to a plan', 'event', 'subscription_created', 100),
    ('purchase-goal', 'Purchase', 'User completes a purchase', 'event', 'purchase_complete', 50),
    ('vox-artist-goal', 'VOX Artist Signup', 'Artist joins the guild', 'event', 'vox_artist_registered', 25),
    ('repair-booking-goal', 'Repair Booked', 'Customer books a repair', 'event', 'repair_booked', 89);

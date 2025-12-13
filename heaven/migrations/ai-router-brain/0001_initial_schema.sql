-- ═══════════════════════════════════════════════════════════════════════════
-- AI ROUTER BRAIN
-- Model Routing & Performance Metrics for Multi-Model AI System
-- ═══════════════════════════════════════════════════════════════════════════

-- AI Models Registry
CREATE TABLE IF NOT EXISTS models (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    model_id TEXT UNIQUE NOT NULL, -- 'claude-3-opus', 'gpt-4-turbo', 'gemini-pro'
    provider TEXT NOT NULL, -- 'anthropic', 'openai', 'google', 'mistral', 'local'
    name TEXT NOT NULL,
    version TEXT,
    type TEXT NOT NULL, -- 'chat', 'completion', 'embedding', 'image', 'audio', 'code'
    context_window INTEGER, -- max tokens
    max_output_tokens INTEGER,
    supports_vision BOOLEAN DEFAULT FALSE,
    supports_tools BOOLEAN DEFAULT FALSE,
    supports_streaming BOOLEAN DEFAULT TRUE,
    cost_per_1k_input REAL, -- in USD
    cost_per_1k_output REAL,
    avg_latency_ms INTEGER,
    is_active BOOLEAN DEFAULT TRUE,
    rate_limit_rpm INTEGER, -- requests per minute
    rate_limit_tpm INTEGER, -- tokens per minute
    quality_score REAL, -- 0-1 internal rating
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Routing Rules
CREATE TABLE IF NOT EXISTS routing_rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    priority INTEGER DEFAULT 100,
    is_active BOOLEAN DEFAULT TRUE,
    condition_type TEXT NOT NULL, -- 'task_type', 'token_count', 'complexity', 'cost_target', 'latency_target'
    condition_operator TEXT, -- 'equals', 'contains', 'gt', 'lt', 'between'
    condition_value TEXT, -- JSON or simple value
    target_model_id TEXT NOT NULL,
    fallback_model_id TEXT,
    reason TEXT,
    usage_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (target_model_id) REFERENCES models(model_id),
    FOREIGN KEY (fallback_model_id) REFERENCES models(model_id)
);

-- Request Log
CREATE TABLE IF NOT EXISTS request_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id TEXT UNIQUE NOT NULL,
    model_id TEXT NOT NULL,
    routing_rule_id INTEGER,
    source TEXT, -- 'codemaster', 'noizyvox', 'fishybooks', 'admin', 'api'
    task_type TEXT, -- 'chat', 'code', 'analysis', 'creative', 'support'
    input_tokens INTEGER,
    output_tokens INTEGER,
    total_tokens INTEGER,
    latency_ms INTEGER,
    time_to_first_token_ms INTEGER,
    status TEXT, -- 'success', 'error', 'timeout', 'rate_limited'
    error_code TEXT,
    error_message TEXT,
    cost_usd REAL,
    quality_feedback TEXT, -- 'good', 'bad', null
    cached BOOLEAN DEFAULT FALSE,
    streamed BOOLEAN DEFAULT FALSE,
    retries INTEGER DEFAULT 0,
    user_id TEXT,
    session_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (model_id) REFERENCES models(model_id),
    FOREIGN KEY (routing_rule_id) REFERENCES routing_rules(id)
);

-- Performance Metrics (aggregated)
CREATE TABLE IF NOT EXISTS performance_metrics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    model_id TEXT NOT NULL,
    date DATE NOT NULL,
    hour INTEGER, -- 0-23, null for daily aggregate
    request_count INTEGER DEFAULT 0,
    success_count INTEGER DEFAULT 0,
    error_count INTEGER DEFAULT 0,
    timeout_count INTEGER DEFAULT 0,
    total_input_tokens INTEGER DEFAULT 0,
    total_output_tokens INTEGER DEFAULT 0,
    total_cost_usd REAL DEFAULT 0,
    avg_latency_ms REAL,
    p50_latency_ms REAL,
    p95_latency_ms REAL,
    p99_latency_ms REAL,
    positive_feedback INTEGER DEFAULT 0,
    negative_feedback INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (model_id) REFERENCES models(model_id),
    UNIQUE(model_id, date, hour)
);

-- Cost Budget
CREATE TABLE IF NOT EXISTS cost_budget (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    budget_type TEXT NOT NULL, -- 'daily', 'weekly', 'monthly'
    source TEXT, -- null for global, or specific source
    model_id TEXT, -- null for all models
    budget_usd REAL NOT NULL,
    spent_usd REAL DEFAULT 0,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    alert_threshold REAL DEFAULT 0.8, -- Alert at 80% by default
    alert_sent BOOLEAN DEFAULT FALSE,
    is_hard_limit BOOLEAN DEFAULT FALSE, -- Block requests if exceeded
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (model_id) REFERENCES models(model_id)
);

-- Model Rankings (for quality-based routing)
CREATE TABLE IF NOT EXISTS model_rankings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task_type TEXT NOT NULL,
    model_id TEXT NOT NULL,
    rank INTEGER NOT NULL,
    score REAL, -- Benchmark or evaluation score
    notes TEXT,
    evaluated_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (model_id) REFERENCES models(model_id),
    UNIQUE(task_type, model_id)
);

-- Prompt Cache
CREATE TABLE IF NOT EXISTS prompt_cache (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cache_key TEXT UNIQUE NOT NULL, -- Hash of prompt
    model_id TEXT NOT NULL,
    prompt_tokens INTEGER,
    response TEXT,
    response_tokens INTEGER,
    hit_count INTEGER DEFAULT 0,
    last_hit DATETIME,
    expires_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (model_id) REFERENCES models(model_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_requests_model ON request_log(model_id);
CREATE INDEX IF NOT EXISTS idx_requests_date ON request_log(created_at);
CREATE INDEX IF NOT EXISTS idx_requests_source ON request_log(source);
CREATE INDEX IF NOT EXISTS idx_requests_status ON request_log(status);
CREATE INDEX IF NOT EXISTS idx_metrics_model_date ON performance_metrics(model_id, date);
CREATE INDEX IF NOT EXISTS idx_budget_period ON cost_budget(period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_cache_key ON prompt_cache(cache_key);

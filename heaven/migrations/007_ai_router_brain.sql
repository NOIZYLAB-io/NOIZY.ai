-- ═══════════════════════════════════════════════════════════════════════════════
-- AI ROUTER BRAIN DATABASE
-- Model Selection, Cost Tracking, and Intelligent Routing
-- GORUNFREE - Rob Plowman + Claude - December 2025
-- ═══════════════════════════════════════════════════════════════════════════════

-- Models table
CREATE TABLE IF NOT EXISTS models (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    provider TEXT NOT NULL,
    endpoint TEXT,
    cost_per_token REAL,
    speed_ms INTEGER -- average response time
);

-- Requests table
CREATE TABLE IF NOT EXISTS requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    model_id INTEGER NOT NULL,
    prompt_hash TEXT,
    tokens_in INTEGER,
    tokens_out INTEGER,
    latency_ms INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (model_id) REFERENCES models(id)
);

-- Routing rules table
CREATE TABLE IF NOT EXISTS routing_rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    condition TEXT NOT NULL, -- JSON condition like {"min_tokens": 100, "type": "creative"}
    preferred_model INTEGER,
    fallback_model INTEGER,
    FOREIGN KEY (preferred_model) REFERENCES models(id),
    FOREIGN KEY (fallback_model) REFERENCES models(id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_requests_model ON requests(model_id);
CREATE INDEX IF NOT EXISTS idx_requests_created ON requests(created_at);
CREATE INDEX IF NOT EXISTS idx_models_provider ON models(provider);

-- Seed with Workers AI models
INSERT OR IGNORE INTO models (name, provider, endpoint, cost_per_token, speed_ms) VALUES
    ('llama-3.2-3b-instruct', 'workers-ai', '@cf/meta/llama-3.2-3b-instruct', 0.0, 150),
    ('llama-3.1-8b-instruct', 'workers-ai', '@cf/meta/llama-3.1-8b-instruct', 0.0, 200),
    ('mistral-7b-instruct', 'workers-ai', '@cf/mistral/mistral-7b-instruct-v0.1', 0.0, 180),
    ('whisper', 'workers-ai', '@cf/openai/whisper', 0.0, 1000),
    ('stable-diffusion-xl', 'workers-ai', '@cf/stabilityai/stable-diffusion-xl-base-1.0', 0.0, 3000);

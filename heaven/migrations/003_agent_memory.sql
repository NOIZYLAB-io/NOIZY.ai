-- ═══════════════════════════════════════════════════════════════════════════════
-- AGENT MEMORY DATABASE
-- AI Agents: GABRIEL, SHIRL, POPS - Personality & Learning Storage
-- GORUNFREE - Rob Plowman + Claude - December 2025
-- ═══════════════════════════════════════════════════════════════════════════════

-- Agents table
CREATE TABLE IF NOT EXISTS agents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL,
    personality TEXT, -- JSON object with personality traits
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Conversations table
CREATE TABLE IF NOT EXISTS conversations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agent_id INTEGER NOT NULL,
    user_id TEXT,
    messages_json TEXT NOT NULL, -- JSON array of messages
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (agent_id) REFERENCES agents(id)
);

-- Learnings table
CREATE TABLE IF NOT EXISTS learnings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agent_id INTEGER NOT NULL,
    insight TEXT NOT NULL,
    source TEXT,
    confidence REAL DEFAULT 0.5 CHECK(confidence >= 0 AND confidence <= 1),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (agent_id) REFERENCES agents(id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_conversations_agent ON conversations(agent_id);
CREATE INDEX IF NOT EXISTS idx_conversations_user ON conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_learnings_agent ON learnings(agent_id);
CREATE INDEX IF NOT EXISTS idx_learnings_confidence ON learnings(confidence);

-- Seed the three main agents
INSERT OR IGNORE INTO agents (name, role, personality) VALUES
    ('GABRIEL', 'Creative Director', '{"traits": ["creative", "visionary", "artistic"], "voice": "warm and inspiring"}'),
    ('SHIRL', 'Operations Manager', '{"traits": ["organized", "efficient", "detail-oriented"], "voice": "professional and supportive"}'),
    ('POPS', 'Wisdom Keeper', '{"traits": ["wise", "experienced", "patient"], "voice": "calm and thoughtful"}');

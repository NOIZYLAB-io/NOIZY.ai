-- ═══════════════════════════════════════════════════════════════════════════
-- AGENT MEMORY - AI AGENT STATE & LEARNING
-- Persistent memory for NOIZY.AI AI agents
-- ═══════════════════════════════════════════════════════════════════════════

-- Agent Profiles
CREATE TABLE IF NOT EXISTS agents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agent_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL, -- 'codemaster', 'support', 'creative', 'analyst'
    model TEXT, -- 'claude-3-opus', 'gpt-4', 'gemini-pro'
    system_prompt TEXT,
    personality TEXT, -- JSON defining agent personality traits
    capabilities TEXT, -- JSON array of what agent can do
    memory_enabled BOOLEAN DEFAULT TRUE,
    learning_enabled BOOLEAN DEFAULT TRUE,
    status TEXT DEFAULT 'active', -- active, paused, retired
    total_interactions INTEGER DEFAULT 0,
    success_rate REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Conversations
CREATE TABLE IF NOT EXISTS conversations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conversation_id TEXT UNIQUE NOT NULL,
    agent_id TEXT NOT NULL,
    user_id TEXT,
    session_id TEXT,
    platform TEXT, -- 'codemaster', 'noizyvox', 'noizylab', 'admin'
    title TEXT,
    summary TEXT,
    status TEXT DEFAULT 'active', -- active, archived, deleted
    message_count INTEGER DEFAULT 0,
    started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_message_at DATETIME,
    ended_at DATETIME,
    metadata TEXT, -- JSON for extra context
    FOREIGN KEY (agent_id) REFERENCES agents(agent_id)
);

-- Messages
CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    message_id TEXT UNIQUE NOT NULL,
    conversation_id TEXT NOT NULL,
    role TEXT NOT NULL, -- 'user', 'assistant', 'system', 'tool'
    content TEXT NOT NULL,
    tokens_used INTEGER,
    model TEXT,
    tool_calls TEXT, -- JSON array of tool calls made
    tool_results TEXT, -- JSON array of tool results
    latency_ms INTEGER,
    feedback TEXT, -- 'positive', 'negative', null
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (conversation_id) REFERENCES conversations(conversation_id)
);

-- Long-term Memory (facts, preferences, learned info)
CREATE TABLE IF NOT EXISTS memories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    memory_id TEXT UNIQUE NOT NULL,
    agent_id TEXT NOT NULL,
    user_id TEXT,
    type TEXT NOT NULL, -- 'fact', 'preference', 'context', 'instruction', 'learned'
    category TEXT, -- 'personal', 'technical', 'project', 'domain'
    content TEXT NOT NULL,
    importance REAL DEFAULT 0.5, -- 0-1 scale
    confidence REAL DEFAULT 1.0, -- 0-1 scale
    source TEXT, -- where this memory came from
    last_accessed DATETIME,
    access_count INTEGER DEFAULT 0,
    embedding TEXT, -- Vector embedding for semantic search
    expires_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (agent_id) REFERENCES agents(agent_id)
);

-- Skills/Capabilities Learned
CREATE TABLE IF NOT EXISTS learned_skills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agent_id TEXT NOT NULL,
    skill_name TEXT NOT NULL,
    skill_type TEXT, -- 'api', 'domain', 'tool', 'pattern'
    description TEXT,
    success_examples TEXT, -- JSON array of successful uses
    failure_examples TEXT, -- JSON array of failures to avoid
    usage_count INTEGER DEFAULT 0,
    success_rate REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (agent_id) REFERENCES agents(agent_id),
    UNIQUE(agent_id, skill_name)
);

-- User Profiles (what agent knows about users)
CREATE TABLE IF NOT EXISTS user_profiles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT UNIQUE NOT NULL,
    name TEXT,
    preferences TEXT, -- JSON of user preferences
    communication_style TEXT, -- 'formal', 'casual', 'technical'
    timezone TEXT,
    language TEXT DEFAULT 'en',
    expertise_level TEXT, -- 'beginner', 'intermediate', 'expert'
    topics_of_interest TEXT, -- JSON array
    interaction_count INTEGER DEFAULT 0,
    last_interaction DATETIME,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Feedback & Learning Events
CREATE TABLE IF NOT EXISTS learning_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agent_id TEXT NOT NULL,
    event_type TEXT NOT NULL, -- 'success', 'failure', 'correction', 'feedback'
    context TEXT, -- What was happening
    action_taken TEXT, -- What the agent did
    outcome TEXT, -- What happened
    lesson_learned TEXT, -- What to do differently
    applied_to_memory BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (agent_id) REFERENCES agents(agent_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_conversations_agent ON conversations(agent_id);
CREATE INDEX IF NOT EXISTS idx_conversations_user ON conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_memories_agent ON memories(agent_id);
CREATE INDEX IF NOT EXISTS idx_memories_type ON memories(type);
CREATE INDEX IF NOT EXISTS idx_memories_user ON memories(user_id);
CREATE INDEX IF NOT EXISTS idx_learning_agent ON learning_events(agent_id);

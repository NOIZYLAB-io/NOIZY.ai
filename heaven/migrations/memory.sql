-- ═══════════════════════════════════════════════════════════════════════════════
--
--   Agent Memory Database Schema
--
--   Database: agent-memory
--
--   Stores conversation history, learnings, and agent state
--
--   GORUNFREE - Rob Plowman + Claude - December 2025
--
-- ═══════════════════════════════════════════════════════════════════════════════

-- Conversations - chat history for each agent
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  agent TEXT NOT NULL,
  user_id TEXT,
  messages TEXT NOT NULL,  -- JSON array of messages
  summary TEXT,            -- Summarized version for long conversations
  created_at TEXT,
  updated_at TEXT NOT NULL
);

-- Learnings - things the agents learn and remember
CREATE TABLE IF NOT EXISTS learnings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent TEXT NOT NULL,
  content TEXT NOT NULL,
  source TEXT,             -- conversation, explicit, observation
  category TEXT,           -- customer, preference, procedure, etc.
  confidence REAL DEFAULT 0.5,
  times_used INTEGER DEFAULT 0,
  last_used TEXT,
  created_at TEXT NOT NULL
);

-- Agents - agent configurations and state
CREATE TABLE IF NOT EXISTS agents (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT,
  system_prompt TEXT,
  personality TEXT,
  capabilities TEXT,       -- JSON array
  status TEXT DEFAULT 'active',
  last_active TEXT,
  created_at TEXT NOT NULL
);

-- Agent state - key-value store for agent-specific data
CREATE TABLE IF NOT EXISTS agent_state (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent TEXT NOT NULL,
  key TEXT NOT NULL,
  value TEXT,
  expires_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT,
  UNIQUE(agent, key)
);

-- User profiles - information about users interacting with agents
CREATE TABLE IF NOT EXISTS user_profiles (
  id TEXT PRIMARY KEY,
  name TEXT,
  email TEXT,
  preferences TEXT,        -- JSON object
  context TEXT,            -- JSON object with relevant context
  created_at TEXT NOT NULL,
  updated_at TEXT
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_conversations_agent ON conversations(agent);
CREATE INDEX IF NOT EXISTS idx_conversations_user ON conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_conversations_updated ON conversations(updated_at);
CREATE INDEX IF NOT EXISTS idx_learnings_agent ON learnings(agent);
CREATE INDEX IF NOT EXISTS idx_learnings_category ON learnings(category);
CREATE INDEX IF NOT EXISTS idx_learnings_confidence ON learnings(confidence);
CREATE INDEX IF NOT EXISTS idx_agent_state_agent ON agent_state(agent);
CREATE INDEX IF NOT EXISTS idx_agent_state_key ON agent_state(agent, key);

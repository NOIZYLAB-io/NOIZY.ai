-- ================================================================
-- Agent Memory Database Schema
-- Database: agent-memory
-- ================================================================

-- Conversations table - chat history
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  agent TEXT NOT NULL,
  user_id TEXT,
  messages TEXT NOT NULL,
  summary TEXT,
  created_at TEXT,
  updated_at TEXT NOT NULL
);

-- Learnings table - extracted knowledge
CREATE TABLE IF NOT EXISTS learnings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent TEXT NOT NULL,
  content TEXT NOT NULL,
  source TEXT,
  category TEXT,
  confidence REAL DEFAULT 0.5,
  used_count INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT
);

-- Agents table - agent configurations
CREATE TABLE IF NOT EXISTS agents (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT,
  system_prompt TEXT,
  personality TEXT,
  capabilities TEXT,
  active INTEGER DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT
);

-- Memory cells - structured memory storage
CREATE TABLE IF NOT EXISTS memcells (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent TEXT NOT NULL,
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  type TEXT DEFAULT 'fact',
  importance REAL DEFAULT 0.5,
  expires_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT,
  UNIQUE(agent, key)
);

-- User preferences
CREATE TABLE IF NOT EXISTS preferences (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  preference_key TEXT NOT NULL,
  preference_value TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT,
  UNIQUE(user_id, preference_key)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_conversations_agent ON conversations(agent);
CREATE INDEX IF NOT EXISTS idx_conversations_user ON conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_conversations_updated ON conversations(updated_at);
CREATE INDEX IF NOT EXISTS idx_learnings_agent ON learnings(agent);
CREATE INDEX IF NOT EXISTS idx_learnings_confidence ON learnings(confidence);
CREATE INDEX IF NOT EXISTS idx_learnings_category ON learnings(category);
CREATE INDEX IF NOT EXISTS idx_memcells_agent ON memcells(agent);
CREATE INDEX IF NOT EXISTS idx_memcells_key ON memcells(key);
CREATE INDEX IF NOT EXISTS idx_preferences_user ON preferences(user_id);

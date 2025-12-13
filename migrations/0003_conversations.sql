-- Migration: 0003_conversations
-- NOIZY.ai Conversation & Message Schema

CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    organization_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
    agent_id TEXT NOT NULL DEFAULT 'nova',
    title TEXT,
    summary TEXT,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'archived', 'deleted')),
    channel TEXT DEFAULT 'web' CHECK (channel IN ('web', 'voice', 'sms', 'email', 'api')),
    sentiment_score REAL,
    total_messages INTEGER DEFAULT 0,
    total_tokens INTEGER DEFAULT 0,
    last_message_at TEXT,
    metadata TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_convos_user ON conversations(user_id);
CREATE INDEX idx_convos_org ON conversations(organization_id);
CREATE INDEX idx_convos_agent ON conversations(agent_id);
CREATE INDEX idx_convos_status ON conversations(status);
CREATE INDEX idx_convos_created ON conversations(created_at);

CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system', 'tool')),
    content TEXT NOT NULL,
    content_type TEXT DEFAULT 'text' CHECK (content_type IN ('text', 'audio', 'image', 'file', 'tool_call', 'tool_result')),
    token_count INTEGER DEFAULT 0,
    model TEXT,
    tool_calls TEXT,
    tool_results TEXT,
    attachments TEXT DEFAULT '[]',
    sentiment TEXT,
    flagged INTEGER DEFAULT 0,
    edited INTEGER DEFAULT 0,
    metadata TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_messages_convo ON messages(conversation_id);
CREATE INDEX idx_messages_role ON messages(role);
CREATE INDEX idx_messages_created ON messages(created_at);

CREATE TABLE IF NOT EXISTS message_feedback (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rating INTEGER CHECK (rating BETWEEN 1 AND 5),
    feedback_type TEXT CHECK (feedback_type IN ('helpful', 'not_helpful', 'incorrect', 'offensive', 'other')),
    comment TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_feedback_message ON message_feedback(message_id);

CREATE TABLE IF NOT EXISTS conversation_tags (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    tag TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    UNIQUE(conversation_id, tag)
);

CREATE INDEX idx_convo_tags_convo ON conversation_tags(conversation_id);
CREATE INDEX idx_convo_tags_tag ON conversation_tags(tag);

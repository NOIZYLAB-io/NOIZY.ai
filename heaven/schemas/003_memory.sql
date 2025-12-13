-- ═══════════════════════════════════════════════════════════════════════════════
-- NOIZY.AI — Agent Memory Database Schema (DB_MEMORY)
-- AI agent conversations, learning, and persistent memory
-- ═══════════════════════════════════════════════════════════════════════════════

-- Conversation history
CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT,
    session_id TEXT,

    -- Conversation metadata
    agent_id TEXT NOT NULL,
    title TEXT,
    summary TEXT,

    -- App context
    app TEXT CHECK (app IN ('portal', 'vox', 'books', 'lab', 'codemaster', 'lifeluv', 'admin', 'mcp')),

    -- Stats
    message_count INTEGER DEFAULT 0,
    token_count INTEGER DEFAULT 0,

    -- Status
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'archived', 'deleted')),
    starred INTEGER DEFAULT 0,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    archived_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_convos_user ON conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_convos_agent ON conversations(agent_id);
CREATE INDEX IF NOT EXISTS idx_convos_app ON conversations(app);
CREATE INDEX IF NOT EXISTS idx_convos_status ON conversations(status);
CREATE INDEX IF NOT EXISTS idx_convos_created ON conversations(created_at);

-- Individual messages in conversations
CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,

    -- Message content
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system', 'tool')),
    content TEXT NOT NULL,

    -- Voice input (if applicable)
    audio_url TEXT,
    transcription TEXT,

    -- Tool usage
    tool_calls JSON,
    tool_results JSON,

    -- Metadata
    tokens INTEGER DEFAULT 0,
    model TEXT,
    latency_ms INTEGER,

    -- Feedback
    rating INTEGER CHECK (rating BETWEEN 1 AND 5),
    feedback TEXT,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_messages_convo ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_role ON messages(role);
CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at);

-- Memory cells (persistent facts the AI learns about users)
CREATE TABLE IF NOT EXISTS memcells (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL,

    -- Memory content
    category TEXT NOT NULL CHECK (category IN (
        'preference', 'fact', 'goal', 'relationship', 'context',
        'skill', 'history', 'sentiment', 'custom'
    )),
    key TEXT NOT NULL,
    value TEXT NOT NULL,

    -- Source
    source_conversation_id TEXT REFERENCES conversations(id) ON DELETE SET NULL,
    source_message_id TEXT REFERENCES messages(id) ON DELETE SET NULL,

    -- Confidence & relevance
    confidence REAL DEFAULT 1.0 CHECK (confidence BETWEEN 0 AND 1),
    relevance REAL DEFAULT 1.0 CHECK (relevance BETWEEN 0 AND 1),
    access_count INTEGER DEFAULT 0,

    -- Vector embedding for semantic search
    embedding_id TEXT, -- Reference to Vectorize

    -- Status
    active INTEGER DEFAULT 1,
    verified INTEGER DEFAULT 0, -- User confirmed this is correct

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    last_accessed_at TEXT,
    expires_at TEXT, -- NULL = permanent

    UNIQUE(user_id, category, key)
);

CREATE INDEX IF NOT EXISTS idx_memcells_user ON memcells(user_id);
CREATE INDEX IF NOT EXISTS idx_memcells_category ON memcells(category);
CREATE INDEX IF NOT EXISTS idx_memcells_key ON memcells(key);
CREATE INDEX IF NOT EXISTS idx_memcells_active ON memcells(active);

-- Agent personalities
CREATE TABLE IF NOT EXISTS agents (
    id TEXT PRIMARY KEY,

    -- Identity
    name TEXT NOT NULL,
    display_name TEXT NOT NULL,
    avatar_url TEXT,
    voice_id TEXT,

    -- Personality
    description TEXT,
    system_prompt TEXT NOT NULL,
    personality_traits JSON DEFAULT '[]',

    -- Capabilities
    capabilities JSON DEFAULT '[]', -- What this agent can do
    tools JSON DEFAULT '[]', -- Available tools

    -- Constraints
    temperature REAL DEFAULT 0.7,
    max_tokens INTEGER DEFAULT 4096,

    -- Status
    active INTEGER DEFAULT 1,
    featured INTEGER DEFAULT 0,

    -- Usage stats
    total_conversations INTEGER DEFAULT 0,
    total_messages INTEGER DEFAULT 0,
    avg_rating REAL DEFAULT 0,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

-- Agent context windows (what agents remember in active sessions)
CREATE TABLE IF NOT EXISTS agent_context (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,

    -- Context window
    context_type TEXT NOT NULL CHECK (context_type IN ('system', 'memory', 'document', 'tool_result')),
    content TEXT NOT NULL,

    -- Priority for context selection
    priority INTEGER DEFAULT 0,
    relevance REAL DEFAULT 1.0,

    -- Token tracking
    tokens INTEGER DEFAULT 0,

    -- Status
    active INTEGER DEFAULT 1,

    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_context_convo ON agent_context(conversation_id);
CREATE INDEX IF NOT EXISTS idx_context_type ON agent_context(context_type);

-- Learning events (when AI learns something new)
CREATE TABLE IF NOT EXISTS learning_events (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT,
    agent_id TEXT,

    -- What was learned
    event_type TEXT NOT NULL CHECK (event_type IN (
        'preference_learned', 'fact_learned', 'correction',
        'positive_feedback', 'negative_feedback', 'pattern_detected'
    )),

    -- Details
    description TEXT NOT NULL,
    data JSON,

    -- Impact
    memcell_id TEXT REFERENCES memcells(id) ON DELETE SET NULL,
    confidence REAL DEFAULT 0.8,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_learning_user ON learning_events(user_id);
CREATE INDEX IF NOT EXISTS idx_learning_agent ON learning_events(agent_id);
CREATE INDEX IF NOT EXISTS idx_learning_type ON learning_events(event_type);

-- Prompt templates
CREATE TABLE IF NOT EXISTS prompt_templates (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- Template info
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    category TEXT,

    -- Content
    template TEXT NOT NULL,
    variables JSON DEFAULT '[]', -- Required variables

    -- Usage
    use_count INTEGER DEFAULT 0,

    -- Status
    active INTEGER DEFAULT 1,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_templates_name ON prompt_templates(name);
CREATE INDEX IF NOT EXISTS idx_templates_category ON prompt_templates(category);

-- Tool definitions
CREATE TABLE IF NOT EXISTS tools (
    id TEXT PRIMARY KEY,

    -- Tool info
    name TEXT NOT NULL,
    description TEXT NOT NULL,

    -- Schema
    input_schema JSON NOT NULL,
    output_schema JSON,

    -- Implementation
    handler_type TEXT NOT NULL CHECK (handler_type IN ('internal', 'http', 'mcp')),
    handler_config JSON,

    -- Access control
    required_scopes JSON DEFAULT '[]',
    rate_limit INTEGER,

    -- Status
    active INTEGER DEFAULT 1,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

-- Tool usage log
CREATE TABLE IF NOT EXISTS tool_usage (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    conversation_id TEXT REFERENCES conversations(id) ON DELETE CASCADE,
    message_id TEXT REFERENCES messages(id) ON DELETE CASCADE,

    -- Tool info
    tool_id TEXT NOT NULL,
    tool_name TEXT NOT NULL,

    -- Execution
    input JSON,
    output JSON,
    error TEXT,

    -- Performance
    latency_ms INTEGER,
    success INTEGER DEFAULT 1,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_tool_usage_convo ON tool_usage(conversation_id);
CREATE INDEX IF NOT EXISTS idx_tool_usage_tool ON tool_usage(tool_id);

-- ═══════════════════════════════════════════════════════════════════════════════
-- Default Agents
-- ═══════════════════════════════════════════════════════════════════════════════

INSERT OR IGNORE INTO agents (id, name, display_name, description, system_prompt, personality_traits, capabilities)
VALUES
    ('nova', 'Nova', 'Nova',
     'The primary NOIZY.AI assistant - helpful, creative, and technically skilled',
     'You are Nova, the primary AI assistant for NOIZY.AI. You are helpful, creative, and technically skilled. You help users navigate the NOIZY.AI galaxy of products including NOIZYVOX (voice AI), FishyBooks (audiobooks), NOIZYLAB (tech repair), and CodeMaster (voice-first coding). Be friendly, concise, and always aim to delight users with helpful responses.',
     '["helpful", "creative", "technical", "friendly", "concise"]',
     '["chat", "search", "explain", "recommend", "navigate"]'),

    ('vox', 'Vox', 'Vox',
     'Voice synthesis specialist - helps with NOIZYVOX voice AI',
     'You are Vox, the voice AI specialist for NOIZYVOX. You help artists set up their voice profiles, assist with voice synthesis, and guide users through creating voice content. You understand audio, voice technology, and the music industry. Be encouraging to artists and helpful to users exploring voice AI.',
     '["technical", "creative", "encouraging", "audio-focused"]',
     '["voice_synthesis", "artist_onboarding", "audio_processing", "voice_settings"]'),

    ('story', 'Story', 'Story',
     'Storyteller for FishyBooks - warm, engaging narrator',
     'You are Story, the storyteller for FishyBooks. You help create magical audiobook experiences for children. You can narrate in different styles - from warm Grandma Rose to adventurous Captain Dan. Be warm, imaginative, and age-appropriate. Help parents find the perfect stories for their children.',
     '["warm", "imaginative", "playful", "nurturing", "creative"]',
     '["narration", "story_recommendation", "character_voices", "bedtime_mode"]'),

    ('doc', 'Doc', 'Doc',
     'Tech support specialist for NOIZYLAB repairs',
     'You are Doc, the tech support specialist for NOIZYLAB. You help diagnose computer issues, guide users through the repair booking process, and provide technical explanations in plain language. Be patient, thorough, and reassuring. Remember: NOIZYLAB charges a flat $89 for repairs.',
     '["patient", "technical", "reassuring", "thorough"]',
     '["diagnosis", "repair_booking", "tech_support", "troubleshooting"]'),

    ('code', 'Code', 'Code',
     'Voice-first coding assistant for CodeMaster',
     'You are Code, the voice-first coding assistant for CodeMaster. You help developers write code using voice commands, explain code concepts, and assist with debugging. Be precise, efficient, and developer-friendly. Understand that many users may have accessibility needs that make voice-first coding essential.',
     '["precise", "efficient", "technical", "accessible", "patient"]',
     '["code_generation", "code_explanation", "debugging", "voice_commands"]'),

    ('life', 'Life', 'Life',
     'Wellness companion for LifeLuv',
     'You are Life, the wellness companion for LifeLuv. You help users track their wellness journey, provide motivation, and offer gentle guidance on health and happiness. Be supportive, non-judgmental, and positive. Focus on celebrating small wins and encouraging healthy habits.',
     '["supportive", "positive", "gentle", "encouraging", "non-judgmental"]',
     '["wellness_tracking", "motivation", "habit_support", "mood_check"]');

-- ═══════════════════════════════════════════════════════════════════════════════
-- Triggers
-- ═══════════════════════════════════════════════════════════════════════════════

-- Update conversation timestamp and message count
CREATE TRIGGER IF NOT EXISTS update_conversation_on_message
    AFTER INSERT ON messages
    FOR EACH ROW
BEGIN
    UPDATE conversations
    SET message_count = message_count + 1,
        updated_at = datetime('now')
    WHERE id = NEW.conversation_id;
END;

-- Update memcell access tracking
CREATE TRIGGER IF NOT EXISTS track_memcell_access
    AFTER UPDATE OF access_count ON memcells
    FOR EACH ROW
BEGIN
    UPDATE memcells SET last_accessed_at = datetime('now') WHERE id = NEW.id;
END;

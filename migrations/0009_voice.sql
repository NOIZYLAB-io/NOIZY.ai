-- Migration: 0009_voice
-- NOIZY.ai Voice & Audio Schema

CREATE TABLE IF NOT EXISTS voice_profiles (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    provider TEXT DEFAULT 'elevenlabs' CHECK (provider IN ('elevenlabs', 'openai', 'azure', 'google', 'custom')),
    voice_id TEXT NOT NULL,
    language TEXT DEFAULT 'en-US',
    gender TEXT CHECK (gender IN ('male', 'female', 'neutral')),
    style TEXT,
    pitch REAL DEFAULT 1.0,
    speed REAL DEFAULT 1.0,
    stability REAL DEFAULT 0.5,
    similarity_boost REAL DEFAULT 0.75,
    is_default INTEGER DEFAULT 0,
    is_cloned INTEGER DEFAULT 0,
    sample_url TEXT,
    settings TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_voice_profiles_user ON voice_profiles(user_id);

CREATE TABLE IF NOT EXISTS voice_calls (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    organization_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    contact_id TEXT REFERENCES contacts(id) ON DELETE SET NULL,
    conversation_id TEXT REFERENCES conversations(id) ON DELETE SET NULL,
    agent_id TEXT NOT NULL DEFAULT 'nova',
    direction TEXT NOT NULL CHECK (direction IN ('inbound', 'outbound')),
    from_number TEXT NOT NULL,
    to_number TEXT NOT NULL,
    status TEXT DEFAULT 'initiated' CHECK (status IN ('initiated', 'ringing', 'in_progress', 'completed', 'busy', 'no_answer', 'failed', 'canceled')),
    provider TEXT DEFAULT 'twilio' CHECK (provider IN ('twilio', 'vonage', 'plivo', 'telnyx')),
    provider_call_id TEXT,
    started_at TEXT,
    answered_at TEXT,
    ended_at TEXT,
    duration INTEGER,
    recording_url TEXT,
    recording_duration INTEGER,
    transcription TEXT,
    sentiment TEXT,
    summary TEXT,
    price REAL,
    currency TEXT DEFAULT 'USD',
    hangup_cause TEXT,
    error_code TEXT,
    error_message TEXT,
    metadata TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_calls_org ON voice_calls(organization_id);
CREATE INDEX idx_calls_user ON voice_calls(user_id);
CREATE INDEX idx_calls_contact ON voice_calls(contact_id);
CREATE INDEX idx_calls_convo ON voice_calls(conversation_id);
CREATE INDEX idx_calls_status ON voice_calls(status);
CREATE INDEX idx_calls_created ON voice_calls(created_at);

CREATE TABLE IF NOT EXISTS voice_recordings (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    call_id TEXT REFERENCES voice_calls(id) ON DELETE CASCADE,
    conversation_id TEXT REFERENCES conversations(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    file_url TEXT NOT NULL,
    file_key TEXT NOT NULL,
    file_size INTEGER,
    duration INTEGER,
    format TEXT DEFAULT 'mp3' CHECK (format IN ('mp3', 'wav', 'ogg', 'webm')),
    sample_rate INTEGER DEFAULT 16000,
    channels INTEGER DEFAULT 1,
    transcription TEXT,
    transcription_status TEXT DEFAULT 'pending' CHECK (transcription_status IN ('pending', 'processing', 'completed', 'failed')),
    is_processed INTEGER DEFAULT 0,
    metadata TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_recordings_call ON voice_recordings(call_id);
CREATE INDEX idx_recordings_user ON voice_recordings(user_id);
CREATE INDEX idx_recordings_convo ON voice_recordings(conversation_id);

CREATE TABLE IF NOT EXISTS voice_commands (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    description TEXT,
    trigger_phrases TEXT NOT NULL DEFAULT '[]',
    action_type TEXT NOT NULL CHECK (action_type IN ('webhook', 'function', 'response', 'transfer', 'hangup')),
    action_config TEXT NOT NULL DEFAULT '{}',
    response_template TEXT,
    is_active INTEGER DEFAULT 1,
    priority INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    UNIQUE(organization_id, slug)
);

CREATE INDEX idx_voice_commands_org ON voice_commands(organization_id);
CREATE INDEX idx_voice_commands_slug ON voice_commands(slug);

CREATE TABLE IF NOT EXISTS ivr_menus (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    greeting_text TEXT,
    greeting_audio_url TEXT,
    timeout_seconds INTEGER DEFAULT 10,
    max_retries INTEGER DEFAULT 3,
    invalid_input_text TEXT DEFAULT 'Sorry, I didn''t understand that.',
    timeout_text TEXT DEFAULT 'I didn''t hear anything.',
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    UNIQUE(organization_id, slug)
);

CREATE INDEX idx_ivr_org ON ivr_menus(organization_id);

CREATE TABLE IF NOT EXISTS ivr_options (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    menu_id TEXT NOT NULL REFERENCES ivr_menus(id) ON DELETE CASCADE,
    digit TEXT NOT NULL,
    description TEXT,
    action_type TEXT NOT NULL CHECK (action_type IN ('menu', 'agent', 'transfer', 'voicemail', 'webhook', 'hangup')),
    action_target TEXT,
    action_config TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now')),
    UNIQUE(menu_id, digit)
);

CREATE INDEX idx_ivr_options_menu ON ivr_options(menu_id);

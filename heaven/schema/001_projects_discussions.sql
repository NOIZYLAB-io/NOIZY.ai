-- ═══════════════════════════════════════════════════════════════════════════════
-- NOIZY.AI GALAXY — PROJECTS & DISCUSSIONS SCHEMA
-- DB_MEMORY (agent-memory) database
-- ═══════════════════════════════════════════════════════════════════════════════

-- Projects table
CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    color TEXT DEFAULT '#6366f1',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

-- Discussions table (conversations, notes, specs, etc.)
CREATE TABLE IF NOT EXISTS discussions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    type TEXT DEFAULT 'conversation' CHECK(type IN ('conversation', 'decision', 'spec', 'note', 'bug', 'feature')),
    content TEXT,
    summary TEXT,
    source TEXT,
    archived INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- Code blocks extracted from discussions
CREATE TABLE IF NOT EXISTS code_blocks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    discussion_id INTEGER,
    project_id INTEGER NOT NULL,
    language TEXT,
    filename TEXT,
    code TEXT NOT NULL,
    description TEXT,
    line_start INTEGER,
    line_end INTEGER,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (discussion_id) REFERENCES discussions(id) ON DELETE SET NULL,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- Decisions made during discussions
CREATE TABLE IF NOT EXISTS decisions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    discussion_id INTEGER,
    project_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    rationale TEXT,
    status TEXT DEFAULT 'accepted' CHECK(status IN ('proposed', 'accepted', 'rejected', 'superseded')),
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (discussion_id) REFERENCES discussions(id) ON DELETE SET NULL,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- Todos/tasks extracted from discussions
CREATE TABLE IF NOT EXISTS todos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    discussion_id INTEGER,
    project_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    priority TEXT DEFAULT 'medium' CHECK(priority IN ('low', 'medium', 'high', 'critical')),
    completed INTEGER DEFAULT 0,
    completed_at TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (discussion_id) REFERENCES discussions(id) ON DELETE SET NULL,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- Full-text search virtual table for discussions
CREATE VIRTUAL TABLE IF NOT EXISTS discussions_fts USING fts5(
    title,
    content,
    summary,
    content='discussions',
    content_rowid='id'
);

-- Triggers to keep FTS in sync
CREATE TRIGGER IF NOT EXISTS discussions_ai AFTER INSERT ON discussions BEGIN
    INSERT INTO discussions_fts(rowid, title, content, summary)
    VALUES (NEW.id, NEW.title, NEW.content, NEW.summary);
END;

CREATE TRIGGER IF NOT EXISTS discussions_ad AFTER DELETE ON discussions BEGIN
    INSERT INTO discussions_fts(discussions_fts, rowid, title, content, summary)
    VALUES ('delete', OLD.id, OLD.title, OLD.content, OLD.summary);
END;

CREATE TRIGGER IF NOT EXISTS discussions_au AFTER UPDATE ON discussions BEGIN
    INSERT INTO discussions_fts(discussions_fts, rowid, title, content, summary)
    VALUES ('delete', OLD.id, OLD.title, OLD.content, OLD.summary);
    INSERT INTO discussions_fts(rowid, title, content, summary)
    VALUES (NEW.id, NEW.title, NEW.content, NEW.summary);
END;

-- Full-text search for code blocks
CREATE VIRTUAL TABLE IF NOT EXISTS code_blocks_fts USING fts5(
    code,
    description,
    filename,
    content='code_blocks',
    content_rowid='id'
);

CREATE TRIGGER IF NOT EXISTS code_blocks_ai AFTER INSERT ON code_blocks BEGIN
    INSERT INTO code_blocks_fts(rowid, code, description, filename)
    VALUES (NEW.id, NEW.code, NEW.description, NEW.filename);
END;

CREATE TRIGGER IF NOT EXISTS code_blocks_ad AFTER DELETE ON code_blocks BEGIN
    INSERT INTO code_blocks_fts(code_blocks_fts, rowid, code, description, filename)
    VALUES ('delete', OLD.id, OLD.code, OLD.description, OLD.filename);
END;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_discussions_project ON discussions(project_id);
CREATE INDEX IF NOT EXISTS idx_discussions_type ON discussions(type);
CREATE INDEX IF NOT EXISTS idx_discussions_archived ON discussions(archived);
CREATE INDEX IF NOT EXISTS idx_code_blocks_project ON code_blocks(project_id);
CREATE INDEX IF NOT EXISTS idx_code_blocks_language ON code_blocks(language);
CREATE INDEX IF NOT EXISTS idx_decisions_project ON decisions(project_id);
CREATE INDEX IF NOT EXISTS idx_todos_project ON todos(project_id);
CREATE INDEX IF NOT EXISTS idx_todos_completed ON todos(completed);

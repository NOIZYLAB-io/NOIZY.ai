-- ═══════════════════════════════════════════════════════════════════════════
-- 10CC PIPELINE
-- Music Project Production Pipeline
-- ═══════════════════════════════════════════════════════════════════════════

-- Projects (Albums, EPs, Singles, Soundtracks)
CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    type TEXT NOT NULL, -- 'album', 'ep', 'single', 'soundtrack', 'compilation'
    artist TEXT,
    genre TEXT,
    subgenre TEXT,
    status TEXT DEFAULT 'planning', -- planning, pre_production, recording, mixing, mastering, complete, released
    release_type TEXT, -- 'major', 'indie', 'self', 'sync'
    target_release_date DATE,
    actual_release_date DATE,
    track_count INTEGER,
    total_duration_seconds INTEGER,
    budget REAL,
    spent REAL DEFAULT 0,
    label TEXT,
    distributor TEXT,
    description TEXT,
    cover_art_url TEXT,
    metadata TEXT, -- JSON for additional data
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Tracks
CREATE TABLE IF NOT EXISTS tracks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    track_number INTEGER,
    title TEXT NOT NULL,
    duration_seconds INTEGER,
    bpm INTEGER,
    key_signature TEXT,
    time_signature TEXT DEFAULT '4/4',
    status TEXT DEFAULT 'idea', -- idea, demo, pre_production, tracking, editing, mixing, mastering, complete
    version INTEGER DEFAULT 1,
    lyrics TEXT,
    lyrics_status TEXT, -- 'none', 'draft', 'final'
    songwriter_credits TEXT, -- JSON array
    producer_credits TEXT, -- JSON array
    isrc TEXT, -- International Standard Recording Code
    notes TEXT,
    file_path TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id)
);

-- Recording Sessions
CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    track_id INTEGER,
    session_date DATE NOT NULL,
    start_time TIME,
    end_time TIME,
    duration_hours REAL,
    type TEXT NOT NULL, -- 'tracking', 'overdub', 'mixing', 'mastering', 'editing'
    studio TEXT,
    engineer TEXT,
    musicians TEXT, -- JSON array of {name, instrument}
    hourly_rate REAL,
    total_cost REAL,
    notes TEXT,
    files_created TEXT, -- JSON array of file paths
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id),
    FOREIGN KEY (track_id) REFERENCES tracks(id)
);

-- Tasks / To-Dos
CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    track_id INTEGER,
    title TEXT NOT NULL,
    description TEXT,
    type TEXT, -- 'recording', 'mixing', 'mastering', 'admin', 'creative', 'delivery'
    status TEXT DEFAULT 'pending', -- pending, in_progress, blocked, completed
    priority TEXT DEFAULT 'normal', -- low, normal, high, urgent
    assigned_to TEXT,
    due_date DATE,
    completed_at DATETIME,
    dependencies TEXT, -- JSON array of task IDs
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id),
    FOREIGN KEY (track_id) REFERENCES tracks(id)
);

-- Collaborators
CREATE TABLE IF NOT EXISTS collaborators (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    role TEXT NOT NULL, -- 'artist', 'producer', 'engineer', 'musician', 'songwriter', 'mixer', 'mastering'
    email TEXT,
    phone TEXT,
    rate_type TEXT, -- 'hourly', 'flat', 'points', 'royalty'
    rate_amount REAL,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Project Collaborators (junction)
CREATE TABLE IF NOT EXISTS project_collaborators (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    collaborator_id INTEGER NOT NULL,
    role TEXT NOT NULL,
    tracks TEXT, -- JSON array of track IDs, null for all
    agreement_status TEXT, -- 'pending', 'signed', 'none'
    payment_status TEXT DEFAULT 'pending', -- pending, partial, paid
    amount_due REAL,
    amount_paid REAL DEFAULT 0,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id),
    FOREIGN KEY (collaborator_id) REFERENCES collaborators(id)
);

-- Files / Assets
CREATE TABLE IF NOT EXISTS files (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    track_id INTEGER,
    filename TEXT NOT NULL,
    type TEXT NOT NULL, -- 'session', 'stem', 'mix', 'master', 'artwork', 'document'
    format TEXT, -- 'wav', 'aiff', 'mp3', 'pdf', 'psd'
    version TEXT,
    file_path TEXT,
    file_size_bytes INTEGER,
    sample_rate INTEGER,
    bit_depth INTEGER,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id),
    FOREIGN KEY (track_id) REFERENCES tracks(id)
);

-- Release Checklist
CREATE TABLE IF NOT EXISTS release_checklist (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    item TEXT NOT NULL,
    category TEXT, -- 'audio', 'metadata', 'artwork', 'legal', 'distribution', 'marketing'
    is_required BOOLEAN DEFAULT TRUE,
    status TEXT DEFAULT 'pending', -- pending, in_progress, completed, na
    completed_at DATETIME,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_tracks_project ON tracks(project_id);
CREATE INDEX IF NOT EXISTS idx_tracks_status ON tracks(status);
CREATE INDEX IF NOT EXISTS idx_sessions_project ON sessions(project_id);
CREATE INDEX IF NOT EXISTS idx_sessions_date ON sessions(session_date);
CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_files_project ON files(project_id);

-- ═══════════════════════════════════════════════════════════════════════════
-- THE AQUARIUM - FISH MUSIC INC. ARCHIVE
-- 40 Years of Professional Audio for Film, Animation & Gaming
-- ═══════════════════════════════════════════════════════════════════════════

-- Projects (Shows, Films, Games)
CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL, -- 'tv_series', 'film', 'game', 'commercial', 'album'
    studio TEXT,
    network TEXT,
    year_start INTEGER,
    year_end INTEGER,
    seasons INTEGER,
    episodes INTEGER,
    status TEXT DEFAULT 'complete', -- active, complete, archived
    imdb_id TEXT,
    description TEXT,
    credits TEXT, -- JSON array of credit info
    cover_image_url TEXT,
    metadata TEXT, -- JSON for extra data
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Assets (Individual audio files/cues)
CREATE TABLE IF NOT EXISTS assets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER,
    asset_id TEXT UNIQUE NOT NULL, -- Internal reference code
    title TEXT NOT NULL,
    type TEXT NOT NULL, -- 'music', 'sfx', 'foley', 'ambience', 'dialogue', 'song'
    duration_seconds REAL,
    bpm INTEGER,
    key_signature TEXT,
    mood TEXT, -- JSON array: ['happy', 'tense', 'mysterious']
    instruments TEXT, -- JSON array: ['piano', 'strings', 'drums']
    tags TEXT, -- JSON array for searchability
    description TEXT,
    composer TEXT,
    arranger TEXT,
    performer TEXT,
    year_created INTEGER,
    file_format TEXT, -- 'wav', 'aiff', 'mp3'
    sample_rate INTEGER,
    bit_depth INTEGER,
    channels INTEGER, -- 1=mono, 2=stereo, 6=5.1
    file_size_bytes INTEGER,
    storage_path TEXT,
    waveform_data TEXT, -- JSON for visualization
    ai_embedding TEXT, -- Vector embedding for similarity search
    playcount INTEGER DEFAULT 0,
    licensed_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id)
);

-- Collections (Curated groups)
CREATE TABLE IF NOT EXISTS collections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    type TEXT, -- 'album', 'playlist', 'soundtrack', 'library'
    cover_image_url TEXT,
    is_public BOOLEAN DEFAULT FALSE,
    track_count INTEGER DEFAULT 0,
    total_duration_seconds REAL DEFAULT 0,
    created_by TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Collection Items (Junction table)
CREATE TABLE IF NOT EXISTS collection_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    collection_id INTEGER NOT NULL,
    asset_id INTEGER NOT NULL,
    position INTEGER DEFAULT 0,
    added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (collection_id) REFERENCES collections(id),
    FOREIGN KEY (asset_id) REFERENCES assets(id),
    UNIQUE(collection_id, asset_id)
);

-- Usage/License Tracking
CREATE TABLE IF NOT EXISTS usage_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asset_id INTEGER NOT NULL,
    usage_type TEXT NOT NULL, -- 'licensed', 'streamed', 'downloaded', 'preview'
    licensee TEXT,
    project_name TEXT,
    platform TEXT, -- 'noizyvox', 'fishybooks', 'external'
    revenue REAL DEFAULT 0,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (asset_id) REFERENCES assets(id)
);

-- Credits Database (People who worked on projects)
CREATE TABLE IF NOT EXISTS credits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL, -- 'composer', 'sound_designer', 'mixer', 'performer'
    instrument TEXT,
    episode_range TEXT,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id)
);

-- Search History (for recommendations)
CREATE TABLE IF NOT EXISTS search_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    query TEXT NOT NULL,
    filters TEXT, -- JSON of applied filters
    results_count INTEGER,
    user_session TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_assets_project ON assets(project_id);
CREATE INDEX IF NOT EXISTS idx_assets_type ON assets(type);
CREATE INDEX IF NOT EXISTS idx_assets_mood ON assets(mood);
CREATE INDEX IF NOT EXISTS idx_projects_type ON projects(type);
CREATE INDEX IF NOT EXISTS idx_projects_year ON projects(year_start);
CREATE INDEX IF NOT EXISTS idx_usage_asset ON usage_log(asset_id);
CREATE INDEX IF NOT EXISTS idx_credits_project ON credits(project_id);

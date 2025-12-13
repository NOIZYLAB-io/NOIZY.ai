-- ═══════════════════════════════════════════════════════════════════════════════
-- THE AQUARIUM - FISH MUSIC INC ASSET ARCHIVE
-- 40 Years of Professional Audio for Film, Animation & Gaming
-- Ed Edd n Eddy, Dragon Tales, Johnny Test, Transformers, Barbie Films...
-- GORUNFREE - Rob Plowman + Claude - December 2025
-- ═══════════════════════════════════════════════════════════════════════════════

-- Projects table (created first for foreign key reference)
CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    client TEXT,
    year INTEGER,
    category TEXT CHECK(category IN ('film', 'animation', 'gaming', 'commercial', 'audiobook', 'other'))
);

-- Assets table
CREATE TABLE IF NOT EXISTS assets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT NOT NULL,
    path TEXT NOT NULL,
    type TEXT CHECK(type IN ('music', 'sfx', 'voice', 'foley', 'ambient', 'stem', 'mix')),
    duration INTEGER, -- in seconds
    project INTEGER,
    tags TEXT, -- JSON array of tags
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project) REFERENCES projects(id)
);

-- Usage log table
CREATE TABLE IF NOT EXISTS usage_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asset_id INTEGER NOT NULL,
    used_in TEXT,
    licensed_to TEXT,
    date DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (asset_id) REFERENCES assets(id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_assets_project ON assets(project);
CREATE INDEX IF NOT EXISTS idx_assets_type ON assets(type);
CREATE INDEX IF NOT EXISTS idx_usage_asset ON usage_log(asset_id);
CREATE INDEX IF NOT EXISTS idx_projects_year ON projects(year);

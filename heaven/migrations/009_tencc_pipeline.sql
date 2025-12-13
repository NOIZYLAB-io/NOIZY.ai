-- ═══════════════════════════════════════════════════════════════════════════════
-- 10CC PIPELINE DATABASE
-- Music Production Pipeline & Track Management
-- GORUNFREE - Rob Plowman + Claude - December 2025
-- ═══════════════════════════════════════════════════════════════════════════════

-- Tracks table
CREATE TABLE IF NOT EXISTS tracks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    artist TEXT,
    stems_path TEXT, -- R2 path to stems
    status TEXT DEFAULT 'uploaded' CHECK(status IN ('uploaded', 'processing', 'mixing', 'mastering', 'review', 'approved', 'published')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Pipeline stages table
CREATE TABLE IF NOT EXISTS pipeline_stages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    track_id INTEGER NOT NULL,
    stage TEXT NOT NULL CHECK(stage IN ('upload', 'analyze', 'separate', 'enhance', 'mix', 'master', 'review', 'publish')),
    notes TEXT,
    completed_at DATETIME,
    FOREIGN KEY (track_id) REFERENCES tracks(id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_tracks_status ON tracks(status);
CREATE INDEX IF NOT EXISTS idx_tracks_artist ON tracks(artist);
CREATE INDEX IF NOT EXISTS idx_stages_track ON pipeline_stages(track_id);
CREATE INDEX IF NOT EXISTS idx_stages_stage ON pipeline_stages(stage);

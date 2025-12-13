-- ═══════════════════════════════════════════════════════════════════════════════
-- NOIZY.AI — Aquarium Archive Database Schema (DB_AQUARIUM)
-- Fish Music Inc. audio archive - 40 years of original music and sounds
-- ═══════════════════════════════════════════════════════════════════════════════

-- Artists / Composers
CREATE TABLE IF NOT EXISTS artists (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- Basic info
    name TEXT NOT NULL,
    stage_name TEXT,
    bio TEXT,

    -- Media
    photo_url TEXT,
    website TEXT,

    -- Contact
    email TEXT,
    phone TEXT,

    -- Status
    active INTEGER DEFAULT 1,
    verified INTEGER DEFAULT 0,

    -- Stats
    total_tracks INTEGER DEFAULT 0,
    total_albums INTEGER DEFAULT 0,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_artists_name ON artists(name);
CREATE INDEX IF NOT EXISTS idx_artists_stage_name ON artists(stage_name);

-- Albums / Collections
CREATE TABLE IF NOT EXISTS albums (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- Basic info
    title TEXT NOT NULL,
    description TEXT,

    -- Artist
    artist_id TEXT REFERENCES artists(id) ON DELETE SET NULL,
    artist_name TEXT, -- Denormalized

    -- Release info
    release_date TEXT,
    year INTEGER,

    -- Genre / Category
    genre TEXT,
    category TEXT CHECK (category IN (
        'original_music', 'production_music', 'sfx', 'ambient',
        'voice_over', 'jingle', 'podcast', 'audiobook', 'other'
    )),

    -- Media
    cover_art_url TEXT,
    thumbnail_url TEXT,

    -- Stats
    track_count INTEGER DEFAULT 0,
    total_duration_seconds INTEGER DEFAULT 0,
    play_count INTEGER DEFAULT 0,

    -- Rights
    copyright_holder TEXT,
    copyright_year INTEGER,
    license_type TEXT DEFAULT 'proprietary',

    -- Status
    status TEXT DEFAULT 'active' CHECK (status IN ('draft', 'active', 'archived', 'removed')),
    featured INTEGER DEFAULT 0,

    -- Metadata
    tags JSON DEFAULT '[]',
    metadata JSON DEFAULT '{}',

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_albums_title ON albums(title);
CREATE INDEX IF NOT EXISTS idx_albums_artist ON albums(artist_id);
CREATE INDEX IF NOT EXISTS idx_albums_year ON albums(year);
CREATE INDEX IF NOT EXISTS idx_albums_category ON albums(category);
CREATE INDEX IF NOT EXISTS idx_albums_genre ON albums(genre);
CREATE INDEX IF NOT EXISTS idx_albums_status ON albums(status);

-- Tracks / Audio Files
CREATE TABLE IF NOT EXISTS tracks (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- Basic info
    title TEXT NOT NULL,
    description TEXT,

    -- Album
    album_id TEXT REFERENCES albums(id) ON DELETE SET NULL,
    track_number INTEGER,
    disc_number INTEGER DEFAULT 1,

    -- Artist (can override album artist)
    artist_id TEXT REFERENCES artists(id) ON DELETE SET NULL,
    artist_name TEXT,
    composer TEXT,

    -- Audio info
    duration_seconds INTEGER NOT NULL,
    bpm INTEGER,
    key TEXT, -- Musical key (C, Am, etc.)
    time_signature TEXT DEFAULT '4/4',

    -- File info
    file_url TEXT NOT NULL, -- R2 URL
    file_format TEXT DEFAULT 'mp3',
    file_size_bytes INTEGER,
    sample_rate INTEGER DEFAULT 44100,
    bit_depth INTEGER DEFAULT 16,
    channels INTEGER DEFAULT 2,

    -- Waveform / Preview
    waveform_url TEXT, -- Waveform image
    preview_url TEXT, -- 30-second preview
    thumbnail_url TEXT,

    -- Classification
    genre TEXT,
    mood TEXT, -- happy, sad, energetic, calm, etc.
    category TEXT CHECK (category IN (
        'music', 'sfx', 'ambient', 'voice', 'loop', 'stem', 'other'
    )),

    -- For SFX/Sound Design
    sfx_category TEXT, -- footsteps, impacts, whooshes, etc.

    -- Rights & Licensing
    copyright_holder TEXT,
    copyright_year INTEGER,
    license_type TEXT DEFAULT 'proprietary',
    exclusive INTEGER DEFAULT 1,
    cleared_for_ai INTEGER DEFAULT 0, -- Can be used for AI training

    -- Usage tracking
    play_count INTEGER DEFAULT 0,
    download_count INTEGER DEFAULT 0,
    license_count INTEGER DEFAULT 0,

    -- Pricing (for licensing)
    license_price REAL,
    currency TEXT DEFAULT 'USD',

    -- Search optimization
    tags JSON DEFAULT '[]',
    instruments JSON DEFAULT '[]', -- guitar, piano, drums, etc.
    moods JSON DEFAULT '[]', -- Multiple moods

    -- AI / Embeddings
    embedding_id TEXT, -- Vectorize reference for semantic search

    -- Status
    status TEXT DEFAULT 'active' CHECK (status IN ('processing', 'active', 'archived', 'removed')),

    -- Metadata
    metadata JSON DEFAULT '{}',

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    processed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_tracks_title ON tracks(title);
CREATE INDEX IF NOT EXISTS idx_tracks_album ON tracks(album_id);
CREATE INDEX IF NOT EXISTS idx_tracks_artist ON tracks(artist_id);
CREATE INDEX IF NOT EXISTS idx_tracks_genre ON tracks(genre);
CREATE INDEX IF NOT EXISTS idx_tracks_mood ON tracks(mood);
CREATE INDEX IF NOT EXISTS idx_tracks_category ON tracks(category);
CREATE INDEX IF NOT EXISTS idx_tracks_sfx ON tracks(sfx_category);
CREATE INDEX IF NOT EXISTS idx_tracks_status ON tracks(status);
CREATE INDEX IF NOT EXISTS idx_tracks_bpm ON tracks(bpm);
CREATE INDEX IF NOT EXISTS idx_tracks_duration ON tracks(duration_seconds);

-- Playlists / Collections
CREATE TABLE IF NOT EXISTS playlists (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- Basic info
    name TEXT NOT NULL,
    description TEXT,

    -- Creator
    created_by TEXT, -- User ID or 'system'
    is_system INTEGER DEFAULT 0, -- System-generated playlists

    -- Type
    type TEXT DEFAULT 'playlist' CHECK (type IN (
        'playlist', 'album', 'soundboard', 'narrator_voice', 'theme'
    )),

    -- Media
    cover_url TEXT,

    -- Stats
    track_count INTEGER DEFAULT 0,
    total_duration_seconds INTEGER DEFAULT 0,

    -- Access
    public INTEGER DEFAULT 0,

    -- Status
    status TEXT DEFAULT 'active',

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_playlists_creator ON playlists(created_by);
CREATE INDEX IF NOT EXISTS idx_playlists_type ON playlists(type);
CREATE INDEX IF NOT EXISTS idx_playlists_public ON playlists(public);

-- Playlist tracks
CREATE TABLE IF NOT EXISTS playlist_tracks (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    playlist_id TEXT NOT NULL REFERENCES playlists(id) ON DELETE CASCADE,
    track_id TEXT NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,

    -- Order
    position INTEGER NOT NULL,

    -- Added
    added_at TEXT DEFAULT (datetime('now')),
    added_by TEXT,

    UNIQUE(playlist_id, track_id)
);

CREATE INDEX IF NOT EXISTS idx_playlist_tracks_playlist ON playlist_tracks(playlist_id);

-- Sound effects library
CREATE TABLE IF NOT EXISTS sfx_library (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    track_id TEXT NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,

    -- Categorization
    category TEXT NOT NULL, -- nature, urban, human, mechanical, etc.
    subcategory TEXT, -- More specific
    tags JSON DEFAULT '[]',

    -- Description for search
    keywords TEXT, -- Space-separated keywords

    -- Usage
    use_count INTEGER DEFAULT 0,

    -- For sound boards
    trigger_key TEXT, -- Keyboard shortcut
    color TEXT -- UI color

);

CREATE INDEX IF NOT EXISTS idx_sfx_category ON sfx_library(category);
CREATE INDEX IF NOT EXISTS idx_sfx_subcategory ON sfx_library(subcategory);

-- Narrator voices (for FishyBooks)
CREATE TABLE IF NOT EXISTS narrator_voices (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- Voice identity
    name TEXT NOT NULL, -- e.g., "Grandma Rose"
    persona TEXT, -- Character description
    voice_style TEXT, -- warm, energetic, calm, etc.

    -- Artist/Source
    artist_id TEXT REFERENCES artists(id),

    -- Voice samples
    sample_url TEXT,
    intro_url TEXT, -- "Hi, I'm Grandma Rose..."

    -- Technical
    voice_model_id TEXT, -- For AI voice synthesis

    -- Suitable content
    age_range TEXT, -- "3-6", "7-10", etc.
    genres JSON DEFAULT '[]', -- adventure, bedtime, educational, etc.

    -- Stats
    books_narrated INTEGER DEFAULT 0,
    listening_time_hours REAL DEFAULT 0,

    -- Status
    active INTEGER DEFAULT 1,
    featured INTEGER DEFAULT 0,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_narrators_name ON narrator_voices(name);
CREATE INDEX IF NOT EXISTS idx_narrators_style ON narrator_voices(voice_style);

-- Audio usage/plays tracking
CREATE TABLE IF NOT EXISTS play_history (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- What was played
    track_id TEXT REFERENCES tracks(id) ON DELETE CASCADE,
    playlist_id TEXT REFERENCES playlists(id) ON DELETE SET NULL,

    -- Who played it
    user_id TEXT,
    session_id TEXT,

    -- Context
    app TEXT CHECK (app IN ('portal', 'vox', 'books', 'lab', 'codemaster', 'lifeluv')),
    context TEXT, -- What triggered the play

    -- Playback info
    duration_seconds INTEGER, -- How long they listened
    completed INTEGER DEFAULT 0, -- Finished the whole track

    -- Timestamp
    played_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_plays_track ON play_history(track_id);
CREATE INDEX IF NOT EXISTS idx_plays_user ON play_history(user_id);
CREATE INDEX IF NOT EXISTS idx_plays_app ON play_history(app);
CREATE INDEX IF NOT EXISTS idx_plays_time ON play_history(played_at);

-- Audio licensing records
CREATE TABLE IF NOT EXISTS licenses (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- What's licensed
    track_id TEXT REFERENCES tracks(id) ON DELETE SET NULL,
    album_id TEXT REFERENCES albums(id) ON DELETE SET NULL,

    -- Who licensed it
    licensee_name TEXT NOT NULL,
    licensee_email TEXT NOT NULL,
    licensee_company TEXT,

    -- License type
    license_type TEXT NOT NULL CHECK (license_type IN (
        'sync', 'mechanical', 'master', 'performance',
        'print', 'streaming', 'commercial', 'non_commercial'
    )),

    -- Usage
    usage_description TEXT,
    territory TEXT DEFAULT 'worldwide',
    duration TEXT, -- e.g., "in perpetuity", "1 year"

    -- Pricing
    fee REAL,
    currency TEXT DEFAULT 'USD',

    -- Order reference
    order_id TEXT,

    -- Status
    status TEXT DEFAULT 'active' CHECK (status IN ('pending', 'active', 'expired', 'revoked')),

    -- Validity
    starts_at TEXT,
    expires_at TEXT,

    -- Documents
    contract_url TEXT,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    signed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_licenses_track ON licenses(track_id);
CREATE INDEX IF NOT EXISTS idx_licenses_licensee ON licenses(licensee_email);
CREATE INDEX IF NOT EXISTS idx_licenses_status ON licenses(status);

-- ═══════════════════════════════════════════════════════════════════════════════
-- Default System Playlists
-- ═══════════════════════════════════════════════════════════════════════════════

INSERT OR IGNORE INTO playlists (id, name, description, is_system, type, public) VALUES
    ('galaxy-ambient', 'Galaxy Ambient', 'Ambient sounds for the NOIZY.AI portal', 1, 'theme', 1),
    ('focus-music', 'Focus Mode', 'Lo-fi beats for concentration', 1, 'playlist', 1),
    ('repair-hold', 'Hold Music', 'Music for NOIZYLAB hold queue', 1, 'theme', 0),
    ('bedtime-stories', 'Bedtime Stories', 'Calm music for FishyBooks bedtime mode', 1, 'theme', 1),
    ('sound-effects', 'UI Sound Effects', 'System sounds for NOIZY.AI products', 1, 'soundboard', 0);

-- ═══════════════════════════════════════════════════════════════════════════════
-- Triggers
-- ═══════════════════════════════════════════════════════════════════════════════

-- Update album stats when track added
CREATE TRIGGER IF NOT EXISTS update_album_on_track_insert
    AFTER INSERT ON tracks
    FOR EACH ROW
    WHEN NEW.album_id IS NOT NULL
BEGIN
    UPDATE albums
    SET track_count = track_count + 1,
        total_duration_seconds = total_duration_seconds + NEW.duration_seconds,
        updated_at = datetime('now')
    WHERE id = NEW.album_id;
END;

-- Update playlist stats when track added
CREATE TRIGGER IF NOT EXISTS update_playlist_on_track_add
    AFTER INSERT ON playlist_tracks
    FOR EACH ROW
BEGIN
    UPDATE playlists
    SET track_count = track_count + 1,
        updated_at = datetime('now')
    WHERE id = NEW.playlist_id;
END;

-- Increment play count
CREATE TRIGGER IF NOT EXISTS increment_track_play_count
    AFTER INSERT ON play_history
    FOR EACH ROW
BEGIN
    UPDATE tracks
    SET play_count = play_count + 1
    WHERE id = NEW.track_id;
END;

-- Update artist stats
CREATE TRIGGER IF NOT EXISTS update_artist_stats
    AFTER INSERT ON albums
    FOR EACH ROW
    WHEN NEW.artist_id IS NOT NULL
BEGIN
    UPDATE artists
    SET total_albums = total_albums + 1,
        updated_at = datetime('now')
    WHERE id = NEW.artist_id;
END;

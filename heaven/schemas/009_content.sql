-- ═══════════════════════════════════════════════════════════════════════════════
-- NOIZY.AI — Content Database Schema (DB_CONTENT)
-- Books, stories, blog posts, and media content management
-- ═══════════════════════════════════════════════════════════════════════════════

-- Authors
CREATE TABLE IF NOT EXISTS authors (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT, -- Link to user account if applicable

    -- Info
    name TEXT NOT NULL,
    pen_name TEXT,
    bio TEXT,

    -- Media
    photo_url TEXT,
    website TEXT,

    -- Contact
    email TEXT,

    -- Stats
    book_count INTEGER DEFAULT 0,
    total_reads INTEGER DEFAULT 0,

    -- Status
    active INTEGER DEFAULT 1,
    verified INTEGER DEFAULT 0,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_authors_name ON authors(name);
CREATE INDEX IF NOT EXISTS idx_authors_user ON authors(user_id);

-- Books (for FishyBooks)
CREATE TABLE IF NOT EXISTS books (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- Basic info
    title TEXT NOT NULL,
    subtitle TEXT,
    description TEXT,
    synopsis TEXT,

    -- Author
    author_id TEXT REFERENCES authors(id) ON DELETE SET NULL,
    author_name TEXT, -- Denormalized

    -- Categorization
    category TEXT CHECK (category IN (
        'picture_book', 'early_reader', 'chapter_book', 'middle_grade',
        'young_adult', 'educational', 'interactive', 'other'
    )),
    genres JSON DEFAULT '[]', -- adventure, fantasy, educational, etc.
    themes JSON DEFAULT '[]', -- friendship, courage, nature, etc.

    -- Age range
    age_min INTEGER,
    age_max INTEGER,
    reading_level TEXT, -- Pre-K, K-2, 3-5, etc.

    -- Media
    cover_url TEXT,
    thumbnail_url TEXT,
    preview_url TEXT, -- First few pages

    -- Audio
    has_audio INTEGER DEFAULT 0,
    audio_duration_seconds INTEGER,
    narrator_id TEXT REFERENCES narrator_voices(id),
    audio_url TEXT,

    -- Content
    page_count INTEGER,
    word_count INTEGER,
    chapter_count INTEGER,

    -- Publishing
    isbn TEXT,
    publisher TEXT,
    publication_date TEXT,

    -- Pricing
    price REAL,
    currency TEXT DEFAULT 'USD',
    free INTEGER DEFAULT 0,

    -- Stats
    read_count INTEGER DEFAULT 0,
    listen_count INTEGER DEFAULT 0,
    rating_avg REAL DEFAULT 0,
    rating_count INTEGER DEFAULT 0,

    -- Status
    status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'review', 'published', 'archived')),
    featured INTEGER DEFAULT 0,

    -- SEO
    slug TEXT UNIQUE,
    meta_title TEXT,
    meta_description TEXT,

    -- AI/Search
    embedding_id TEXT,
    keywords JSON DEFAULT '[]',

    -- Metadata
    metadata JSON DEFAULT '{}',

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    published_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_books_title ON books(title);
CREATE INDEX IF NOT EXISTS idx_books_author ON books(author_id);
CREATE INDEX IF NOT EXISTS idx_books_category ON books(category);
CREATE INDEX IF NOT EXISTS idx_books_age ON books(age_min, age_max);
CREATE INDEX IF NOT EXISTS idx_books_status ON books(status);
CREATE INDEX IF NOT EXISTS idx_books_featured ON books(featured);
CREATE INDEX IF NOT EXISTS idx_books_slug ON books(slug);

-- Book chapters
CREATE TABLE IF NOT EXISTS book_chapters (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,

    -- Chapter info
    chapter_number INTEGER NOT NULL,
    title TEXT,

    -- Content
    content TEXT, -- HTML or markdown
    word_count INTEGER,

    -- Audio
    audio_url TEXT,
    audio_duration_seconds INTEGER,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_chapters_book ON book_chapters(book_id);

-- Book illustrations
CREATE TABLE IF NOT EXISTS book_illustrations (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    chapter_id TEXT REFERENCES book_chapters(id) ON DELETE CASCADE,

    -- Image info
    image_url TEXT NOT NULL,
    thumbnail_url TEXT,
    alt_text TEXT,

    -- Position
    page_number INTEGER,
    position INTEGER,

    -- Artist credit
    artist_name TEXT,
    artist_url TEXT,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_illustrations_book ON book_illustrations(book_id);

-- Book reviews/ratings
CREATE TABLE IF NOT EXISTS book_reviews (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,

    -- Review
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    title TEXT,
    content TEXT,

    -- Reviewer context
    reader_age INTEGER, -- Age of child who read it
    verified_purchase INTEGER DEFAULT 0,

    -- Moderation
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),

    -- Helpful votes
    helpful_count INTEGER DEFAULT 0,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_book_reviews_book ON book_reviews(book_id);
CREATE INDEX IF NOT EXISTS idx_book_reviews_user ON book_reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_book_reviews_rating ON book_reviews(rating);

-- Reading progress
CREATE TABLE IF NOT EXISTS reading_progress (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL,
    book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,

    -- Progress
    current_chapter INTEGER DEFAULT 1,
    current_page INTEGER DEFAULT 1,
    progress_percent REAL DEFAULT 0,

    -- Time tracking
    total_reading_time_seconds INTEGER DEFAULT 0,
    last_read_at TEXT,

    -- Status
    status TEXT DEFAULT 'reading' CHECK (status IN ('not_started', 'reading', 'completed', 'abandoned')),
    completed_at TEXT,

    -- Audio progress (if listening)
    audio_position_seconds INTEGER DEFAULT 0,

    -- Timestamps
    started_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),

    UNIQUE(user_id, book_id)
);

CREATE INDEX IF NOT EXISTS idx_reading_user ON reading_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_reading_book ON reading_progress(book_id);
CREATE INDEX IF NOT EXISTS idx_reading_status ON reading_progress(status);

-- Book collections (user's library)
CREATE TABLE IF NOT EXISTS book_collections (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL,
    book_id TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,

    -- Collection type
    collection TEXT DEFAULT 'library' CHECK (collection IN (
        'library', 'favorites', 'wishlist', 'reading_list'
    )),

    -- Timestamps
    added_at TEXT DEFAULT (datetime('now')),

    UNIQUE(user_id, book_id, collection)
);

CREATE INDEX IF NOT EXISTS idx_collections_user ON book_collections(user_id);

-- Blog posts / Articles
CREATE TABLE IF NOT EXISTS posts (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- Basic info
    title TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    excerpt TEXT,
    content TEXT NOT NULL, -- HTML or markdown

    -- Author
    author_id TEXT,
    author_name TEXT,

    -- Categorization
    category TEXT,
    tags JSON DEFAULT '[]',

    -- Media
    featured_image_url TEXT,
    og_image_url TEXT,

    -- SEO
    meta_title TEXT,
    meta_description TEXT,

    -- Stats
    view_count INTEGER DEFAULT 0,

    -- Status
    status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    featured INTEGER DEFAULT 0,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    published_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_posts_slug ON posts(slug);
CREATE INDEX IF NOT EXISTS idx_posts_category ON posts(category);
CREATE INDEX IF NOT EXISTS idx_posts_status ON posts(status);
CREATE INDEX IF NOT EXISTS idx_posts_published ON posts(published_at);

-- Media library
CREATE TABLE IF NOT EXISTS media (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- File info
    filename TEXT NOT NULL,
    original_filename TEXT,
    url TEXT NOT NULL,
    thumbnail_url TEXT,

    -- Type
    type TEXT NOT NULL CHECK (type IN ('image', 'audio', 'video', 'document', 'other')),
    mime_type TEXT,
    size_bytes INTEGER,

    -- Dimensions (for images/video)
    width INTEGER,
    height INTEGER,
    duration_seconds INTEGER,

    -- Metadata
    alt_text TEXT,
    caption TEXT,
    attribution TEXT,

    -- Organization
    folder TEXT DEFAULT '/',
    tags JSON DEFAULT '[]',

    -- Uploaded by
    uploaded_by TEXT,

    -- Status
    status TEXT DEFAULT 'active',

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_media_type ON media(type);
CREATE INDEX IF NOT EXISTS idx_media_folder ON media(folder);
CREATE INDEX IF NOT EXISTS idx_media_uploaded_by ON media(uploaded_by);

-- Pages (static pages)
CREATE TABLE IF NOT EXISTS pages (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- Basic info
    title TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    content TEXT,

    -- Layout
    template TEXT DEFAULT 'default',
    parent_id TEXT REFERENCES pages(id) ON DELETE SET NULL,

    -- SEO
    meta_title TEXT,
    meta_description TEXT,

    -- Status
    status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    published_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_pages_slug ON pages(slug);
CREATE INDEX IF NOT EXISTS idx_pages_status ON pages(status);

-- ═══════════════════════════════════════════════════════════════════════════════
-- Full-text search indexes (SQLite FTS5)
-- ═══════════════════════════════════════════════════════════════════════════════

-- Book search
CREATE VIRTUAL TABLE IF NOT EXISTS books_fts USING fts5(
    title,
    description,
    synopsis,
    author_name,
    content='books',
    content_rowid='rowid'
);

-- Post search
CREATE VIRTUAL TABLE IF NOT EXISTS posts_fts USING fts5(
    title,
    excerpt,
    content,
    content='posts',
    content_rowid='rowid'
);

-- ═══════════════════════════════════════════════════════════════════════════════
-- Triggers
-- ═══════════════════════════════════════════════════════════════════════════════

-- Update book timestamp
CREATE TRIGGER IF NOT EXISTS update_book_timestamp
    AFTER UPDATE ON books
    FOR EACH ROW
BEGIN
    UPDATE books SET updated_at = datetime('now') WHERE id = NEW.id;
END;

-- Update book rating average
CREATE TRIGGER IF NOT EXISTS update_book_rating
    AFTER INSERT ON book_reviews
    FOR EACH ROW
    WHEN NEW.status = 'approved'
BEGIN
    UPDATE books
    SET rating_avg = (
            SELECT AVG(rating) FROM book_reviews
            WHERE book_id = NEW.book_id AND status = 'approved'
        ),
        rating_count = rating_count + 1
    WHERE id = NEW.book_id;
END;

-- Update author book count
CREATE TRIGGER IF NOT EXISTS update_author_book_count
    AFTER INSERT ON books
    FOR EACH ROW
    WHEN NEW.author_id IS NOT NULL AND NEW.status = 'published'
BEGIN
    UPDATE authors
    SET book_count = book_count + 1,
        updated_at = datetime('now')
    WHERE id = NEW.author_id;
END;

-- Update reading progress timestamp
CREATE TRIGGER IF NOT EXISTS update_reading_progress_timestamp
    AFTER UPDATE ON reading_progress
    FOR EACH ROW
BEGIN
    UPDATE reading_progress SET updated_at = datetime('now') WHERE id = NEW.id;
END;

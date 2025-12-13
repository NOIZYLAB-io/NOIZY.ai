-- ═══════════════════════════════════════════════════════════════════════════════
--
--   NOIZY.AI SEED DATA
--   Sample data for development and testing
--
--   GORUNFREE - Rob Plowman + Claude - December 2025
--
-- ═══════════════════════════════════════════════════════════════════════════════

-- ═══════════════════════════════════════════════════════════════════════════════
-- FISHYBOOKS — Sample Narrators & Books
-- ═══════════════════════════════════════════════════════════════════════════════

INSERT OR IGNORE INTO books_narrators (id, name, persona, description, voice_style, avatar_emoji)
VALUES
    ('narrator-001', 'Rose Thompson', 'Grandma Rose', 'A warm, loving grandmother voice perfect for bedtime stories', 'warm', '👵'),
    ('narrator-002', 'Dan Mitchell', 'Captain Dan', 'An adventurous, fun voice for exciting tales', 'adventurous', '🧑‍✈️'),
    ('narrator-003', 'Sarah Woods', 'Sleepy Sarah', 'A calm, soothing voice for peaceful stories', 'calm', '😴'),
    ('narrator-004', 'Marcus James', 'Professor M', 'An educational, engaging voice for learning stories', 'educational', '🎓');

INSERT OR IGNORE INTO books_catalog (id, title, slug, description, cover_emoji, age_min, age_max, duration_minutes, category, narrator_id, status, plays_count)
VALUES
    ('book-001', 'Finley''s First Day', 'finleys-first-day', 'A little fish named Finley discovers courage on their first day of school', '🐠', 3, 5, 12, 'adventure', 'narrator-001', 'published', 1247),
    ('book-002', 'Space Puppy Quest', 'space-puppy-quest', 'Captain Biscuit the space puppy explores the galaxy', '🚀🐕', 4, 7, 18, 'adventure', 'narrator-002', 'published', 892),
    ('book-003', 'Sparkle Dreams', 'sparkle-dreams', 'A magical unicorn helps children drift off to sleep', '🦄✨', 2, 4, 8, 'bedtime', 'narrator-003', 'published', 2156),
    ('book-004', 'Bear''s Journey Home', 'bears-journey-home', 'A young bear learns about family and belonging', '🐻🌲', 3, 6, 15, 'emotional', 'narrator-001', 'published', 743),
    ('book-005', 'The Counting Garden', 'the-counting-garden', 'Learn to count with friendly garden creatures', '🌻🐛', 2, 4, 10, 'educational', 'narrator-004', 'published', 534);

INSERT OR IGNORE INTO books_chapters (id, book_id, chapter_number, title, duration_seconds)
VALUES
    ('ch-001-01', 'book-001', 1, 'The Big Morning', 180),
    ('ch-001-02', 'book-001', 2, 'Meeting New Friends', 200),
    ('ch-001-03', 'book-001', 3, 'Finding Courage', 220),
    ('ch-001-04', 'book-001', 4, 'A Happy Ending', 120),
    ('ch-002-01', 'book-002', 1, 'Blast Off!', 240),
    ('ch-002-02', 'book-002', 2, 'The Asteroid Field', 280),
    ('ch-002-03', 'book-002', 3, 'Planet Woofington', 320),
    ('ch-002-04', 'book-002', 4, 'Home Again', 240);

-- ═══════════════════════════════════════════════════════════════════════════════
-- NOIZYVOX — Sample Artists
-- ═══════════════════════════════════════════════════════════════════════════════

INSERT OR IGNORE INTO vox_artists (id, email, name, stage_name, bio, status, royalty_split, total_earnings, total_uses)
VALUES
    ('artist-001', 'rose@example.com', 'Rose Thompson', 'Grandma Rose', 'Professional voice actress with 20 years of experience in children''s media', 'active', 75, 2450.00, 12470),
    ('artist-002', 'dan@example.com', 'Dan Mitchell', 'Captain Dan', 'Voice actor specializing in character voices and adventure narratives', 'active', 75, 1890.00, 8920),
    ('artist-003', 'sarah@example.com', 'Sarah Woods', 'Sleepy Sarah', 'ASMR and meditation voice specialist', 'active', 75, 3200.00, 21560);

INSERT OR IGNORE INTO vox_voice_models (id, artist_id, name, description, status, uses_count)
VALUES
    ('model-001', 'artist-001', 'Grandma Rose - Warm Storytelling', 'Perfect for children''s bedtime stories', 'ready', 12470),
    ('model-002', 'artist-002', 'Captain Dan - Adventure Mode', 'Exciting and fun for adventure tales', 'ready', 8920),
    ('model-003', 'artist-003', 'Sleepy Sarah - Calm Narrator', 'Soothing voice for relaxation content', 'ready', 21560);

-- ═══════════════════════════════════════════════════════════════════════════════
-- AQUARIUM — Sample Projects (Rob's portfolio)
-- ═══════════════════════════════════════════════════════════════════════════════

INSERT OR IGNORE INTO aquarium_projects (id, title, slug, project_type, client, year, description, status)
VALUES
    ('proj-001', 'Ed, Edd n Eddy', 'ed-edd-n-eddy', 'tv_series', 'Cartoon Network', 1999, 'Sound design and music for the iconic animated series', 'archived'),
    ('proj-002', 'Dragon Tales', 'dragon-tales', 'tv_series', 'PBS', 1999, 'Original music and sound for the beloved children''s show', 'archived'),
    ('proj-003', 'Johnny Test', 'johnny-test', 'tv_series', 'Cartoon Network', 2005, 'Theme music and sound design', 'archived'),
    ('proj-004', 'Transformers: Robots in Disguise', 'transformers-rid', 'tv_series', 'Hasbro', 2015, 'Sound design for the animated series', 'archived'),
    ('proj-005', 'Barbie: Life in the Dreamhouse', 'barbie-dreamhouse', 'web_series', 'Mattel', 2012, 'Music and sound for the Barbie web series', 'archived');

-- ═══════════════════════════════════════════════════════════════════════════════
-- CODEMASTER — Sample Waitlist
-- ═══════════════════════════════════════════════════════════════════════════════

INSERT OR IGNORE INTO codemaster_waitlist (id, email, name, company, use_case, status)
VALUES
    ('wait-001', 'developer@startup.io', 'Alex Chen', 'StartupIO', 'Managing multiple client sites, need voice-first control', 'waiting'),
    ('wait-002', 'admin@agency.com', 'Jordan Smith', 'Digital Agency Co', 'Accessibility-first infrastructure management', 'waiting'),
    ('wait-003', 'devops@enterprise.com', 'Sam Johnson', 'Enterprise Corp', 'Voice commands for quick deployments', 'invited');

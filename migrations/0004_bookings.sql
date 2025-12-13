-- Migration: 0004_bookings
-- NOIZY.ai Calendar & Booking Schema

CREATE TABLE IF NOT EXISTS calendars (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    organization_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    description TEXT,
    color TEXT DEFAULT '#6366f1',
    timezone TEXT DEFAULT 'UTC',
    is_primary INTEGER DEFAULT 0,
    is_public INTEGER DEFAULT 0,
    sync_source TEXT CHECK (sync_source IN ('google', 'outlook', 'apple', 'manual')),
    sync_token TEXT,
    external_id TEXT,
    settings TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_calendars_user ON calendars(user_id);
CREATE INDEX idx_calendars_org ON calendars(organization_id);

CREATE TABLE IF NOT EXISTS availability (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    calendar_id TEXT REFERENCES calendars(id) ON DELETE CASCADE,
    day_of_week INTEGER CHECK (day_of_week BETWEEN 0 AND 6),
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    is_available INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_availability_user ON availability(user_id);
CREATE INDEX idx_availability_day ON availability(day_of_week);

CREATE TABLE IF NOT EXISTS booking_types (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    organization_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    description TEXT,
    duration INTEGER NOT NULL DEFAULT 30,
    buffer_before INTEGER DEFAULT 0,
    buffer_after INTEGER DEFAULT 0,
    color TEXT DEFAULT '#6366f1',
    price REAL DEFAULT 0,
    currency TEXT DEFAULT 'USD',
    requires_payment INTEGER DEFAULT 0,
    max_bookings_per_day INTEGER,
    min_notice_hours INTEGER DEFAULT 24,
    max_future_days INTEGER DEFAULT 60,
    questions TEXT DEFAULT '[]',
    confirmation_message TEXT,
    is_active INTEGER DEFAULT 1,
    metadata TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    UNIQUE(user_id, slug)
);

CREATE INDEX idx_booking_types_user ON booking_types(user_id);
CREATE INDEX idx_booking_types_slug ON booking_types(slug);

CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    booking_type_id TEXT NOT NULL REFERENCES booking_types(id) ON DELETE CASCADE,
    host_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    guest_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    guest_name TEXT NOT NULL,
    guest_email TEXT NOT NULL,
    guest_phone TEXT,
    guest_timezone TEXT DEFAULT 'UTC',
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed', 'no_show')),
    meeting_url TEXT,
    meeting_provider TEXT CHECK (meeting_provider IN ('zoom', 'google_meet', 'teams', 'in_person', 'phone')),
    location TEXT,
    notes TEXT,
    answers TEXT DEFAULT '{}',
    cancelled_by TEXT,
    cancelled_reason TEXT,
    reminder_sent INTEGER DEFAULT 0,
    payment_id TEXT,
    payment_status TEXT DEFAULT 'none' CHECK (payment_status IN ('none', 'pending', 'paid', 'refunded', 'failed')),
    metadata TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_bookings_type ON bookings(booking_type_id);
CREATE INDEX idx_bookings_host ON bookings(host_user_id);
CREATE INDEX idx_bookings_guest ON bookings(guest_user_id);
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_bookings_start ON bookings(start_time);

CREATE TABLE IF NOT EXISTS calendar_events (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    calendar_id TEXT NOT NULL REFERENCES calendars(id) ON DELETE CASCADE,
    booking_id TEXT REFERENCES bookings(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    all_day INTEGER DEFAULT 0,
    location TEXT,
    meeting_url TEXT,
    recurrence_rule TEXT,
    external_id TEXT,
    status TEXT DEFAULT 'confirmed' CHECK (status IN ('tentative', 'confirmed', 'cancelled')),
    visibility TEXT DEFAULT 'default' CHECK (visibility IN ('default', 'public', 'private')),
    metadata TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_events_calendar ON calendar_events(calendar_id);
CREATE INDEX idx_events_booking ON calendar_events(booking_id);
CREATE INDEX idx_events_start ON calendar_events(start_time);

-- ═══════════════════════════════════════════════════════════════════════════════
-- NOIZY.AI — Repairs Database Schema (DB_REPAIRS)
-- NOIZYLAB computer repair service management
-- ═══════════════════════════════════════════════════════════════════════════════

-- Customers (separate from main users for repair-specific needs)
CREATE TABLE IF NOT EXISTS repair_customers (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT, -- Link to main user account if exists

    -- Contact info
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,

    -- Address
    address_line1 TEXT,
    address_line2 TEXT,
    city TEXT,
    state TEXT,
    postal_code TEXT,
    country TEXT DEFAULT 'CA',

    -- Preferences
    preferred_contact TEXT DEFAULT 'email' CHECK (preferred_contact IN ('email', 'phone', 'sms')),
    marketing_consent INTEGER DEFAULT 0,

    -- Stats
    total_repairs INTEGER DEFAULT 0,
    total_spent REAL DEFAULT 0,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_repair_customers_email ON repair_customers(email);
CREATE INDEX IF NOT EXISTS idx_repair_customers_user ON repair_customers(user_id);
CREATE INDEX IF NOT EXISTS idx_repair_customers_phone ON repair_customers(phone);

-- Device types
CREATE TABLE IF NOT EXISTS device_types (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('mac', 'pc', 'laptop', 'desktop', 'tablet', 'phone', 'other')),
    icon TEXT,
    sort_order INTEGER DEFAULT 0,
    active INTEGER DEFAULT 1
);

-- Repair tickets
CREATE TABLE IF NOT EXISTS repair_tickets (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    ticket_number TEXT UNIQUE NOT NULL, -- Human-readable: NZL-YYYYMMDD-XXXX

    -- Customer
    customer_id TEXT NOT NULL REFERENCES repair_customers(id),

    -- Device info
    device_type_id TEXT REFERENCES device_types(id),
    device_brand TEXT,
    device_model TEXT,
    serial_number TEXT,

    -- Problem description
    problem_category TEXT CHECK (problem_category IN (
        'slow_performance', 'virus_malware', 'hardware_failure', 'software_issue',
        'data_recovery', 'upgrade', 'setup', 'other'
    )),
    problem_description TEXT NOT NULL,
    customer_notes TEXT,

    -- Status
    status TEXT DEFAULT 'submitted' CHECK (status IN (
        'submitted', 'received', 'diagnosing', 'waiting_approval',
        'in_repair', 'waiting_parts', 'testing', 'ready_pickup',
        'completed', 'cancelled'
    )),

    -- Priority
    priority TEXT DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),

    -- Pricing (flat $89)
    quoted_price REAL DEFAULT 89.00,
    final_price REAL,
    parts_cost REAL DEFAULT 0,
    labor_cost REAL DEFAULT 89.00,
    currency TEXT DEFAULT 'CAD',

    -- Payment
    payment_status TEXT DEFAULT 'unpaid' CHECK (payment_status IN (
        'unpaid', 'deposit_paid', 'paid', 'refunded'
    )),
    payment_method TEXT,
    stripe_payment_intent_id TEXT,

    -- Service type
    service_type TEXT DEFAULT 'in_person' CHECK (service_type IN ('in_person', 'remote', 'pickup')),

    -- Scheduling
    preferred_date TEXT,
    preferred_time TEXT,
    scheduled_date TEXT,
    scheduled_time TEXT,

    -- Technician
    assigned_to TEXT, -- Staff user ID

    -- Diagnosis
    diagnosis TEXT,
    recommended_actions TEXT,

    -- Resolution
    resolution TEXT,
    parts_used JSON DEFAULT '[]',
    warranty_until TEXT,

    -- Customer feedback
    rating INTEGER CHECK (rating BETWEEN 1 AND 5),
    feedback TEXT,

    -- Internal notes
    internal_notes TEXT,

    -- Metadata
    metadata JSON DEFAULT '{}',

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    received_at TEXT,
    diagnosed_at TEXT,
    started_at TEXT,
    completed_at TEXT,
    picked_up_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_tickets_number ON repair_tickets(ticket_number);
CREATE INDEX IF NOT EXISTS idx_tickets_customer ON repair_tickets(customer_id);
CREATE INDEX IF NOT EXISTS idx_tickets_status ON repair_tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_priority ON repair_tickets(priority);
CREATE INDEX IF NOT EXISTS idx_tickets_assigned ON repair_tickets(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tickets_created ON repair_tickets(created_at);
CREATE INDEX IF NOT EXISTS idx_tickets_scheduled ON repair_tickets(scheduled_date);

-- Repair status history
CREATE TABLE IF NOT EXISTS repair_status_history (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    ticket_id TEXT NOT NULL REFERENCES repair_tickets(id) ON DELETE CASCADE,

    -- Status change
    from_status TEXT,
    to_status TEXT NOT NULL,

    -- Context
    note TEXT,
    changed_by TEXT,

    -- Notification
    customer_notified INTEGER DEFAULT 0,
    notification_method TEXT,

    -- Timestamp
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_repair_history_ticket ON repair_status_history(ticket_id);

-- Repair time log (for tracking work time)
CREATE TABLE IF NOT EXISTS repair_time_log (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    ticket_id TEXT NOT NULL REFERENCES repair_tickets(id) ON DELETE CASCADE,

    -- Time entry
    technician_id TEXT NOT NULL,
    description TEXT,
    minutes INTEGER NOT NULL,

    -- Timestamp
    logged_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_time_log_ticket ON repair_time_log(ticket_id);

-- Parts inventory
CREATE TABLE IF NOT EXISTS parts_inventory (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- Part info
    name TEXT NOT NULL,
    sku TEXT UNIQUE,
    description TEXT,
    category TEXT,

    -- Pricing
    cost REAL, -- Our cost
    price REAL, -- Customer price

    -- Inventory
    quantity INTEGER DEFAULT 0,
    min_quantity INTEGER DEFAULT 0, -- Reorder point
    location TEXT,

    -- Supplier
    supplier TEXT,
    supplier_sku TEXT,

    -- Status
    active INTEGER DEFAULT 1,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_parts_sku ON parts_inventory(sku);
CREATE INDEX IF NOT EXISTS idx_parts_category ON parts_inventory(category);

-- Parts used in repairs
CREATE TABLE IF NOT EXISTS repair_parts (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    ticket_id TEXT NOT NULL REFERENCES repair_tickets(id) ON DELETE CASCADE,
    part_id TEXT NOT NULL REFERENCES parts_inventory(id),

    -- Usage
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price REAL NOT NULL,
    total_price REAL NOT NULL,

    -- Warranty
    warranty_months INTEGER DEFAULT 0,

    -- Timestamp
    used_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_repair_parts_ticket ON repair_parts(ticket_id);

-- Remote sessions
CREATE TABLE IF NOT EXISTS remote_sessions (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    ticket_id TEXT NOT NULL REFERENCES repair_tickets(id) ON DELETE CASCADE,

    -- Session info
    session_type TEXT NOT NULL CHECK (session_type IN ('screen_share', 'remote_desktop', 'file_transfer')),
    session_id TEXT, -- External session ID (TeamViewer, etc.)

    -- Status
    status TEXT DEFAULT 'scheduled' CHECK (status IN (
        'scheduled', 'in_progress', 'completed', 'cancelled', 'failed'
    )),

    -- Timing
    scheduled_at TEXT,
    started_at TEXT,
    ended_at TEXT,
    duration_minutes INTEGER,

    -- Notes
    notes TEXT,

    -- Timestamp
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_remote_sessions_ticket ON remote_sessions(ticket_id);

-- Repair documents (receipts, photos, etc.)
CREATE TABLE IF NOT EXISTS repair_documents (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    ticket_id TEXT NOT NULL REFERENCES repair_tickets(id) ON DELETE CASCADE,

    -- Document info
    type TEXT NOT NULL CHECK (type IN ('photo', 'receipt', 'invoice', 'warranty', 'other')),
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    mime_type TEXT,
    size_bytes INTEGER,

    -- Description
    description TEXT,

    -- Uploaded by
    uploaded_by TEXT,

    -- Timestamp
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_repair_docs_ticket ON repair_documents(ticket_id);

-- Service schedule / appointments
CREATE TABLE IF NOT EXISTS repair_appointments (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    ticket_id TEXT REFERENCES repair_tickets(id) ON DELETE SET NULL,

    -- Customer (if no ticket yet)
    customer_name TEXT,
    customer_email TEXT,
    customer_phone TEXT,

    -- Scheduling
    appointment_date TEXT NOT NULL,
    appointment_time TEXT NOT NULL,
    duration_minutes INTEGER DEFAULT 60,

    -- Type
    appointment_type TEXT NOT NULL CHECK (appointment_type IN (
        'initial_assessment', 'drop_off', 'pickup', 'remote_session', 'follow_up'
    )),

    -- Status
    status TEXT DEFAULT 'scheduled' CHECK (status IN (
        'scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'
    )),

    -- Notes
    notes TEXT,

    -- Reminders
    reminder_sent INTEGER DEFAULT 0,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    confirmed_at TEXT,
    completed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_appointments_date ON repair_appointments(appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_ticket ON repair_appointments(ticket_id);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON repair_appointments(status);

-- ═══════════════════════════════════════════════════════════════════════════════
-- Default Device Types
-- ═══════════════════════════════════════════════════════════════════════════════

INSERT OR IGNORE INTO device_types (id, name, category, icon, sort_order) VALUES
    ('mac-laptop', 'MacBook', 'mac', '💻', 1),
    ('mac-desktop', 'iMac / Mac', 'mac', '🖥️', 2),
    ('pc-laptop', 'Windows Laptop', 'laptop', '💻', 3),
    ('pc-desktop', 'Windows Desktop', 'desktop', '🖥️', 4),
    ('ipad', 'iPad', 'tablet', '📱', 5),
    ('other-device', 'Other Device', 'other', '🔧', 6);

-- ═══════════════════════════════════════════════════════════════════════════════
-- Views
-- ═══════════════════════════════════════════════════════════════════════════════

-- Active repairs dashboard
CREATE VIEW IF NOT EXISTS active_repairs AS
SELECT
    t.*,
    c.name as customer_name,
    c.email as customer_email,
    c.phone as customer_phone
FROM repair_tickets t
JOIN repair_customers c ON t.customer_id = c.id
WHERE t.status NOT IN ('completed', 'cancelled')
ORDER BY
    CASE t.priority
        WHEN 'urgent' THEN 1
        WHEN 'high' THEN 2
        WHEN 'normal' THEN 3
        WHEN 'low' THEN 4
    END,
    t.created_at;

-- Today's appointments
CREATE VIEW IF NOT EXISTS todays_appointments AS
SELECT * FROM repair_appointments
WHERE appointment_date = date('now')
  AND status NOT IN ('cancelled', 'completed')
ORDER BY appointment_time;

-- ═══════════════════════════════════════════════════════════════════════════════
-- Triggers
-- ═══════════════════════════════════════════════════════════════════════════════

-- Update ticket timestamp
CREATE TRIGGER IF NOT EXISTS update_ticket_timestamp
    AFTER UPDATE ON repair_tickets
    FOR EACH ROW
BEGIN
    UPDATE repair_tickets SET updated_at = datetime('now') WHERE id = NEW.id;
END;

-- Record ticket status changes
CREATE TRIGGER IF NOT EXISTS record_ticket_status_change
    AFTER UPDATE OF status ON repair_tickets
    FOR EACH ROW
    WHEN OLD.status != NEW.status
BEGIN
    INSERT INTO repair_status_history (ticket_id, from_status, to_status)
    VALUES (NEW.id, OLD.status, NEW.status);
END;

-- Update customer stats on ticket completion
CREATE TRIGGER IF NOT EXISTS update_customer_repair_stats
    AFTER UPDATE OF status ON repair_tickets
    FOR EACH ROW
    WHEN NEW.status = 'completed' AND OLD.status != 'completed'
BEGIN
    UPDATE repair_customers
    SET total_repairs = total_repairs + 1,
        total_spent = total_spent + COALESCE(NEW.final_price, NEW.quoted_price),
        updated_at = datetime('now')
    WHERE id = NEW.customer_id;
END;

-- Update inventory when parts used
CREATE TRIGGER IF NOT EXISTS decrement_parts_inventory
    AFTER INSERT ON repair_parts
    FOR EACH ROW
BEGIN
    UPDATE parts_inventory
    SET quantity = quantity - NEW.quantity,
        updated_at = datetime('now')
    WHERE id = NEW.part_id;
END;

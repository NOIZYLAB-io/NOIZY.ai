-- ═══════════════════════════════════════════════════════════════════════════
-- NOIZYLAB REPAIRS DATABASE
-- $89 Flat Rate CPU Repair Service
-- ═══════════════════════════════════════════════════════════════════════════

-- Customers
CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    phone TEXT,
    address TEXT,
    city TEXT,
    postal_code TEXT,
    country TEXT DEFAULT 'CA',
    notes TEXT,
    total_repairs INTEGER DEFAULT 0,
    lifetime_value REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Repair Tickets
CREATE TABLE IF NOT EXISTS repair_tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_number TEXT UNIQUE NOT NULL,
    customer_id INTEGER NOT NULL,
    device_type TEXT NOT NULL, -- 'mac', 'pc', 'laptop', 'desktop'
    device_model TEXT,
    device_serial TEXT,
    issue_description TEXT NOT NULL,
    diagnosis TEXT,
    status TEXT DEFAULT 'pending', -- pending, diagnosed, in_progress, waiting_parts, completed, cancelled
    priority TEXT DEFAULT 'normal', -- low, normal, high, urgent
    price REAL DEFAULT 89.00,
    paid BOOLEAN DEFAULT FALSE,
    payment_method TEXT,
    payment_date DATETIME,
    intake_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    diagnosis_date DATETIME,
    completion_date DATETIME,
    pickup_date DATETIME,
    technician_notes TEXT,
    customer_notified BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id)
);

-- Inventory / Parts
CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sku TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    category TEXT, -- 'ram', 'ssd', 'cable', 'thermal_paste', 'battery', etc
    description TEXT,
    quantity INTEGER DEFAULT 0,
    min_quantity INTEGER DEFAULT 5,
    cost REAL,
    supplier TEXT,
    location TEXT, -- shelf/bin location
    compatible_devices TEXT, -- JSON array of compatible device types
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Parts Used in Repairs
CREATE TABLE IF NOT EXISTS repair_parts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id INTEGER NOT NULL,
    inventory_id INTEGER NOT NULL,
    quantity INTEGER DEFAULT 1,
    cost REAL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ticket_id) REFERENCES repair_tickets(id),
    FOREIGN KEY (inventory_id) REFERENCES inventory(id)
);

-- Service History
CREATE TABLE IF NOT EXISTS service_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id INTEGER NOT NULL,
    action TEXT NOT NULL,
    description TEXT,
    performed_by TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ticket_id) REFERENCES repair_tickets(id)
);

-- Appointments
CREATE TABLE IF NOT EXISTS appointments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER,
    ticket_id INTEGER,
    type TEXT NOT NULL, -- 'intake', 'pickup', 'remote_session'
    scheduled_date DATETIME NOT NULL,
    duration_minutes INTEGER DEFAULT 30,
    status TEXT DEFAULT 'scheduled', -- scheduled, confirmed, completed, cancelled, no_show
    notes TEXT,
    reminder_sent BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id),
    FOREIGN KEY (ticket_id) REFERENCES repair_tickets(id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_tickets_status ON repair_tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_customer ON repair_tickets(customer_id);
CREATE INDEX IF NOT EXISTS idx_tickets_number ON repair_tickets(ticket_number);
CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);
CREATE INDEX IF NOT EXISTS idx_inventory_sku ON inventory(sku);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(scheduled_date);

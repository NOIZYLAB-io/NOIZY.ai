-- ═══════════════════════════════════════════════════════════════════════════════
-- MC96 COMMAND CENTRAL DATABASE
-- Network Device Management & Automation
-- GORUNFREE - Rob Plowman + Claude - December 2025
-- ═══════════════════════════════════════════════════════════════════════════════

-- Devices table
CREATE TABLE IF NOT EXISTS devices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    ip TEXT,
    mac TEXT UNIQUE,
    type TEXT CHECK(type IN ('server', 'workstation', 'router', 'switch', 'nas', 'iot', 'mobile', 'other')),
    location TEXT,
    status TEXT DEFAULT 'unknown' CHECK(status IN ('online', 'offline', 'maintenance', 'unknown'))
);

-- Commands table
CREATE TABLE IF NOT EXISTS commands (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    device_id INTEGER NOT NULL,
    command TEXT NOT NULL,
    response TEXT,
    executed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES devices(id)
);

-- Network logs table
CREATE TABLE IF NOT EXISTS network_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    device_id INTEGER,
    event TEXT NOT NULL,
    details TEXT, -- JSON object with event details
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES devices(id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_devices_status ON devices(status);
CREATE INDEX IF NOT EXISTS idx_devices_type ON devices(type);
CREATE INDEX IF NOT EXISTS idx_commands_device ON commands(device_id);
CREATE INDEX IF NOT EXISTS idx_logs_device ON network_logs(device_id);
CREATE INDEX IF NOT EXISTS idx_logs_timestamp ON network_logs(timestamp);

-- ═══════════════════════════════════════════════════════════════════════════
-- MC96 COMMAND CENTRAL
-- Network Device Management & Command Execution
-- ═══════════════════════════════════════════════════════════════════════════

-- Devices (servers, network gear, IoT, etc)
CREATE TABLE IF NOT EXISTS devices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    device_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL, -- 'server', 'router', 'switch', 'ap', 'nas', 'iot', 'workstation'
    manufacturer TEXT,
    model TEXT,
    serial_number TEXT,
    ip_address TEXT,
    mac_address TEXT,
    hostname TEXT,
    location TEXT, -- 'rack1', 'studio', 'office', 'remote'
    os TEXT,
    os_version TEXT,
    firmware_version TEXT,
    ssh_port INTEGER DEFAULT 22,
    api_endpoint TEXT,
    credentials_ref TEXT, -- Reference to encrypted creds in KV
    status TEXT DEFAULT 'online', -- online, offline, maintenance, error
    last_seen DATETIME,
    last_command DATETIME,
    uptime_seconds INTEGER,
    cpu_usage REAL,
    memory_usage REAL,
    disk_usage REAL,
    tags TEXT, -- JSON array
    metadata TEXT, -- JSON for device-specific data
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Device Groups
CREATE TABLE IF NOT EXISTS device_groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    description TEXT,
    device_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Device Group Membership
CREATE TABLE IF NOT EXISTS device_group_members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    group_id INTEGER NOT NULL,
    device_id INTEGER NOT NULL,
    added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (group_id) REFERENCES device_groups(id),
    FOREIGN KEY (device_id) REFERENCES devices(id),
    UNIQUE(group_id, device_id)
);

-- Command Templates
CREATE TABLE IF NOT EXISTS command_templates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    command TEXT NOT NULL,
    command_type TEXT NOT NULL, -- 'ssh', 'api', 'snmp', 'http', 'script'
    variables TEXT, -- JSON array of variables: ['target_ip', 'filename']
    device_types TEXT, -- JSON array of compatible device types
    requires_sudo BOOLEAN DEFAULT FALSE,
    timeout_seconds INTEGER DEFAULT 30,
    is_dangerous BOOLEAN DEFAULT FALSE,
    usage_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Command History
CREATE TABLE IF NOT EXISTS command_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    command_id TEXT UNIQUE NOT NULL,
    device_id INTEGER NOT NULL,
    template_id INTEGER,
    command_raw TEXT NOT NULL,
    command_type TEXT NOT NULL,
    executed_by TEXT, -- user or 'system'
    status TEXT DEFAULT 'pending', -- pending, running, success, failed, timeout
    exit_code INTEGER,
    stdout TEXT,
    stderr TEXT,
    started_at DATETIME,
    completed_at DATETIME,
    duration_ms INTEGER,
    error_message TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES devices(id),
    FOREIGN KEY (template_id) REFERENCES command_templates(id)
);

-- Scheduled Tasks
CREATE TABLE IF NOT EXISTS scheduled_tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    template_id INTEGER NOT NULL,
    device_id INTEGER,
    group_id INTEGER,
    schedule TEXT NOT NULL, -- Cron expression
    variables TEXT, -- JSON
    is_active BOOLEAN DEFAULT TRUE,
    last_run DATETIME,
    next_run DATETIME,
    run_count INTEGER DEFAULT 0,
    failure_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (template_id) REFERENCES command_templates(id),
    FOREIGN KEY (device_id) REFERENCES devices(id),
    FOREIGN KEY (group_id) REFERENCES device_groups(id)
);

-- Alerts
CREATE TABLE IF NOT EXISTS alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    alert_id TEXT UNIQUE NOT NULL,
    device_id INTEGER NOT NULL,
    type TEXT NOT NULL, -- 'offline', 'high_cpu', 'high_memory', 'disk_full', 'error', 'security'
    severity TEXT DEFAULT 'warning', -- info, warning, critical
    title TEXT NOT NULL,
    message TEXT,
    metric_value REAL,
    threshold_value REAL,
    status TEXT DEFAULT 'active', -- active, acknowledged, resolved
    acknowledged_by TEXT,
    acknowledged_at DATETIME,
    resolved_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES devices(id)
);

-- Metrics History (for graphs)
CREATE TABLE IF NOT EXISTS metrics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    device_id INTEGER NOT NULL,
    metric_name TEXT NOT NULL, -- 'cpu', 'memory', 'disk', 'network_in', 'network_out'
    value REAL NOT NULL,
    unit TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES devices(id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_devices_status ON devices(status);
CREATE INDEX IF NOT EXISTS idx_devices_type ON devices(type);
CREATE INDEX IF NOT EXISTS idx_commands_device ON command_history(device_id);
CREATE INDEX IF NOT EXISTS idx_commands_status ON command_history(status);
CREATE INDEX IF NOT EXISTS idx_alerts_device ON alerts(device_id);
CREATE INDEX IF NOT EXISTS idx_alerts_status ON alerts(status);
CREATE INDEX IF NOT EXISTS idx_metrics_device ON metrics(device_id);
CREATE INDEX IF NOT EXISTS idx_metrics_timestamp ON metrics(timestamp);

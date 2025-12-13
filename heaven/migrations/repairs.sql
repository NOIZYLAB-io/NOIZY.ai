-- ================================================================
-- NOIZYLAB Repairs Database Schema
-- Database: noizylab-repairs
-- ================================================================

-- Repairs table - core repair tickets
CREATE TABLE IF NOT EXISTS repairs (
  id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  customer_phone TEXT,
  device_type TEXT NOT NULL,
  issue TEXT NOT NULL,
  status TEXT DEFAULT 'new',
  price INTEGER DEFAULT 89,
  urgency TEXT DEFAULT 'normal',
  source TEXT DEFAULT 'web',
  notes TEXT,
  payment_status TEXT,
  payment_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT
);

-- Repair timeline - status changes and events
CREATE TABLE IF NOT EXISTS repair_timeline (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  repair_id TEXT NOT NULL,
  event TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (repair_id) REFERENCES repairs(id)
);

-- Customers table - for repeat customer tracking
CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE,
  phone TEXT,
  address TEXT,
  notes TEXT,
  repair_count INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT
);

-- Inventory table - parts tracking
CREATE TABLE IF NOT EXISTS inventory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  part_name TEXT NOT NULL,
  sku TEXT UNIQUE,
  quantity INTEGER DEFAULT 0,
  cost REAL,
  supplier TEXT,
  reorder_point INTEGER DEFAULT 5,
  location TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT
);

-- Parts used in repairs
CREATE TABLE IF NOT EXISTS repair_parts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  repair_id TEXT NOT NULL,
  inventory_id INTEGER NOT NULL,
  quantity INTEGER DEFAULT 1,
  created_at TEXT NOT NULL,
  FOREIGN KEY (repair_id) REFERENCES repairs(id),
  FOREIGN KEY (inventory_id) REFERENCES inventory(id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_repairs_status ON repairs(status);
CREATE INDEX IF NOT EXISTS idx_repairs_email ON repairs(customer_email);
CREATE INDEX IF NOT EXISTS idx_repairs_created ON repairs(created_at);
CREATE INDEX IF NOT EXISTS idx_repairs_source ON repairs(source);
CREATE INDEX IF NOT EXISTS idx_timeline_repair ON repair_timeline(repair_id);
CREATE INDEX IF NOT EXISTS idx_timeline_created ON repair_timeline(created_at);
CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);
CREATE INDEX IF NOT EXISTS idx_inventory_sku ON inventory(sku);

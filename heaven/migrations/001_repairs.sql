-- ═══════════════════════════════════════════════════════════════════
-- NOIZYLAB - CPU Repair Service Database Schema
-- Database: DB_REPAIRS (noizylab-repairs)
-- GORUNFREE - Rob Plowman + Claude - December 2025
-- ═══════════════════════════════════════════════════════════════════

-- Lab Repairs Table
CREATE TABLE IF NOT EXISTS lab_repairs (
  id TEXT PRIMARY KEY,
  ticket_number TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT,
  device_type TEXT NOT NULL,
  device_brand TEXT,
  device_model TEXT,
  issue_description TEXT NOT NULL,
  urgency TEXT DEFAULT 'normal',
  repair_type TEXT DEFAULT 'in-person',
  quoted_price REAL DEFAULT 89.00,
  final_price REAL,
  status TEXT DEFAULT 'pending',
  diagnosis TEXT,
  repair_notes TEXT,
  parts_used TEXT,
  technician_id TEXT,
  scheduled_date TEXT,
  completed_date TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for Lab Repairs
CREATE INDEX IF NOT EXISTS idx_lab_repairs_ticket ON lab_repairs(ticket_number);
CREATE INDEX IF NOT EXISTS idx_lab_repairs_email ON lab_repairs(customer_email);
CREATE INDEX IF NOT EXISTS idx_lab_repairs_status ON lab_repairs(status);
CREATE INDEX IF NOT EXISTS idx_lab_repairs_created ON lab_repairs(created_at);

-- NOIZYVOX Artists Table
CREATE TABLE IF NOT EXISTS vox_artists (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  stage_name TEXT,
  voice_type TEXT,
  genres TEXT,
  sample_url TEXT,
  bio TEXT,
  website TEXT,
  social_links TEXT,
  split_percentage INTEGER DEFAULT 75,
  status TEXT DEFAULT 'pending',
  verified_at TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for Artists
CREATE INDEX IF NOT EXISTS idx_vox_artists_email ON vox_artists(email);
CREATE INDEX IF NOT EXISTS idx_vox_artists_status ON vox_artists(status);

-- NOIZYVOX Voices Table
CREATE TABLE IF NOT EXISTS vox_voices (
  id TEXT PRIMARY KEY,
  artist_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  language TEXT DEFAULT 'en',
  accent TEXT,
  style TEXT,
  sample_url TEXT,
  model_url TEXT,
  is_public INTEGER DEFAULT 1,
  usage_count INTEGER DEFAULT 0,
  revenue_generated REAL DEFAULT 0,
  status TEXT DEFAULT 'training',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (artist_id) REFERENCES vox_artists(id)
);

CREATE INDEX IF NOT EXISTS idx_vox_voices_artist ON vox_voices(artist_id);
CREATE INDEX IF NOT EXISTS idx_vox_voices_status ON vox_voices(status);

-- Royalties Table
CREATE TABLE IF NOT EXISTS vox_royalties (
  id TEXT PRIMARY KEY,
  artist_id TEXT NOT NULL,
  voice_id TEXT NOT NULL,
  amount REAL NOT NULL,
  currency TEXT DEFAULT 'USD',
  source TEXT,
  usage_type TEXT,
  payout_status TEXT DEFAULT 'pending',
  payout_date TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (artist_id) REFERENCES vox_artists(id),
  FOREIGN KEY (voice_id) REFERENCES vox_voices(id)
);

CREATE INDEX IF NOT EXISTS idx_vox_royalties_artist ON vox_royalties(artist_id);
CREATE INDEX IF NOT EXISTS idx_vox_royalties_status ON vox_royalties(payout_status);

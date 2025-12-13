-- ═══════════════════════════════════════════════════════════════════
-- NOIZYLAB Repairs Database Schema
-- Migration: 0001_create_repairs_table
--
-- Creates the repairs table for tracking CPU repair bookings
-- with Stripe payment integration.
--
-- To apply this migration:
--   wrangler d1 execute noizylab-repairs --file=migrations/0001_create_repairs_table.sql
-- ═══════════════════════════════════════════════════════════════════

-- Repairs table: stores all repair bookings
CREATE TABLE IF NOT EXISTS repairs (
    id TEXT PRIMARY KEY,
    payment_intent_id TEXT UNIQUE NOT NULL,
    customer_email TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    device_type TEXT NOT NULL,
    issue_description TEXT,
    amount_cents INTEGER NOT NULL DEFAULT 8900,
    currency TEXT NOT NULL DEFAULT 'cad',
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL,
    updated_at TEXT,
    completed_at TEXT
);

-- Index for looking up repairs by payment intent
CREATE INDEX IF NOT EXISTS idx_repairs_payment_intent
ON repairs(payment_intent_id);

-- Index for looking up repairs by customer email
CREATE INDEX IF NOT EXISTS idx_repairs_customer_email
ON repairs(customer_email);

-- Index for filtering by status
CREATE INDEX IF NOT EXISTS idx_repairs_status
ON repairs(status);

-- Index for date range queries
CREATE INDEX IF NOT EXISTS idx_repairs_created_at
ON repairs(created_at);

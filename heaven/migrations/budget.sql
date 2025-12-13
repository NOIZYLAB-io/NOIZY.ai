-- ═══════════════════════════════════════════════════════════════════════════════
--
--   Budget Database Schema
--
--   Database: rsp-master-budget
--
--   Financial tracking for NOIZY.AI operations
--
--   GORUNFREE - Rob Plowman + Claude - December 2025
--
-- ═══════════════════════════════════════════════════════════════════════════════

-- Transactions - all income and expenses
CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  amount REAL NOT NULL,
  category TEXT NOT NULL,
  subcategory TEXT,
  description TEXT,
  type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
  source TEXT,             -- repair, royalty, subscription, etc.
  reference_id TEXT,       -- e.g., repair ID for repair income
  payment_method TEXT,     -- cash, card, etransfer, etc.
  tax_deductible INTEGER DEFAULT 0,
  notes TEXT,
  created_at TEXT NOT NULL
);

-- Accounts - different accounts/funds
CREATE TABLE IF NOT EXISTS accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  type TEXT CHECK(type IN ('checking', 'savings', 'credit', 'cash', 'other')),
  balance REAL DEFAULT 0,
  currency TEXT DEFAULT 'CAD',
  institution TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT
);

-- Recurring transactions - bills, subscriptions, etc.
CREATE TABLE IF NOT EXISTS recurring (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER,
  amount REAL NOT NULL,
  category TEXT,
  description TEXT,
  type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
  frequency TEXT NOT NULL CHECK(frequency IN ('daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'yearly')),
  next_date TEXT,
  last_processed TEXT,
  active INTEGER DEFAULT 1,
  FOREIGN KEY (account_id) REFERENCES accounts(id)
);

-- Budget categories - target spending by category
CREATE TABLE IF NOT EXISTS budget_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category TEXT NOT NULL UNIQUE,
  monthly_limit REAL,
  color TEXT,
  icon TEXT,
  created_at TEXT NOT NULL
);

-- Goals - financial goals
CREATE TABLE IF NOT EXISTS goals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  target_amount REAL NOT NULL,
  current_amount REAL DEFAULT 0,
  deadline TEXT,
  status TEXT DEFAULT 'active' CHECK(status IN ('active', 'completed', 'cancelled')),
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT
);

-- Invoices - for tracking client invoices
CREATE TABLE IF NOT EXISTS invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_number TEXT UNIQUE,
  client_name TEXT NOT NULL,
  client_email TEXT,
  amount REAL NOT NULL,
  tax REAL DEFAULT 0,
  total REAL NOT NULL,
  status TEXT DEFAULT 'pending' CHECK(status IN ('draft', 'pending', 'sent', 'paid', 'overdue', 'cancelled')),
  due_date TEXT,
  paid_date TEXT,
  items TEXT,              -- JSON array of line items
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category);
CREATE INDEX IF NOT EXISTS idx_transactions_created ON transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_transactions_source ON transactions(source);
CREATE INDEX IF NOT EXISTS idx_recurring_frequency ON recurring(frequency);
CREATE INDEX IF NOT EXISTS idx_recurring_next_date ON recurring(next_date);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_client ON invoices(client_email);

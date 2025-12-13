-- ================================================================
-- Budget Database Schema
-- Database: rsp-master-budget
-- ================================================================

-- Transactions table - all income and expenses
CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  amount REAL NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
  account_id INTEGER,
  reference TEXT,
  tags TEXT,
  recurring_id INTEGER,
  created_at TEXT NOT NULL,
  FOREIGN KEY (account_id) REFERENCES accounts(id),
  FOREIGN KEY (recurring_id) REFERENCES recurring(id)
);

-- Accounts table - bank accounts, credit cards, etc.
CREATE TABLE IF NOT EXISTS accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  type TEXT,
  institution TEXT,
  balance REAL DEFAULT 0,
  currency TEXT DEFAULT 'CAD',
  active INTEGER DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT
);

-- Recurring transactions
CREATE TABLE IF NOT EXISTS recurring (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER,
  amount REAL NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
  frequency TEXT NOT NULL,
  day_of_month INTEGER,
  next_date TEXT,
  active INTEGER DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT,
  FOREIGN KEY (account_id) REFERENCES accounts(id)
);

-- Categories for better organization
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  parent_id INTEGER,
  type TEXT,
  budget_amount REAL,
  color TEXT,
  icon TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (parent_id) REFERENCES categories(id)
);

-- Budget goals
CREATE TABLE IF NOT EXISTS goals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  target_amount REAL NOT NULL,
  current_amount REAL DEFAULT 0,
  category TEXT,
  deadline TEXT,
  status TEXT DEFAULT 'active',
  created_at TEXT NOT NULL,
  updated_at TEXT
);

-- Monthly summaries (cached)
CREATE TABLE IF NOT EXISTS monthly_summaries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  year INTEGER NOT NULL,
  month INTEGER NOT NULL,
  total_income REAL DEFAULT 0,
  total_expenses REAL DEFAULT 0,
  net REAL DEFAULT 0,
  by_category TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(year, month)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category);
CREATE INDEX IF NOT EXISTS idx_transactions_created ON transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions(account_id);
CREATE INDEX IF NOT EXISTS idx_recurring_next ON recurring(next_date);
CREATE INDEX IF NOT EXISTS idx_recurring_active ON recurring(active);
CREATE INDEX IF NOT EXISTS idx_goals_status ON goals(status);
CREATE INDEX IF NOT EXISTS idx_summaries_period ON monthly_summaries(year, month);

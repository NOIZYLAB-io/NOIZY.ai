-- ═══════════════════════════════════════════════════════════════════════════════
-- RSP MASTER BUDGET DATABASE
-- Financial Tracking & Budget Management
-- GORUNFREE - Rob Plowman + Claude - December 2025
-- ═══════════════════════════════════════════════════════════════════════════════

-- Accounts table
CREATE TABLE IF NOT EXISTS accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL CHECK(type IN ('checking', 'savings', 'credit', 'investment', 'cash', 'crypto')),
    balance REAL DEFAULT 0
);

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id INTEGER NOT NULL,
    amount REAL NOT NULL,
    category TEXT,
    description TEXT,
    date DATE DEFAULT CURRENT_DATE,
    FOREIGN KEY (account_id) REFERENCES accounts(id)
);

-- Recurring transactions table
CREATE TABLE IF NOT EXISTS recurring (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id INTEGER NOT NULL,
    amount REAL NOT NULL,
    frequency TEXT NOT NULL CHECK(frequency IN ('daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'yearly')),
    next_date DATE NOT NULL,
    description TEXT,
    FOREIGN KEY (account_id) REFERENCES accounts(id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions(account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category);
CREATE INDEX IF NOT EXISTS idx_recurring_account ON recurring(account_id);
CREATE INDEX IF NOT EXISTS idx_recurring_next ON recurring(next_date);

-- Create views for budget analysis
CREATE VIEW IF NOT EXISTS monthly_summary AS
SELECT
    strftime('%Y-%m', date) as month,
    category,
    SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END) as income,
    SUM(CASE WHEN amount < 0 THEN ABS(amount) ELSE 0 END) as expenses
FROM transactions
GROUP BY strftime('%Y-%m', date), category;

CREATE VIEW IF NOT EXISTS account_balances AS
SELECT
    a.name,
    a.type,
    a.balance,
    COALESCE(SUM(t.amount), 0) as calculated_balance
FROM accounts a
LEFT JOIN transactions t ON a.id = t.account_id
GROUP BY a.id;

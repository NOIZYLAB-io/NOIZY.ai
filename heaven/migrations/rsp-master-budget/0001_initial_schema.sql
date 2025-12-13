-- ═══════════════════════════════════════════════════════════════════════════
-- RSP MASTER BUDGET
-- Budget Tracking, Expenses, Income Management
-- ═══════════════════════════════════════════════════════════════════════════

-- Accounts (Bank accounts, credit cards, etc)
CREATE TABLE IF NOT EXISTS accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL, -- 'checking', 'savings', 'credit_card', 'cash', 'investment', 'paypal'
    institution TEXT,
    account_number_last4 TEXT,
    currency TEXT DEFAULT 'CAD',
    current_balance REAL DEFAULT 0,
    available_balance REAL,
    credit_limit REAL, -- For credit cards
    interest_rate REAL,
    is_active BOOLEAN DEFAULT TRUE,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Categories
CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    type TEXT NOT NULL, -- 'income', 'expense'
    parent_id INTEGER,
    icon TEXT,
    color TEXT,
    budget_monthly REAL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (parent_id) REFERENCES categories(id)
);

-- Transactions
CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id INTEGER NOT NULL,
    category_id INTEGER,
    date DATE NOT NULL,
    type TEXT NOT NULL, -- 'income', 'expense', 'transfer'
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'CAD',
    description TEXT NOT NULL,
    payee TEXT,
    reference TEXT, -- Check number, transaction ID
    status TEXT DEFAULT 'cleared', -- pending, cleared, reconciled, void
    is_recurring BOOLEAN DEFAULT FALSE,
    recurring_id INTEGER,
    tags TEXT, -- JSON array
    notes TEXT,
    receipt_url TEXT,
    location TEXT,
    imported_from TEXT, -- 'manual', 'csv', 'bank_sync', 'api'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (account_id) REFERENCES accounts(id),
    FOREIGN KEY (category_id) REFERENCES categories(id)
);

-- Recurring Transactions
CREATE TABLE IF NOT EXISTS recurring (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id INTEGER NOT NULL,
    category_id INTEGER,
    type TEXT NOT NULL, -- 'income', 'expense'
    amount REAL NOT NULL,
    description TEXT NOT NULL,
    payee TEXT,
    frequency TEXT NOT NULL, -- 'daily', 'weekly', 'biweekly', 'monthly', 'yearly'
    day_of_month INTEGER, -- For monthly
    day_of_week INTEGER, -- For weekly (0=Sun, 6=Sat)
    start_date DATE NOT NULL,
    end_date DATE,
    next_date DATE,
    last_generated DATE,
    is_active BOOLEAN DEFAULT TRUE,
    auto_create BOOLEAN DEFAULT TRUE,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (account_id) REFERENCES accounts(id),
    FOREIGN KEY (category_id) REFERENCES categories(id)
);

-- Budgets
CREATE TABLE IF NOT EXISTS budgets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id INTEGER NOT NULL,
    year INTEGER NOT NULL,
    month INTEGER NOT NULL, -- 1-12
    budgeted REAL NOT NULL,
    spent REAL DEFAULT 0,
    remaining REAL,
    carryover REAL DEFAULT 0, -- From previous month
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id),
    UNIQUE(category_id, year, month)
);

-- Goals (Savings goals)
CREATE TABLE IF NOT EXISTS goals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    target_amount REAL NOT NULL,
    current_amount REAL DEFAULT 0,
    target_date DATE,
    account_id INTEGER, -- Optional dedicated account
    priority INTEGER DEFAULT 100,
    status TEXT DEFAULT 'active', -- active, paused, completed, abandoned
    monthly_contribution REAL,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (account_id) REFERENCES accounts(id)
);

-- Income Sources
CREATE TABLE IF NOT EXISTS income_sources (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL, -- 'salary', 'freelance', 'royalty', 'investment', 'rental', 'other'
    employer TEXT,
    expected_amount REAL,
    frequency TEXT, -- 'weekly', 'biweekly', 'monthly', 'quarterly', 'annual', 'irregular'
    is_active BOOLEAN DEFAULT TRUE,
    tax_category TEXT, -- 'employment', 'self_employment', 'passive'
    ytd_amount REAL DEFAULT 0,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Bills (Expected expenses)
CREATE TABLE IF NOT EXISTS bills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category_id INTEGER,
    amount REAL NOT NULL,
    is_variable BOOLEAN DEFAULT FALSE,
    min_amount REAL,
    max_amount REAL,
    due_day INTEGER, -- Day of month
    frequency TEXT DEFAULT 'monthly',
    payee TEXT,
    account_id INTEGER, -- Preferred payment account
    auto_pay BOOLEAN DEFAULT FALSE,
    reminder_days INTEGER DEFAULT 3,
    is_active BOOLEAN DEFAULT TRUE,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id),
    FOREIGN KEY (account_id) REFERENCES accounts(id)
);

-- Monthly Summary
CREATE TABLE IF NOT EXISTS monthly_summary (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    year INTEGER NOT NULL,
    month INTEGER NOT NULL,
    total_income REAL DEFAULT 0,
    total_expenses REAL DEFAULT 0,
    net_income REAL DEFAULT 0,
    total_budgeted REAL DEFAULT 0,
    savings_rate REAL, -- Percentage saved
    top_expense_category TEXT,
    income_vs_prev_month REAL,
    expenses_vs_prev_month REAL,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(year, month)
);

-- Tags
CREATE TABLE IF NOT EXISTS tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    color TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions(account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category_id);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_budgets_period ON budgets(year, month);
CREATE INDEX IF NOT EXISTS idx_recurring_next ON recurring(next_date);

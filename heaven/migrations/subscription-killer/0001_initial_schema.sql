-- ═══════════════════════════════════════════════════════════════════════════
-- SUBSCRIPTION KILLER
-- Track and Cancel Unwanted Subscriptions
-- ═══════════════════════════════════════════════════════════════════════════

-- Subscriptions
CREATE TABLE IF NOT EXISTS subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    provider TEXT NOT NULL, -- Company name
    category TEXT, -- 'software', 'streaming', 'saas', 'hosting', 'api', 'other'
    description TEXT,
    website TEXT,
    login_email TEXT,
    billing_email TEXT,
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    frequency TEXT NOT NULL, -- 'monthly', 'yearly', 'weekly', 'one_time'
    billing_day INTEGER, -- Day of month for billing
    next_billing_date DATE,
    payment_method TEXT, -- 'credit_card', 'paypal', 'bank', 'crypto'
    card_last_four TEXT,
    status TEXT DEFAULT 'active', -- active, cancelled, pending_cancel, paused, expired
    importance TEXT DEFAULT 'medium', -- critical, high, medium, low, none
    usage_level TEXT, -- 'daily', 'weekly', 'monthly', 'rarely', 'never'
    cancel_url TEXT,
    cancel_method TEXT, -- 'online', 'email', 'phone', 'chat', 'mail'
    cancel_difficulty TEXT, -- 'easy', 'medium', 'hard', 'nightmare'
    cancel_notes TEXT, -- Instructions for canceling
    started_date DATE,
    cancelled_date DATE,
    total_spent REAL DEFAULT 0,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Cancellation Tasks
CREATE TABLE IF NOT EXISTS cancel_tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subscription_id INTEGER NOT NULL,
    status TEXT DEFAULT 'pending', -- pending, in_progress, waiting, completed, failed
    assigned_to TEXT, -- 'self', 'ai_agent', 'assistant'
    priority INTEGER DEFAULT 100,
    steps_completed TEXT, -- JSON array of completed steps
    steps_remaining TEXT, -- JSON array of remaining steps
    started_at DATETIME,
    completed_at DATETIME,
    deadline DATE, -- Cancel before next billing
    confirmation_number TEXT,
    confirmation_email TEXT,
    proof_url TEXT, -- Screenshot or email proof
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (subscription_id) REFERENCES subscriptions(id)
);

-- Payment History
CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subscription_id INTEGER NOT NULL,
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    payment_date DATE NOT NULL,
    status TEXT DEFAULT 'completed', -- completed, pending, failed, refunded
    transaction_id TEXT,
    payment_method TEXT,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (subscription_id) REFERENCES subscriptions(id)
);

-- Alternatives (cheaper/better options)
CREATE TABLE IF NOT EXISTS alternatives (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subscription_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    provider TEXT,
    website TEXT,
    amount REAL,
    currency TEXT DEFAULT 'USD',
    frequency TEXT,
    savings_amount REAL,
    savings_percent REAL,
    features_comparison TEXT, -- JSON comparison
    pros TEXT, -- JSON array
    cons TEXT, -- JSON array
    recommendation TEXT,
    status TEXT DEFAULT 'suggested', -- suggested, considering, chosen, rejected
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (subscription_id) REFERENCES subscriptions(id)
);

-- Monthly Summary
CREATE TABLE IF NOT EXISTS monthly_summary (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    year INTEGER NOT NULL,
    month INTEGER NOT NULL,
    total_subscriptions INTEGER,
    active_subscriptions INTEGER,
    cancelled_subscriptions INTEGER,
    total_monthly_cost REAL,
    total_yearly_cost REAL,
    amount_saved REAL, -- From cancellations
    potential_savings REAL, -- If all low-importance cancelled
    category_breakdown TEXT, -- JSON: {software: 100, streaming: 50}
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(year, month)
);

-- Notifications / Reminders
CREATE TABLE IF NOT EXISTS reminders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subscription_id INTEGER,
    type TEXT NOT NULL, -- 'billing_soon', 'free_trial_ending', 'cancel_deadline', 'price_increase'
    title TEXT NOT NULL,
    message TEXT,
    remind_date DATE NOT NULL,
    status TEXT DEFAULT 'pending', -- pending, sent, dismissed
    sent_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (subscription_id) REFERENCES subscriptions(id)
);

-- Kill List (prioritized cancellation queue)
CREATE TABLE IF NOT EXISTS kill_list (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subscription_id INTEGER UNIQUE NOT NULL,
    position INTEGER NOT NULL, -- Priority in kill order
    reason TEXT, -- Why this should be cancelled
    potential_savings REAL,
    target_date DATE,
    status TEXT DEFAULT 'queued', -- queued, in_progress, completed
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (subscription_id) REFERENCES subscriptions(id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_subs_status ON subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_subs_next_billing ON subscriptions(next_billing_date);
CREATE INDEX IF NOT EXISTS idx_subs_category ON subscriptions(category);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON cancel_tasks(status);
CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(payment_date);
CREATE INDEX IF NOT EXISTS idx_reminders_date ON reminders(remind_date);

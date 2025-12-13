-- ═══════════════════════════════════════════════════════════════════════════════
-- SUBSCRIPTION KILLER DATABASE
-- Track and Eliminate Wasteful Subscriptions
-- GORUNFREE - Rob Plowman + Claude - December 2025
-- ═══════════════════════════════════════════════════════════════════════════════

-- Subscriptions table
CREATE TABLE IF NOT EXISTS subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    service_name TEXT NOT NULL,
    cost REAL NOT NULL,
    billing_cycle TEXT DEFAULT 'monthly' CHECK(billing_cycle IN ('monthly', 'yearly', 'weekly', 'quarterly')),
    cancel_url TEXT,
    status TEXT DEFAULT 'active' CHECK(status IN ('active', 'pending_cancel', 'cancelled', 'killed')),
    killed_at DATETIME
);

-- Savings table
CREATE TABLE IF NOT EXISTS savings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subscription_id INTEGER NOT NULL,
    amount_saved REAL NOT NULL,
    date DATE DEFAULT CURRENT_DATE,
    FOREIGN KEY (subscription_id) REFERENCES subscriptions(id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_cost ON subscriptions(cost);
CREATE INDEX IF NOT EXISTS idx_savings_subscription ON savings(subscription_id);
CREATE INDEX IF NOT EXISTS idx_savings_date ON savings(date);

-- Create view for total savings
CREATE VIEW IF NOT EXISTS total_savings AS
SELECT
    COUNT(DISTINCT subscription_id) as subscriptions_killed,
    SUM(amount_saved) as total_saved
FROM savings;

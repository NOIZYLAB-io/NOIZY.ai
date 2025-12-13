-- ═══════════════════════════════════════════════════════════════════════════════
-- NOIZY.AI — Payments Database Schema (DB_PAYMENTS)
-- Payment processing, subscriptions, and royalties
-- ═══════════════════════════════════════════════════════════════════════════════

-- Customer payment methods
CREATE TABLE IF NOT EXISTS payment_methods (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL,

    -- Stripe reference
    stripe_payment_method_id TEXT UNIQUE,
    stripe_customer_id TEXT,

    -- Method type
    type TEXT NOT NULL CHECK (type IN ('card', 'bank_account', 'paypal')),

    -- Card details (last 4 only)
    card_brand TEXT,
    card_last4 TEXT,
    card_exp_month INTEGER,
    card_exp_year INTEGER,

    -- Bank details (last 4 only)
    bank_name TEXT,
    bank_last4 TEXT,

    -- Status
    is_default INTEGER DEFAULT 0,
    active INTEGER DEFAULT 1,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_payment_methods_user ON payment_methods(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_methods_stripe ON payment_methods(stripe_payment_method_id);

-- Stripe customers
CREATE TABLE IF NOT EXISTS stripe_customers (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT UNIQUE NOT NULL,

    -- Stripe reference
    stripe_customer_id TEXT UNIQUE NOT NULL,

    -- Customer info
    email TEXT,
    name TEXT,

    -- Default payment method
    default_payment_method_id TEXT,

    -- Balance
    balance INTEGER DEFAULT 0, -- In cents

    -- Metadata
    metadata JSON DEFAULT '{}',

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_stripe_customers_user ON stripe_customers(user_id);
CREATE INDEX IF NOT EXISTS idx_stripe_customers_stripe ON stripe_customers(stripe_customer_id);

-- Subscriptions
CREATE TABLE IF NOT EXISTS subscriptions (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL,

    -- Stripe references
    stripe_subscription_id TEXT UNIQUE,
    stripe_customer_id TEXT,

    -- Plan info
    plan_id TEXT NOT NULL,
    plan_name TEXT,
    product_id TEXT,

    -- Pricing
    price REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    billing_period TEXT NOT NULL CHECK (billing_period IN ('monthly', 'yearly')),

    -- Status
    status TEXT DEFAULT 'active' CHECK (status IN (
        'trialing', 'active', 'past_due', 'cancelled',
        'unpaid', 'paused', 'incomplete', 'incomplete_expired'
    )),

    -- Billing
    current_period_start TEXT,
    current_period_end TEXT,
    cancel_at_period_end INTEGER DEFAULT 0,
    cancelled_at TEXT,

    -- Trial
    trial_start TEXT,
    trial_end TEXT,

    -- Metadata
    metadata JSON DEFAULT '{}',

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe ON subscriptions(stripe_subscription_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_plan ON subscriptions(plan_id);

-- Invoices
CREATE TABLE IF NOT EXISTS invoices (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL,
    subscription_id TEXT REFERENCES subscriptions(id),

    -- Stripe reference
    stripe_invoice_id TEXT UNIQUE,
    stripe_payment_intent_id TEXT,

    -- Invoice info
    invoice_number TEXT,
    invoice_pdf_url TEXT,

    -- Amounts
    subtotal REAL NOT NULL,
    tax REAL DEFAULT 0,
    discount REAL DEFAULT 0,
    total REAL NOT NULL,
    amount_paid REAL DEFAULT 0,
    amount_due REAL,
    currency TEXT DEFAULT 'USD',

    -- Status
    status TEXT DEFAULT 'draft' CHECK (status IN (
        'draft', 'open', 'paid', 'void', 'uncollectible'
    )),

    -- Dates
    period_start TEXT,
    period_end TEXT,
    due_date TEXT,
    paid_at TEXT,

    -- Metadata
    metadata JSON DEFAULT '{}',

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    finalized_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_invoices_user ON invoices(user_id);
CREATE INDEX IF NOT EXISTS idx_invoices_subscription ON invoices(subscription_id);
CREATE INDEX IF NOT EXISTS idx_invoices_stripe ON invoices(stripe_invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);

-- Invoice items
CREATE TABLE IF NOT EXISTS invoice_items (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    invoice_id TEXT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,

    -- Item info
    description TEXT NOT NULL,
    quantity INTEGER DEFAULT 1,
    unit_amount REAL NOT NULL,
    amount REAL NOT NULL,

    -- Reference
    product_id TEXT,
    plan_id TEXT,

    -- Period
    period_start TEXT,
    period_end TEXT
);

CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice ON invoice_items(invoice_id);

-- Royalties (for NOIZYVOX artists)
CREATE TABLE IF NOT EXISTS royalties (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    artist_user_id TEXT NOT NULL,

    -- Usage reference
    usage_id TEXT, -- Reference to voice usage
    order_id TEXT,
    order_item_id TEXT,

    -- Amounts
    gross_amount REAL NOT NULL, -- Total transaction amount
    platform_fee REAL NOT NULL, -- 25% platform fee
    artist_amount REAL NOT NULL, -- 75% to artist
    currency TEXT DEFAULT 'USD',

    -- Status
    status TEXT DEFAULT 'pending' CHECK (status IN (
        'pending', 'approved', 'paid', 'cancelled'
    )),

    -- Payout reference
    payout_id TEXT,

    -- Metadata
    description TEXT,
    metadata JSON DEFAULT '{}',

    -- Timestamps
    earned_at TEXT DEFAULT (datetime('now')),
    approved_at TEXT,
    paid_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_royalties_artist ON royalties(artist_user_id);
CREATE INDEX IF NOT EXISTS idx_royalties_status ON royalties(status);
CREATE INDEX IF NOT EXISTS idx_royalties_payout ON royalties(payout_id);
CREATE INDEX IF NOT EXISTS idx_royalties_earned ON royalties(earned_at);

-- Payouts to artists
CREATE TABLE IF NOT EXISTS payouts (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    artist_user_id TEXT NOT NULL,

    -- Amounts
    amount REAL NOT NULL,
    fee REAL DEFAULT 0, -- Transfer fee
    net_amount REAL NOT NULL,
    currency TEXT DEFAULT 'USD',

    -- Method
    payout_method TEXT NOT NULL CHECK (payout_method IN ('stripe', 'paypal', 'bank')),

    -- External references
    stripe_transfer_id TEXT,
    stripe_payout_id TEXT,
    paypal_batch_id TEXT,

    -- Destination
    destination_account TEXT,
    destination_last4 TEXT,

    -- Status
    status TEXT DEFAULT 'pending' CHECK (status IN (
        'pending', 'in_transit', 'paid', 'failed', 'cancelled'
    )),

    -- Error info
    failure_code TEXT,
    failure_message TEXT,

    -- Period covered
    period_start TEXT,
    period_end TEXT,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    initiated_at TEXT,
    arrival_date TEXT,
    completed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_payouts_artist ON payouts(artist_user_id);
CREATE INDEX IF NOT EXISTS idx_payouts_status ON payouts(status);
CREATE INDEX IF NOT EXISTS idx_payouts_created ON payouts(created_at);

-- Usage tracking (for pay-per-use or metered billing)
CREATE TABLE IF NOT EXISTS usage_records (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL,
    subscription_id TEXT REFERENCES subscriptions(id),

    -- Usage type
    usage_type TEXT NOT NULL CHECK (usage_type IN (
        'api_call', 'voice_synthesis', 'storage', 'bandwidth',
        'ai_tokens', 'transcription_minutes'
    )),

    -- Quantity
    quantity REAL NOT NULL,
    unit TEXT, -- e.g., 'calls', 'characters', 'bytes', 'minutes'

    -- Pricing
    unit_price REAL,
    total_price REAL,

    -- Reference
    resource_id TEXT, -- What was used
    metadata JSON DEFAULT '{}',

    -- Timestamp
    recorded_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_usage_user ON usage_records(user_id);
CREATE INDEX IF NOT EXISTS idx_usage_subscription ON usage_records(subscription_id);
CREATE INDEX IF NOT EXISTS idx_usage_type ON usage_records(usage_type);
CREATE INDEX IF NOT EXISTS idx_usage_recorded ON usage_records(recorded_at);

-- Stripe webhook events (for idempotency)
CREATE TABLE IF NOT EXISTS stripe_events (
    id TEXT PRIMARY KEY, -- Stripe event ID
    type TEXT NOT NULL,
    data JSON NOT NULL,
    processed INTEGER DEFAULT 0,
    error TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    processed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_stripe_events_type ON stripe_events(type);
CREATE INDEX IF NOT EXISTS idx_stripe_events_processed ON stripe_events(processed);

-- Tax calculations
CREATE TABLE IF NOT EXISTS tax_rates (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- Location
    country TEXT NOT NULL,
    state TEXT,
    city TEXT,
    postal_code TEXT,

    -- Rate
    rate REAL NOT NULL, -- As decimal (0.08 = 8%)
    rate_type TEXT DEFAULT 'sales' CHECK (rate_type IN ('sales', 'vat', 'gst')),

    -- Description
    description TEXT,

    -- Stripe reference
    stripe_tax_rate_id TEXT,

    -- Status
    active INTEGER DEFAULT 1,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),

    UNIQUE(country, state, city, postal_code, rate_type)
);

CREATE INDEX IF NOT EXISTS idx_tax_rates_location ON tax_rates(country, state);

-- ═══════════════════════════════════════════════════════════════════════════════
-- Views
-- ═══════════════════════════════════════════════════════════════════════════════

-- Artist earnings summary
CREATE VIEW IF NOT EXISTS artist_earnings_summary AS
SELECT
    artist_user_id,
    SUM(CASE WHEN status = 'pending' THEN artist_amount ELSE 0 END) as pending_earnings,
    SUM(CASE WHEN status = 'approved' THEN artist_amount ELSE 0 END) as approved_earnings,
    SUM(CASE WHEN status = 'paid' THEN artist_amount ELSE 0 END) as paid_earnings,
    SUM(artist_amount) as total_earnings,
    COUNT(*) as total_transactions
FROM royalties
GROUP BY artist_user_id;

-- Monthly revenue
CREATE VIEW IF NOT EXISTS monthly_revenue AS
SELECT
    strftime('%Y-%m', created_at) as month,
    SUM(total) as total_revenue,
    COUNT(*) as order_count,
    AVG(total) as avg_order_value
FROM invoices
WHERE status = 'paid'
GROUP BY strftime('%Y-%m', created_at);

-- ═══════════════════════════════════════════════════════════════════════════════
-- Triggers
-- ═══════════════════════════════════════════════════════════════════════════════

-- Update subscription timestamp
CREATE TRIGGER IF NOT EXISTS update_subscription_timestamp
    AFTER UPDATE ON subscriptions
    FOR EACH ROW
BEGIN
    UPDATE subscriptions SET updated_at = datetime('now') WHERE id = NEW.id;
END;

-- Calculate royalty amounts
CREATE TRIGGER IF NOT EXISTS calculate_royalty_amounts
    BEFORE INSERT ON royalties
    FOR EACH ROW
    WHEN NEW.platform_fee IS NULL OR NEW.artist_amount IS NULL
BEGIN
    SELECT RAISE(ABORT, 'platform_fee and artist_amount must be calculated before insert');
END;

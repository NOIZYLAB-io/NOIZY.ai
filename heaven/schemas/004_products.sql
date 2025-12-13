-- ═══════════════════════════════════════════════════════════════════════════════
-- NOIZY.AI — Products Database Schema (DB_PRODUCTS)
-- Product catalog, pricing, inventory, and subscriptions
-- ═══════════════════════════════════════════════════════════════════════════════

-- Product categories
CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- Category info
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,

    -- Hierarchy
    parent_id TEXT REFERENCES categories(id) ON DELETE SET NULL,

    -- Display
    icon TEXT,
    color TEXT,
    sort_order INTEGER DEFAULT 0,

    -- Status
    active INTEGER DEFAULT 1,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_categories_slug ON categories(slug);
CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id);

-- Products
CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- Basic info
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    short_description TEXT,

    -- Categorization
    category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
    app TEXT CHECK (app IN ('vox', 'books', 'lab', 'codemaster', 'lifeluv', 'portal')),

    -- Product type
    type TEXT NOT NULL CHECK (type IN (
        'subscription', 'one_time', 'service', 'digital', 'physical', 'bundle'
    )),

    -- Pricing
    price REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    compare_at_price REAL, -- For showing "was $X, now $Y"

    -- For subscriptions
    billing_period TEXT CHECK (billing_period IN ('monthly', 'yearly', 'weekly', 'one_time')),
    trial_days INTEGER DEFAULT 0,

    -- Inventory (for physical/limited items)
    track_inventory INTEGER DEFAULT 0,
    inventory_count INTEGER DEFAULT 0,
    allow_backorder INTEGER DEFAULT 0,

    -- Digital delivery
    digital_url TEXT,
    download_limit INTEGER,

    -- Media
    image_url TEXT,
    gallery_urls JSON DEFAULT '[]',

    -- SEO
    meta_title TEXT,
    meta_description TEXT,

    -- Status
    status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'archived', 'out_of_stock')),
    featured INTEGER DEFAULT 0,

    -- Metadata
    metadata JSON DEFAULT '{}',

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    published_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_app ON products(app);
CREATE INDEX IF NOT EXISTS idx_products_type ON products(type);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_products_featured ON products(featured);

-- Product variants (sizes, tiers, etc.)
CREATE TABLE IF NOT EXISTS product_variants (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,

    -- Variant info
    name TEXT NOT NULL,
    sku TEXT UNIQUE,

    -- Pricing override
    price REAL,
    compare_at_price REAL,

    -- Inventory
    inventory_count INTEGER DEFAULT 0,

    -- Options (e.g., {"size": "large", "color": "blue"})
    options JSON DEFAULT '{}',

    -- Media
    image_url TEXT,

    -- Status
    active INTEGER DEFAULT 1,

    -- Sort order
    sort_order INTEGER DEFAULT 0,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_variants_sku ON product_variants(sku);

-- Subscription plans (detailed plan definitions)
CREATE TABLE IF NOT EXISTS subscription_plans (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,

    -- Plan info
    name TEXT NOT NULL,
    description TEXT,

    -- Stripe integration
    stripe_price_id TEXT,
    stripe_product_id TEXT,

    -- Pricing
    price REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    billing_period TEXT NOT NULL CHECK (billing_period IN ('monthly', 'yearly')),

    -- Features included
    features JSON DEFAULT '[]',

    -- Limits
    limits JSON DEFAULT '{}', -- e.g., {"api_calls": 1000, "storage_gb": 10}

    -- Trial
    trial_days INTEGER DEFAULT 0,

    -- Status
    active INTEGER DEFAULT 1,
    featured INTEGER DEFAULT 0,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_plans_product ON subscription_plans(product_id);
CREATE INDEX IF NOT EXISTS idx_plans_stripe ON subscription_plans(stripe_price_id);

-- Coupons and discounts
CREATE TABLE IF NOT EXISTS coupons (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- Coupon info
    code TEXT UNIQUE NOT NULL,
    description TEXT,

    -- Discount type
    discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed', 'free_trial')),
    discount_value REAL NOT NULL, -- Percentage (0-100) or fixed amount

    -- Restrictions
    min_purchase REAL,
    max_discount REAL, -- Cap for percentage discounts

    -- Applicable products (NULL = all)
    product_ids JSON, -- Array of product IDs
    category_ids JSON, -- Array of category IDs

    -- Usage limits
    max_uses INTEGER,
    max_uses_per_user INTEGER DEFAULT 1,
    current_uses INTEGER DEFAULT 0,

    -- Validity
    starts_at TEXT,
    expires_at TEXT,

    -- Status
    active INTEGER DEFAULT 1,

    -- Stripe integration
    stripe_coupon_id TEXT,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_coupons_code ON coupons(code);
CREATE INDEX IF NOT EXISTS idx_coupons_active ON coupons(active);
CREATE INDEX IF NOT EXISTS idx_coupons_expires ON coupons(expires_at);

-- Price history (for analytics)
CREATE TABLE IF NOT EXISTS price_history (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    variant_id TEXT REFERENCES product_variants(id) ON DELETE CASCADE,

    -- Price info
    old_price REAL NOT NULL,
    new_price REAL NOT NULL,
    currency TEXT DEFAULT 'USD',

    -- Reason
    reason TEXT,
    changed_by TEXT, -- User ID who made the change

    -- Timestamp
    changed_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_price_history_product ON price_history(product_id);

-- Product bundles
CREATE TABLE IF NOT EXISTS bundles (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),

    -- Bundle info
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,

    -- Pricing
    price REAL NOT NULL, -- Bundle price
    savings_amount REAL, -- Amount saved vs buying individually

    -- Media
    image_url TEXT,

    -- Status
    active INTEGER DEFAULT 1,
    featured INTEGER DEFAULT 0,

    -- Validity
    starts_at TEXT,
    expires_at TEXT,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_bundles_slug ON bundles(slug);

-- Bundle items
CREATE TABLE IF NOT EXISTS bundle_items (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    bundle_id TEXT NOT NULL REFERENCES bundles(id) ON DELETE CASCADE,
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,

    -- Quantity
    quantity INTEGER DEFAULT 1,

    -- Sort order
    sort_order INTEGER DEFAULT 0,

    UNIQUE(bundle_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_bundle_items_bundle ON bundle_items(bundle_id);

-- Product reviews
CREATE TABLE IF NOT EXISTS product_reviews (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,

    -- Review content
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    title TEXT,
    content TEXT,

    -- Verification
    verified_purchase INTEGER DEFAULT 0,

    -- Moderation
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'flagged')),

    -- Helpfulness
    helpful_count INTEGER DEFAULT 0,

    -- Response
    response TEXT,
    responded_at TEXT,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_reviews_product ON product_reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user ON product_reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_status ON product_reviews(status);
CREATE INDEX IF NOT EXISTS idx_reviews_rating ON product_reviews(rating);

-- Wishlist
CREATE TABLE IF NOT EXISTS wishlists (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT NOT NULL,
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    variant_id TEXT REFERENCES product_variants(id) ON DELETE CASCADE,

    -- Notification
    notify_on_sale INTEGER DEFAULT 0,
    notify_on_restock INTEGER DEFAULT 0,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),

    UNIQUE(user_id, product_id, variant_id)
);

CREATE INDEX IF NOT EXISTS idx_wishlist_user ON wishlists(user_id);

-- ═══════════════════════════════════════════════════════════════════════════════
-- Default Categories
-- ═══════════════════════════════════════════════════════════════════════════════

INSERT OR IGNORE INTO categories (id, name, slug, description, icon, color) VALUES
    ('voice-ai', 'Voice AI', 'voice-ai', 'Voice synthesis and AI voice products', '🎤', '#ff3366'),
    ('audiobooks', 'Audiobooks', 'audiobooks', 'Children''s audiobooks and stories', '📚', '#ff9500'),
    ('tech-services', 'Tech Services', 'tech-services', 'Computer repair and tech support', '💻', '#00aaff'),
    ('subscriptions', 'Subscriptions', 'subscriptions', 'Monthly and yearly subscription plans', '⭐', '#9945ff'),
    ('developer-tools', 'Developer Tools', 'developer-tools', 'APIs and developer resources', '🛠️', '#00ff88');

-- ═══════════════════════════════════════════════════════════════════════════════
-- Triggers
-- ═══════════════════════════════════════════════════════════════════════════════

-- Update product timestamp
CREATE TRIGGER IF NOT EXISTS update_product_timestamp
    AFTER UPDATE ON products
    FOR EACH ROW
BEGIN
    UPDATE products SET updated_at = datetime('now') WHERE id = NEW.id;
END;

-- Track price changes
CREATE TRIGGER IF NOT EXISTS track_price_change
    AFTER UPDATE OF price ON products
    FOR EACH ROW
    WHEN OLD.price != NEW.price
BEGIN
    INSERT INTO price_history (product_id, old_price, new_price)
    VALUES (NEW.id, OLD.price, NEW.price);
END;

-- Update coupon usage count
CREATE TRIGGER IF NOT EXISTS update_coupon_usage
    AFTER UPDATE OF current_uses ON coupons
    FOR EACH ROW
    WHEN NEW.current_uses >= NEW.max_uses AND NEW.max_uses IS NOT NULL
BEGIN
    UPDATE coupons SET active = 0 WHERE id = NEW.id;
END;

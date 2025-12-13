-- ═══════════════════════════════════════════════════════════════════════════════
-- NOIZY.AI — Orders Database Schema (DB_ORDERS)
-- Order management, fulfillment, and customer purchases
-- ═══════════════════════════════════════════════════════════════════════════════

-- Shopping carts
CREATE TABLE IF NOT EXISTS carts (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT, -- NULL for guest carts
    session_id TEXT, -- For guest cart identification

    -- Totals (cached)
    subtotal REAL DEFAULT 0,
    discount_total REAL DEFAULT 0,
    tax_total REAL DEFAULT 0,
    total REAL DEFAULT 0,

    -- Currency
    currency TEXT DEFAULT 'USD',

    -- Applied coupon
    coupon_id TEXT,
    coupon_code TEXT,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    expires_at TEXT -- For abandoned cart cleanup
);

CREATE INDEX IF NOT EXISTS idx_carts_user ON carts(user_id);
CREATE INDEX IF NOT EXISTS idx_carts_session ON carts(session_id);
CREATE INDEX IF NOT EXISTS idx_carts_expires ON carts(expires_at);

-- Cart items
CREATE TABLE IF NOT EXISTS cart_items (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    cart_id TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,

    -- Product info (denormalized for performance)
    product_id TEXT NOT NULL,
    variant_id TEXT,
    product_name TEXT NOT NULL,
    variant_name TEXT,

    -- Quantity and pricing
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price REAL NOT NULL,
    total_price REAL NOT NULL,

    -- Metadata
    metadata JSON DEFAULT '{}',

    -- Timestamps
    added_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_product ON cart_items(product_id);

-- Orders
CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    order_number TEXT UNIQUE NOT NULL, -- Human-readable order number

    -- Customer
    user_id TEXT,
    email TEXT NOT NULL,

    -- Status
    status TEXT DEFAULT 'pending' CHECK (status IN (
        'pending', 'confirmed', 'processing', 'shipped',
        'delivered', 'completed', 'cancelled', 'refunded'
    )),

    -- Payment status
    payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN (
        'pending', 'authorized', 'paid', 'partially_refunded',
        'refunded', 'failed', 'cancelled'
    )),

    -- Fulfillment status
    fulfillment_status TEXT DEFAULT 'unfulfilled' CHECK (fulfillment_status IN (
        'unfulfilled', 'partially_fulfilled', 'fulfilled', 'cancelled'
    )),

    -- Pricing
    currency TEXT DEFAULT 'USD',
    subtotal REAL NOT NULL,
    discount_total REAL DEFAULT 0,
    tax_total REAL DEFAULT 0,
    shipping_total REAL DEFAULT 0,
    total REAL NOT NULL,

    -- Coupon used
    coupon_id TEXT,
    coupon_code TEXT,
    coupon_discount REAL DEFAULT 0,

    -- Billing address
    billing_name TEXT,
    billing_email TEXT,
    billing_phone TEXT,
    billing_address_line1 TEXT,
    billing_address_line2 TEXT,
    billing_city TEXT,
    billing_state TEXT,
    billing_postal_code TEXT,
    billing_country TEXT,

    -- Shipping address (for physical products)
    shipping_name TEXT,
    shipping_phone TEXT,
    shipping_address_line1 TEXT,
    shipping_address_line2 TEXT,
    shipping_city TEXT,
    shipping_state TEXT,
    shipping_postal_code TEXT,
    shipping_country TEXT,

    -- Notes
    customer_notes TEXT,
    internal_notes TEXT,

    -- Source
    source TEXT DEFAULT 'web' CHECK (source IN ('web', 'api', 'admin', 'subscription', 'gift')),
    source_app TEXT,

    -- Metadata
    metadata JSON DEFAULT '{}',

    -- Stripe integration
    stripe_payment_intent_id TEXT,
    stripe_checkout_session_id TEXT,

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    paid_at TEXT,
    shipped_at TEXT,
    delivered_at TEXT,
    completed_at TEXT,
    cancelled_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(email);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_payment ON orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_stripe ON orders(stripe_payment_intent_id);

-- Order items (line items)
CREATE TABLE IF NOT EXISTS order_items (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,

    -- Product info (denormalized - snapshot at time of order)
    product_id TEXT NOT NULL,
    variant_id TEXT,
    product_name TEXT NOT NULL,
    variant_name TEXT,
    sku TEXT,

    -- Pricing
    unit_price REAL NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    subtotal REAL NOT NULL,
    discount REAL DEFAULT 0,
    tax REAL DEFAULT 0,
    total REAL NOT NULL,

    -- For digital products
    download_url TEXT,
    download_count INTEGER DEFAULT 0,
    download_limit INTEGER,

    -- For subscriptions
    subscription_id TEXT,

    -- Fulfillment
    fulfilled_quantity INTEGER DEFAULT 0,
    fulfillment_status TEXT DEFAULT 'unfulfilled',

    -- Metadata (product options, customizations, etc.)
    metadata JSON DEFAULT '{}',

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_order_items_subscription ON order_items(subscription_id);

-- Order status history
CREATE TABLE IF NOT EXISTS order_status_history (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,

    -- Status change
    from_status TEXT,
    to_status TEXT NOT NULL,
    status_type TEXT NOT NULL CHECK (status_type IN ('order', 'payment', 'fulfillment')),

    -- Context
    note TEXT,
    changed_by TEXT, -- User ID or 'system'

    -- Timestamp
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_order_history_order ON order_status_history(order_id);

-- Order transactions (payments, refunds)
CREATE TABLE IF NOT EXISTS order_transactions (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,

    -- Transaction type
    type TEXT NOT NULL CHECK (type IN ('charge', 'refund', 'partial_refund', 'chargeback')),

    -- Amount
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'USD',

    -- Status
    status TEXT NOT NULL CHECK (status IN ('pending', 'success', 'failed')),

    -- Payment method
    payment_method TEXT,

    -- External reference
    stripe_transaction_id TEXT,
    stripe_refund_id TEXT,

    -- Error info
    error_code TEXT,
    error_message TEXT,

    -- Metadata
    metadata JSON DEFAULT '{}',

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_transactions_order ON order_transactions(order_id);
CREATE INDEX IF NOT EXISTS idx_transactions_stripe ON order_transactions(stripe_transaction_id);

-- Shipments
CREATE TABLE IF NOT EXISTS shipments (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,

    -- Carrier info
    carrier TEXT,
    tracking_number TEXT,
    tracking_url TEXT,

    -- Status
    status TEXT DEFAULT 'pending' CHECK (status IN (
        'pending', 'label_created', 'in_transit',
        'out_for_delivery', 'delivered', 'returned'
    )),

    -- Dates
    shipped_at TEXT,
    estimated_delivery TEXT,
    delivered_at TEXT,

    -- Metadata
    metadata JSON DEFAULT '{}',

    -- Timestamps
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_shipments_order ON shipments(order_id);
CREATE INDEX IF NOT EXISTS idx_shipments_tracking ON shipments(tracking_number);

-- Shipment items
CREATE TABLE IF NOT EXISTS shipment_items (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    shipment_id TEXT NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
    order_item_id TEXT NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,

    quantity INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_shipment_items_shipment ON shipment_items(shipment_id);

-- Abandoned cart tracking
CREATE TABLE IF NOT EXISTS abandoned_carts (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    cart_id TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,

    -- Customer info
    email TEXT,
    user_id TEXT,

    -- Cart snapshot
    cart_total REAL,
    item_count INTEGER,
    items JSON, -- Snapshot of items

    -- Recovery attempts
    recovery_email_sent INTEGER DEFAULT 0,
    recovery_email_sent_at TEXT,
    recovered INTEGER DEFAULT 0,
    recovered_order_id TEXT,

    -- Timestamps
    abandoned_at TEXT DEFAULT (datetime('now')),
    recovered_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_abandoned_cart ON abandoned_carts(cart_id);
CREATE INDEX IF NOT EXISTS idx_abandoned_email ON abandoned_carts(email);
CREATE INDEX IF NOT EXISTS idx_abandoned_recovered ON abandoned_carts(recovered);

-- ═══════════════════════════════════════════════════════════════════════════════
-- Functions for order number generation
-- ═══════════════════════════════════════════════════════════════════════════════

-- Order numbers will be generated in application code with format: NOI-YYYYMMDD-XXXXX

-- ═══════════════════════════════════════════════════════════════════════════════
-- Triggers
-- ═══════════════════════════════════════════════════════════════════════════════

-- Update order timestamp
CREATE TRIGGER IF NOT EXISTS update_order_timestamp
    AFTER UPDATE ON orders
    FOR EACH ROW
BEGIN
    UPDATE orders SET updated_at = datetime('now') WHERE id = NEW.id;
END;

-- Record order status changes
CREATE TRIGGER IF NOT EXISTS record_order_status_change
    AFTER UPDATE OF status ON orders
    FOR EACH ROW
    WHEN OLD.status != NEW.status
BEGIN
    INSERT INTO order_status_history (order_id, from_status, to_status, status_type)
    VALUES (NEW.id, OLD.status, NEW.status, 'order');
END;

-- Record payment status changes
CREATE TRIGGER IF NOT EXISTS record_payment_status_change
    AFTER UPDATE OF payment_status ON orders
    FOR EACH ROW
    WHEN OLD.payment_status != NEW.payment_status
BEGIN
    INSERT INTO order_status_history (order_id, from_status, to_status, status_type)
    VALUES (NEW.id, OLD.payment_status, NEW.payment_status, 'payment');
END;

-- Update cart timestamp
CREATE TRIGGER IF NOT EXISTS update_cart_timestamp
    AFTER UPDATE ON carts
    FOR EACH ROW
BEGIN
    UPDATE carts SET updated_at = datetime('now') WHERE id = NEW.id;
END;

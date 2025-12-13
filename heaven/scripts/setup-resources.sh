#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════════════
# NOIZY.AI — Resource Setup Script
# Creates all Cloudflare resources (D1, KV, R2, Vectorize, Queues)
# ═══════════════════════════════════════════════════════════════════════════════

set -e

echo "╔═══════════════════════════════════════════════════════════════════════════════╗"
echo "║                    NOIZY.AI - Infrastructure Setup                            ║"
echo "╚═══════════════════════════════════════════════════════════════════════════════╝"
echo ""

# Check if wrangler is installed
if ! command -v wrangler &> /dev/null; then
    echo "Error: wrangler CLI not found. Install with: npm install -g wrangler"
    exit 1
fi

# Check if logged in
if ! wrangler whoami &> /dev/null; then
    echo "Please login to Cloudflare first:"
    wrangler login
fi

echo "Creating D1 Databases..."
echo "─────────────────────────────────────────────────────────────────────────────────"

# D1 Databases (only create if they don't exist)
databases=(
    "noizy-users"
    "noizy-sessions"
    "noizy-products"
    "noizy-orders"
    "noizy-payments"
    "noizy-content"
    "noizy-analytics"
)

for db in "${databases[@]}"; do
    echo "Creating D1 database: $db"
    wrangler d1 create "$db" 2>/dev/null || echo "  (already exists or error)"
done

echo ""
echo "Creating KV Namespaces..."
echo "─────────────────────────────────────────────────────────────────────────────────"

# KV Namespaces
namespaces=(
    "AUTH_TOKENS"
    "REFRESH_TOKENS"
    "PRICING"
    "INVENTORY"
    "CACHE"
    "API_CACHE"
    "RATE_LIMITS"
    "BLOCKED_IPS"
    "FEATURE_FLAGS"
    "CONFIG"
    "AI_CONTEXT"
    "MEMCELLS"
    "NOTIFICATIONS"
    "WEBHOOKS"
    "METRICS"
)

for ns in "${namespaces[@]}"; do
    echo "Creating KV namespace: $ns"
    wrangler kv:namespace create "$ns" 2>/dev/null || echo "  (already exists or error)"
done

echo ""
echo "Creating R2 Buckets..."
echo "─────────────────────────────────────────────────────────────────────────────────"

# R2 Buckets
buckets=(
    "noizy-media"
    "noizy-backups"
)

for bucket in "${buckets[@]}"; do
    echo "Creating R2 bucket: $bucket"
    wrangler r2 bucket create "$bucket" 2>/dev/null || echo "  (already exists or error)"
done

echo ""
echo "Creating Vectorize Indexes..."
echo "─────────────────────────────────────────────────────────────────────────────────"

# Vectorize Indexes
echo "Creating Vectorize index: noizy-content-embeddings"
wrangler vectorize create noizy-content-embeddings --dimensions=1536 --metric=cosine 2>/dev/null || echo "  (already exists or error)"

echo "Creating Vectorize index: noizy-memory-embeddings"
wrangler vectorize create noizy-memory-embeddings --dimensions=1536 --metric=cosine 2>/dev/null || echo "  (already exists or error)"

echo ""
echo "Creating Queues..."
echo "─────────────────────────────────────────────────────────────────────────────────"

# Queues
queues=(
    "noizy-email-queue"
    "noizy-analytics-queue"
    "noizy-webhook-queue"
)

for queue in "${queues[@]}"; do
    echo "Creating Queue: $queue"
    wrangler queues create "$queue" 2>/dev/null || echo "  (already exists or error)"
done

echo ""
echo "╔═══════════════════════════════════════════════════════════════════════════════╗"
echo "║                         Setup Complete!                                       ║"
echo "╚═══════════════════════════════════════════════════════════════════════════════╝"
echo ""
echo "Next steps:"
echo "1. Copy the database/namespace IDs from the output above"
echo "2. Update wrangler.toml with the actual IDs"
echo "3. Run database migrations: npm run migrate"
echo "4. Set secrets: wrangler secret put <SECRET_NAME>"
echo ""
echo "Required secrets:"
echo "  - JWT_SECRET"
echo "  - STRIPE_SECRET_KEY"
echo "  - STRIPE_WEBHOOK_SECRET"
echo "  - TWILIO_ACCOUNT_SID"
echo "  - TWILIO_AUTH_TOKEN"
echo "  - TWILIO_PHONE_NUMBER"
echo "  - SLACK_WEBHOOK_URL"
echo "  - ENCRYPTION_KEY"
echo "  - MCP_SECRET"
echo ""

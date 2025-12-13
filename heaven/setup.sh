#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════════════
#
#   HEAVEN SETUP SCRIPT
#   NOIZY.AI Infrastructure Deployment
#
#   Run this after authenticating with: wrangler login
#
#   GORUNFREE - Rob Plowman + Claude - December 2025
#
# ═══════════════════════════════════════════════════════════════════════════════

set -e

echo "═══════════════════════════════════════════════════════════════════════════════"
echo "   ██╗  ██╗███████╗ █████╗ ██╗   ██╗███████╗███╗   ██╗"
echo "   ██║  ██║██╔════╝██╔══██╗██║   ██║██╔════╝████╗  ██║"
echo "   ███████║█████╗  ███████║██║   ██║█████╗  ██╔██╗ ██║"
echo "   ██╔══██║██╔══╝  ██╔══██║╚██╗ ██╔╝██╔══╝  ██║╚██╗██║"
echo "   ██║  ██║███████╗██║  ██║ ╚████╔╝ ███████╗██║ ╚████║"
echo "   ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝  ╚═══╝  ╚══════╝╚═╝  ╚═══╝"
echo ""
echo "   NOIZY.AI INFRASTRUCTURE SETUP"
echo "═══════════════════════════════════════════════════════════════════════════════"
echo ""

# Check if wrangler is authenticated
echo "🔐 Checking wrangler authentication..."
if ! npx wrangler whoami 2>/dev/null | grep -q "You are logged in"; then
    echo "❌ Not authenticated. Please run: wrangler login"
    exit 1
fi
echo "✅ Authenticated!"
echo ""

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 1: List existing D1 databases
# ═══════════════════════════════════════════════════════════════════════════════
echo "📊 STEP 1: Listing D1 Databases..."
echo "─────────────────────────────────────────────────────────────────────────────"
npx wrangler d1 list
echo ""

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 2: List existing KV namespaces
# ═══════════════════════════════════════════════════════════════════════════════
echo "📦 STEP 2: Listing KV Namespaces..."
echo "─────────────────────────────────────────────────────────────────────────────"
npx wrangler kv namespace list
echo ""

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 3: Run D1 Migrations
# ═══════════════════════════════════════════════════════════════════════════════
echo "🗄️  STEP 3: Running D1 Migrations..."
echo "─────────────────────────────────────────────────────────────────────────────"

# Array of databases with migrations
declare -A DATABASES=(
    ["noizylab-repairs"]="DB_REPAIRS"
    ["aquarium-archive"]="DB_AQUARIUM"
    ["agent-memory"]="DB_MEMORY"
    ["email-command-center"]="DB_EMAIL"
    ["mc96-command-central"]="DB_MC96"
    ["godaddy-escape-tracker"]="DB_DOMAINS"
    ["ai-router-brain"]="DB_ROUTER"
    ["subscription-killer"]="DB_SUBS"
    ["tencc-pipeline"]="DB_TENCC"
    ["rsp-master-budget"]="DB_BUDGET"
)

for db in "${!DATABASES[@]}"; do
    migration_file="migrations/$db/0001_initial_schema.sql"
    if [ -f "$migration_file" ]; then
        echo "📝 Migrating $db..."
        if npx wrangler d1 execute "$db" --file="$migration_file" --remote 2>/dev/null; then
            echo "   ✅ $db migrated successfully!"
        else
            echo "   ⚠️  $db migration failed or already applied"
        fi
    else
        echo "   ⚠️  No migration file for $db"
    fi
done
echo ""

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 4: Deploy Worker
# ═══════════════════════════════════════════════════════════════════════════════
echo "🚀 STEP 4: Deploying HEAVEN worker..."
echo "─────────────────────────────────────────────────────────────────────────────"
npx wrangler deploy
echo ""

# ═══════════════════════════════════════════════════════════════════════════════
# COMPLETE
# ═══════════════════════════════════════════════════════════════════════════════
echo "═══════════════════════════════════════════════════════════════════════════════"
echo "   🎉 HEAVEN DEPLOYMENT COMPLETE!"
echo ""
echo "   Your NOIZY.AI empire is now live:"
echo "   • noizy.ai           → Galaxy Portal"
echo "   • vox.noizy.ai       → NOIZYVOX Voice AI Guild"
echo "   • lab.noizy.ai       → NOIZYLAB CPU Repairs"
echo "   • books.noizy.ai     → FISHYBOOKS Audiobooks"
echo "   • admin.noizy.ai     → Admin Command Center"
echo "   • codemaster.noizy.ai → Voice-First Infra"
echo ""
echo "   GORUNFREE! 🔥"
echo "═══════════════════════════════════════════════════════════════════════════════"

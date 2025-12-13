#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════════════
#   RUN ALL D1 MIGRATIONS
#   Execute schema SQL against each database
# ═══════════════════════════════════════════════════════════════════════════════

set -e

echo "🗄️  Running D1 Migrations for NOIZY.AI..."
echo ""

# Run migrations for each database
run_migration() {
    local db_name=$1
    local sql_file="migrations/$db_name/0001_initial_schema.sql"

    if [ -f "$sql_file" ]; then
        echo "📝 Migrating $db_name..."
        npx wrangler d1 execute "$db_name" --file="$sql_file" --remote
        echo "   ✅ Done!"
    else
        echo "⚠️  No migration file for $db_name"
    fi
}

# Run all migrations
run_migration "noizylab-repairs"
run_migration "aquarium-archive"
run_migration "agent-memory"
run_migration "email-command-center"
run_migration "mc96-command-central"
run_migration "godaddy-escape-tracker"
run_migration "ai-router-brain"
run_migration "subscription-killer"
run_migration "tencc-pipeline"
run_migration "rsp-master-budget"

echo ""
echo "✅ All migrations complete!"

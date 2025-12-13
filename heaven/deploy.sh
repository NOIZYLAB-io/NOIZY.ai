#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════════════
#
#   ██╗  ██╗███████╗ █████╗ ██╗   ██╗███████╗███╗   ██╗
#   ██║  ██║██╔════╝██╔══██╗██║   ██║██╔════╝████╗  ██║
#   ███████║█████╗  ███████║██║   ██║█████╗  ██╔██╗ ██║
#   ██╔══██║██╔══╝  ██╔══██║╚██╗ ██╔╝██╔══╝  ██║╚██╗██║
#   ██║  ██║███████╗██║  ██║ ╚████╔╝ ███████╗██║ ╚████║
#   ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝  ╚═══╝  ╚══════╝╚═╝  ╚═══╝
#
#   NOIZY.AI DEPLOYMENT SCRIPT
#   "Nobody Died. Everybody LIVES Here."
#
# ═══════════════════════════════════════════════════════════════════════════════

set -e

echo "🚀 NOIZY.AI Heaven Deployment"
echo "═══════════════════════════════════════════════════════════════"

# Change to script directory
cd "$(dirname "$0")"

# Check for wrangler
if ! command -v wrangler &> /dev/null; then
    echo "📦 Installing wrangler..."
    npm install -g wrangler
fi

# Install dependencies
if [ -f "package.json" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Deploy to Cloudflare Workers
echo "🌩️  Deploying to Cloudflare Workers..."
wrangler deploy

echo ""
echo "═══════════════════════════════════════════════════════════════"
echo "✅ Deployment complete!"
echo ""
echo "🔐 Don't forget to set your secrets:"
echo "   wrangler secret put STRIPE_SK"
echo "═══════════════════════════════════════════════════════════════"

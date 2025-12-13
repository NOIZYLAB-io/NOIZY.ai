# NOIZY.ai Deployment Guide

## Prerequisites

1. Cloudflare account with Workers paid plan
2. Domain configured in Cloudflare (noizy.ai)
3. Node.js 18+

## Quick Start

```bash
# 1. Authenticate with Cloudflare
npx wrangler login

# 2. Create D1 Database
npx wrangler d1 create noizy-main

# 3. Create KV Namespaces
npx wrangler kv:namespace create CACHE
npx wrangler kv:namespace create SESSIONS
npx wrangler kv:namespace create RATE_LIMITS
npx wrangler kv:namespace create CONFIG

# 4. Create R2 Buckets
npx wrangler r2 bucket create noizy-files
npx wrangler r2 bucket create noizy-recordings
npx wrangler r2 bucket create noizy-exports

# 5. Create Queues
npx wrangler queues create noizy-emails
npx wrangler queues create noizy-sms
npx wrangler queues create noizy-push
npx wrangler queues create noizy-webhooks
npx wrangler queues create noizy-analytics
npx wrangler queues create noizy-ai
npx wrangler queues create noizy-dlq

# 6. Create Vectorize Index
npx wrangler vectorize create noizy-embeddings --dimensions 1536 --metric cosine

# 7. Run D1 Migrations
npx wrangler d1 migrations apply noizy-main

# 8. Set Secrets
npx wrangler secret put JWT_SECRET
npx wrangler secret put STRIPE_SECRET_KEY
npx wrangler secret put STRIPE_WEBHOOK_SECRET
npx wrangler secret put TWILIO_ACCOUNT_SID
npx wrangler secret put TWILIO_AUTH_TOKEN
npx wrangler secret put TWILIO_PHONE_NUMBER
npx wrangler secret put SENDGRID_API_KEY
npx wrangler secret put ELEVENLABS_API_KEY
npx wrangler secret put OPENAI_API_KEY
npx wrangler secret put ANTHROPIC_API_KEY
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
npx wrangler secret put VAPID_PUBLIC_KEY
npx wrangler secret put VAPID_PRIVATE_KEY
npx wrangler secret put ENCRYPTION_KEY

# 9. Deploy
npx wrangler deploy
```

## Update wrangler.toml

After creating resources, update these IDs in `wrangler.toml`:

```toml
account_id = "YOUR_ACCOUNT_ID"

[[d1_databases]]
database_id = "YOUR_D1_DATABASE_ID"

[[kv_namespaces]]
id = "YOUR_KV_CACHE_ID"
# ... repeat for all KV namespaces

[[hyperdrive]]
id = "YOUR_HYPERDRIVE_ID"  # Optional
```

## Verify Deployment

```bash
# Check worker status
npx wrangler tail

# Test health endpoint
curl https://api.noizy.ai/health
```

## Environment-Specific Deployment

```bash
# Deploy to staging
npx wrangler deploy --env staging

# Deploy to production (default)
npx wrangler deploy
```

## Bundle Stats

- Total Upload: 488KB
- Gzipped: 99KB
- Under 25MB limit: YES

## Features Deployed

### API Routes
- `/api/v1/auth/*` - Authentication
- `/api/v1/users/*` - User management
- `/api/v1/organizations/*` - Organization management
- `/api/v1/conversations/*` - AI conversations
- `/api/v1/agents/*` - AI agent interactions
- `/api/v1/voice/*` - Voice/TTS/STT
- `/api/v1/payments/*` - Stripe subscriptions
- `/api/v1/notifications/*` - Email/SMS/Push
- `/api/v1/calendar/*` - Booking system
- `/api/v1/crm/*` - CRM pipeline
- `/api/v1/analytics/*` - Dashboard data
- `/api/v1/monitor/*` - Health checks

### Durable Objects
- ConversationDO - Stateful AI chat
- VoiceCallDO - Voice call management
- RateLimiterDO - Precise rate limiting
- RealtimeDO - WebSocket connections

### Queue Consumers
- Email delivery (SendGrid)
- SMS delivery (Twilio)
- Push notifications (Web Push)
- Webhook delivery
- Analytics aggregation
- AI background tasks

### Cron Jobs
- Every 15min: Health checks, queue monitoring
- Hourly: Session cleanup, metrics
- Daily: Report generation, cleanup
- Weekly: Analytics summary, backup

### AI Agents
1. Nova - Business Assistant
2. Atlas - Strategic Intelligence
3. Ember - Creative Partner
4. Sage - Knowledge Partner
5. Luna - Wellness Coach
6. Phoenix - Tech Partner

### Frontend Pages
- Landing page: `/`
- Dashboard: `/dashboard`
- Booking: `/booking`
- Admin: `/admin`
- Chat: `/client`

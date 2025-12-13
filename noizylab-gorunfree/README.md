# NOIZYLAB GoRunFree (Cloudflare Free-first)

## What you get
- apps/web: Cloudflare Pages-ready Vite+React
- apps/api: Cloudflare Worker API with:
  - D1 (users)
  - Durable Object sessions (cookie auth)
  - R2 file upload + download

## Quick start
1) Install deps (from repo root):
   npm install

2) Terminal A (API):
   npm run dev:api

3) Terminal B (Web):
   npm run dev:web

## Cloudflare setup (once)
- Install Wrangler: npm i -g wrangler
- Login: wrangler login

Then in apps/api:
- Create D1: wrangler d1 create noizylab_db
- Create R2: wrangler r2 bucket create noizylab_files
- Update wrangler.toml with returned IDs if Wrangler prints them
- Apply migrations: npm run db:migrate

Deploy:
- API:  npm run deploy:api
- Web:  npm run deploy:web

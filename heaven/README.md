# 🌌 HEAVEN — The NOIZY.AI Galaxy v2.0

> "Build Better. Build Smarter. Build Faster."
> "Nobody died. Everybody LIVES here."

The master repository for the entire NOIZY.AI empire. One repo. All products. Total control.

**v2.0** — Complete rewrite with shared packages, database integration, and unified design system.

```
██╗  ██╗███████╗ █████╗ ██╗   ██╗███████╗███╗   ██╗
██║  ██║██╔════╝██╔══██╗██║   ██║██╔════╝████╗  ██║
███████║█████╗  ███████║██║   ██║█████╗  ██╔██╗ ██║
██╔══██║██╔══╝  ██╔══██║╚██╗ ██╔╝██╔══╝  ██║╚██╗██║
██║  ██║███████╗██║  ██║ ╚████╔╝ ███████╗██║ ╚████║
╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝  ╚═══╝  ╚══════╝╚═╝  ╚═══╝

        WHERE SOUND IS THE SOUL OF EVERYTHING
```

---

## 🌟 The Galaxy

| Product | Subdomain | Description |
|---------|-----------|-------------|
| **Portal** | noizy.ai | The galaxy hub — entry to everything |
| **NOIZYVOX** | vox.noizy.ai | Voice AI Guild — 75/25 artist split |
| **CODEMASTER** | codemaster.noizy.ai | Voice-first infrastructure control |
| **FISHYBOOKS** | books.noizy.ai | Audiobooks for munchkins |
| **NOIZYLAB** | lab.noizy.ai | $89 CPU repair service |
| **Admin** | admin.noizy.ai | Command center API |

---

## 📁 Repository Structure

```
heaven/
├── worker.js                 # 🚀 Master worker (all routes)
├── wrangler.toml             # Cloudflare deployment config
├── package.json              # Scripts & dependencies
│
├── packages/                 # Shared libraries
│   ├── core/                 # 🔧 Core utilities & helpers
│   │   └── index.js          #    Response, validation, DB, auth
│   ├── design/               # 🎨 Design system
│   │   └── index.js          #    Colors, typography, components
│   └── sonic/                # 🔊 Sound system
│       └── index.js          #    Audio library & player
│
├── db/                       # Database
│   ├── schema.sql            # 📊 D1 schema definitions
│   └── seed.sql              # 🌱 Sample data
│
├── tests/                    # Test suite
│   └── core.test.js          # ✅ Core package tests
│
└── apps/                     # Individual apps (legacy)
    └── ...
```

---

## 🚀 Quick Start

```bash
# Clone HEAVEN
git clone https://github.com/NOIZYLAB-io/NOIZY.ai.git
cd NOIZY.ai/heaven

# Install deps
npm install

# Run locally
npm run dev

# Deploy to production
npm run deploy
```

---

## 📜 Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start local development server |
| `npm run deploy` | Deploy to production |
| `npm run deploy:staging` | Deploy to staging |
| `npm run test` | Run test suite |
| `npm run db:migrate` | Apply database schema |
| `npm run db:seed` | Load sample data |
| `npm run db:reset` | Reset & reload database |
| `npm run logs` | View live logs |
| `npm run health` | Check production health |
| `npm run status` | Check all services |

---

## 🔧 v2.0 Features

### Shared Packages
- **`packages/core`** — Response helpers, validation, DB utilities, auth middleware
- **`packages/design`** — Unified design system, colors, typography, animations
- **`packages/sonic`** — Audio library with 40 years of Fish Music assets

### Real API Endpoints
All services now have functional API endpoints with validation and database integration:
- `POST /api/join` — Join NOIZYVOX waitlist
- `POST /api/book` — Book a NOIZYLAB repair
- `POST /api/command` — Execute CODEMASTER commands
- `GET /api/books` — List FISHYBOOKS catalog

### Database Schema
Complete D1 schemas for all services:
- Voice artists, models, usage logs, payments (NOIZYVOX)
- Books, chapters, narrators (FISHYBOOKS)
- Repairs, logs (NOIZYLAB)
- Users, commands, waitlist (CODEMASTER)
- Sessions, audit logs, email queue (Shared)

---

## 🔗 Connected Infrastructure

### Cloudflare
- **Account:** NOIZY.AI (Apple ID login)
- **Zones:** noizy.ai, noizylab.ca, noizyvox.com, noizylab.ai, noizyfish.com

### D1 Databases
- `noizylab-repairs` — Repair bookings
- `aquarium-archive` — 40 years of assets
- `agent-memory` — NOIZYVOX artists, CODEMASTER users

### KV Namespaces
- `noizyvox-signups`, `noizyvox-royalties`, `noizyvox-guild`
- `noizylab-submissions`, `session-cache`
- `gorunfree-execution-state`, `voice-command-buffer`
- + 13 more...

---

## 🎵 The Foundation

```
┌─────────────────────────────────────────┐
│           FISH MUSIC INC.               │
│           THE AQUARIUM                  │
│                                         │
│   40 Years of Professional Audio        │
│   Music • SFX • Voice • Loops           │
│                                         │
│   Ed Edd n Eddy • Dragon Tales          │
│   Johnny Test • Transformers            │
│   Barbie • Bratz • Krypto               │
│   + Hundreds More                       │
│                                         │
│   THE VAULT POWERS EVERYTHING           │
└─────────────────────────────────────────┘
```

---

## 👨‍💻 Built By

**Rob Plowman**
- 40 years composer/sound designer (Fish Music Inc.)
- C3 spinal injury — partial paralysis
- Voice-first, accessibility-native philosophy
- Q107 Homegrown Contest winner

**+ Claude**
- AI partner in crime
- Code monkey with good taste
- GORUNFREE believer

---

## 🔥 GORUNFREE

> One command. Everything done. No fragmented steps.
> Unified automation. Zero friction.
>
> If Rob can run an empire with his voice, so can you.

---

## 📜 License

© 2025 NOIZY.AI / Fish Music Inc. All rights reserved.

---

```
 ██████╗  ██████╗ ██████╗ ██╗   ██╗███╗   ██╗███████╗██████╗ ███████╗███████╗
██╔════╝ ██╔═══██╗██╔══██╗██║   ██║████╗  ██║██╔════╝██╔══██╗██╔════╝██╔════╝
██║  ███╗██║   ██║██████╔╝██║   ██║██╔██╗ ██║█████╗  ██████╔╝█████╗  █████╗  
██║   ██║██║   ██║██╔══██╗██║   ██║██║╚██╗██║██╔══╝  ██╔══██╗██╔══╝  ██╔══╝  
╚██████╔╝╚██████╔╝██║  ██║╚██████╔╝██║ ╚████║██║     ██║  ██║███████╗███████╗
 ╚═════╝  ╚═════╝ ╚═╝  ╚═╝ ╚═════╝ ╚═╝  ╚═══╝╚═╝     ╚═╝  ╚═╝╚══════╝╚══════╝
```

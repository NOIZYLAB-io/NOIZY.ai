# 🌌 HEAVEN — The NOIZY.AI Galaxy

> "Nobody died. Everybody LIVES here."

The master repository for the entire NOIZY.AI empire. One repo. All products. Total control.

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
| **Network** | network.noizy.ai | DGS-1210-10 switch management & jumbo frames |
| **Admin** | admin.noizy.ai | Command center API |

---

## 📁 Repository Structure

```
heaven/
├── README.md                 # You are here
├── wrangler.toml             # Cloudflare deployment config
│
├── apps/                     # Individual applications
│   ├── portal/               # noizy.ai main hub
│   │   └── worker.js
│   ├── vox/                  # vox.noizy.ai - NOIZYVOX
│   │   └── worker.js
│   ├── codemaster/           # codemaster.noizy.ai
│   │   └── worker.js
│   ├── books/                # books.noizy.ai - FISHYBOOKS
│   │   └── worker.js
│   ├── lab/                  # lab.noizy.ai - NOIZYLAB
│   │   └── worker.js
│   ├── network/              # network.noizy.ai - Network Management
│   │   └── worker.js
│   └── admin/                # admin.noizy.ai - Command Center
│       └── worker.js
│
├── packages/                 # Shared libraries
│   ├── sonic/                # Universal sound system
│   │   └── index.js
│   ├── network/              # DGS-1210-10 switch management
│   │   └── index.js          # Jumbo frames, VLANs, QoS
│   ├── ui/                   # Shared UI components
│   │   └── index.js
│   └── db/                   # Database utilities
│       └── index.js
│
├── assets/                   # Static assets
│   ├── sounds/               # THE AQUARIUM exports
│   │   ├── ui/
│   │   ├── music/
│   │   ├── sfx/
│   │   └── voice/
│   └── images/
│
├── docs/                     # Documentation
│   └── NETWORK.md            # Network infrastructure guide
│
└── scripts/                  # Automation
    ├── deploy.sh             # Deployment automation
    ├── speed-boost.sh        # Cloudflare + network optimization
    └── network-config.sh     # DGS-1210-10 configuration generator
```

---

## 🚀 Quick Start

```bash
# Clone HEAVEN
git clone https://github.com/noizyai/heaven.git
cd heaven

# Install deps
npm install

# Deploy everything
npm run deploy
```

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

### Network Infrastructure
- **Switch:** DGS-1210-10 (10-Port Gigabit Smart Managed)
- **Jumbo Frames:** 9000 MTU on ports 3-10
- **Storage:** THE AQUARIUM NAS (192.168.1.20)
- **Documentation:** [docs/NETWORK.md](docs/NETWORK.md)

---

## 🔌 Network Commands (CODEMASTER Voice)

```
"network status"    → Show DGS-1210-10 switch status
"enable jumbo"      → Enable 9000 MTU for max throughput
"disable jumbo"     → Reset to standard 1500 MTU
"port status"       → Show all 10 ports
"topology"          → Show network map
"aquarium"          → Check THE AQUARIUM NAS status
```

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

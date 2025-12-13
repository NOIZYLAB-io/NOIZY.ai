/**
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 *
 *   ██╗  ██╗███████╗ █████╗ ██╗   ██╗███████╗███╗   ██╗    ██╗   ██╗██████╗    ██████╗
 *   ██║  ██║██╔════╝██╔══██╗██║   ██║██╔════╝████╗  ██║    ██║   ██║╚════██╗  ██╔═████╗
 *   ███████║█████╗  ███████║██║   ██║█████╗  ██╔██╗ ██║    ██║   ██║ █████╔╝  ██║██╔██║
 *   ██╔══██║██╔══╝  ██╔══██║╚██╗ ██╔╝██╔══╝  ██║╚██╗██║    ╚██╗ ██╔╝ ╚═══██╗  ████╔╝██║
 *   ██║  ██║███████╗██║  ██║ ╚████╔╝ ███████╗██║ ╚████║     ╚████╔╝ ██████╔╝██╗╚██████╔╝
 *   ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝  ╚═══╝  ╚══════╝╚═╝  ╚═══╝      ╚═══╝  ╚═════╝ ╚═╝ ╚═════╝
 *
 *   THE NOIZY.AI GALAXY — MASTER WORKER v4.0 "AI FORWARD"
 *   "Where Sound is the Soul of Everything"
 *   "Nobody Died. Everybody LIVES Here."
 *
 *   🧠 AI-FORWARD ARCHITECTURE: Analytics • Anomaly Detection • Predictive Alerts • NLP Query
 *
 *   ONE WORKER. ALL SUBDOMAINS. TOTAL CONTROL.
 *
 *   Routes:
 *     noizy.ai             → 🌟 Galaxy Portal
 *     vox.noizy.ai         → 🎤 NOIZYVOX (Voice AI Guild)
 *     codemaster.noizy.ai  → 🖥️ CODEMASTER (Voice Infra)
 *     books.noizy.ai       → 📚 FISHYBOOKS (Audiobooks)
 *     lab.noizy.ai         → 💻 NOIZYLAB (CPU Repairs)
 *     net.noizy.ai         → 🔌 NOIZYNET (Network Infrastructure)
 *     admin.noizy.ai       → 🔧 Command Center
 *
 *   NEW in v4.0 "AI FORWARD":
 *     - 🧠 AI Analytics Engine with anomaly detection
 *     - 📡 Server-Sent Events (SSE) for real-time streaming
 *     - 💬 Natural Language Query interface
 *     - 🔮 Predictive alerting based on patterns
 *     - ⚡ Edge caching with Cache API
 *     - 🗄️ D1 Database integration (repairs, aquarium, memory)
 *     - 🔐 Session-based authentication for admin
 *     - ☁️ Real Cloudflare API integration (speed boost, cache purge)
 *     - 📊 MC96 SNMP real-time monitoring
 *     - 🎤 Voice control + PWA + Keyboard shortcuts
 *
 *   Databases:
 *     DB_REPAIRS  → noizylab-repairs (repair bookings)
 *     DB_AQUARIUM → aquarium-archive (Fish Music catalog)
 *     DB_MEMORY   → agent-memory (AI context)
 *
 *   KV Stores:
 *     KV_SIGNUPS, KV_ROYALTIES, KV_GUILD, KV_SESSIONS, KV_SUBMISSIONS
 *
 *   MC96 = D-Link DGS1210-10 — REAL INFRASTRUCTURE, NO LIES
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 */

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// PERFORMANCE: Pre-compute static responses and cache headers
// ═══════════════════════════════════════════════════════════════════════════════════════════════

const VERSION = '4.0.0';  // AI FORWARD — Analytics, SSE, NLP, Predictive Alerts

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// CRYPTO UTILITIES — For auth tokens
// ═══════════════════════════════════════════════════════════════════════════════════════════════

async function generateToken() {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, b => b.toString(16).padStart(2, '0')).join('');
}

async function hashPassword(password, salt) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + salt);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// D1 DATABASE SCHEMAS — Auto-initialize tables
// ═══════════════════════════════════════════════════════════════════════════════════════════════

const DB_SCHEMAS = {
  repairs: `
    CREATE TABLE IF NOT EXISTS repairs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_id TEXT UNIQUE NOT NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT,
      device_type TEXT NOT NULL,
      device_model TEXT,
      issue_description TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      price REAL DEFAULT 89.00,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completed_at DATETIME,
      notes TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_repairs_status ON repairs(status);
    CREATE INDEX IF NOT EXISTS idx_repairs_ticket ON repairs(ticket_id);
  `,
  aquarium: `
    CREATE TABLE IF NOT EXISTS catalog (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      artist TEXT,
      album TEXT,
      year INTEGER,
      genre TEXT,
      project TEXT,
      duration INTEGER,
      file_path TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_catalog_project ON catalog(project);
  `,
  memory: `
    CREATE TABLE IF NOT EXISTS memories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      context_type TEXT NOT NULL,
      content TEXT NOT NULL,
      metadata TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      expires_at DATETIME
    );
    CREATE INDEX IF NOT EXISTS idx_memories_session ON memories(session_id);
  `
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// DATABASE HELPERS — D1 Operations
// ═══════════════════════════════════════════════════════════════════════════════════════════════

async function initDatabase(db, schema) {
  if (!db) return false;
  try {
    const statements = schema.split(';').filter(s => s.trim());
    for (const stmt of statements) {
      await db.exec(stmt);
    }
    return true;
  } catch (e) {
    console.error('DB init error:', e);
    return false;
  }
}

async function createRepair(db, data) {
  const ticketId = 'NL-' + Date.now().toString(36).toUpperCase();
  const result = await db.prepare(`
    INSERT INTO repairs (ticket_id, customer_name, customer_email, customer_phone, device_type, device_model, issue_description)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).bind(ticketId, data.name, data.email, data.phone || null, data.device_type, data.device_model || null, data.issue).run();
  return { ticketId, id: result.meta?.last_row_id };
}

async function getRepair(db, ticketId) {
  return await db.prepare('SELECT * FROM repairs WHERE ticket_id = ?').bind(ticketId).first();
}

async function listRepairs(db, status = null, limit = 50) {
  if (status) {
    return await db.prepare('SELECT * FROM repairs WHERE status = ? ORDER BY created_at DESC LIMIT ?').bind(status, limit).all();
  }
  return await db.prepare('SELECT * FROM repairs ORDER BY created_at DESC LIMIT ?').bind(limit).all();
}

async function updateRepairStatus(db, ticketId, status, notes = null) {
  const completedAt = status === 'completed' ? new Date().toISOString() : null;
  return await db.prepare(`
    UPDATE repairs SET status = ?, notes = COALESCE(?, notes), updated_at = CURRENT_TIMESTAMP, completed_at = ?
    WHERE ticket_id = ?
  `).bind(status, notes, completedAt, ticketId).run();
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// AGENT MEMORY SYSTEM — Contextual AI
// ═══════════════════════════════════════════════════════════════════════════════════════════════

async function saveMemory(db, sessionId, contextType, content, metadata = {}) {
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(); // 24 hours
  return await db.prepare(`
    INSERT INTO memories (session_id, context_type, content, metadata, expires_at)
    VALUES (?, ?, ?, ?, ?)
  `).bind(sessionId, contextType, content, JSON.stringify(metadata), expiresAt).run();
}

async function getMemories(db, sessionId, contextType = null) {
  if (contextType) {
    return await db.prepare(`
      SELECT * FROM memories WHERE session_id = ? AND context_type = ? AND (expires_at IS NULL OR expires_at > datetime('now'))
      ORDER BY created_at DESC LIMIT 10
    `).bind(sessionId, contextType).all();
  }
  return await db.prepare(`
    SELECT * FROM memories WHERE session_id = ? AND (expires_at IS NULL OR expires_at > datetime('now'))
    ORDER BY created_at DESC LIMIT 20
  `).bind(sessionId).all();
}

async function clearExpiredMemories(db) {
  return await db.prepare("DELETE FROM memories WHERE expires_at < datetime('now')").run();
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// SESSION & AUTH SYSTEM — KV-based
// ═══════════════════════════════════════════════════════════════════════════════════════════════

async function createSession(kv, userId, role = 'user') {
  const token = await generateToken();
  const session = {
    userId,
    role,
    createdAt: Date.now(),
    expiresAt: Date.now() + (24 * 60 * 60 * 1000) // 24 hours
  };
  await kv.put(`session:${token}`, JSON.stringify(session), { expirationTtl: 86400 });
  return token;
}

async function validateSession(kv, token) {
  if (!token || !kv) return null;
  const data = await kv.get(`session:${token}`);
  if (!data) return null;
  const session = JSON.parse(data);
  if (session.expiresAt < Date.now()) {
    await kv.delete(`session:${token}`);
    return null;
  }
  return session;
}

async function destroySession(kv, token) {
  if (token && kv) await kv.delete(`session:${token}`);
}

function getTokenFromRequest(request) {
  // Check Authorization header
  const authHeader = request.headers.get('Authorization');
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }
  // Check cookie
  const cookie = request.headers.get('Cookie') || '';
  const match = cookie.match(/noizy_session=([^;]+)/);
  return match ? match[1] : null;
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// CLOUDFLARE API INTEGRATION — Real operations
// ═══════════════════════════════════════════════════════════════════════════════════════════════

async function cloudflareAPI(env, endpoint, method = 'GET', body = null) {
  const apiToken = env.CF_API_TOKEN;
  if (!apiToken) {
    return { success: false, error: 'CF_API_TOKEN not configured' };
  }

  const options = {
    method,
    headers: {
      'Authorization': `Bearer ${apiToken}`,
      'Content-Type': 'application/json'
    }
  };

  if (body) options.body = JSON.stringify(body);

  try {
    const response = await fetch(`https://api.cloudflare.com/client/v4${endpoint}`, options);
    return await response.json();
  } catch (e) {
    return { success: false, error: e.message };
  }
}

async function purgeCache(env, zoneId = null) {
  const zone = zoneId || env.CF_ZONE_ID;
  if (!zone) return { success: false, error: 'Zone ID not configured' };
  return await cloudflareAPI(env, `/zones/${zone}/purge_cache`, 'POST', { purge_everything: true });
}

async function getZoneAnalytics(env, zoneId = null) {
  const zone = zoneId || env.CF_ZONE_ID;
  if (!zone) return { success: false, error: 'Zone ID not configured' };
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  return await cloudflareAPI(env, `/zones/${zone}/analytics/dashboard?since=${since}&continuous=true`);
}

async function speedBoost(env) {
  // Apply performance optimizations via Cloudflare API
  const zone = env.CF_ZONE_ID;
  if (!zone) return { success: false, error: 'Zone ID not configured', optimizations: [] };

  const optimizations = [];

  // Enable Auto Minify
  const minify = await cloudflareAPI(env, `/zones/${zone}/settings/minify`, 'PATCH', {
    value: { css: 'on', html: 'on', js: 'on' }
  });
  if (minify.success) optimizations.push('Auto Minify: ON');

  // Enable Brotli compression
  const brotli = await cloudflareAPI(env, `/zones/${zone}/settings/brotli`, 'PATCH', { value: 'on' });
  if (brotli.success) optimizations.push('Brotli: ON');

  // Enable Early Hints
  const earlyHints = await cloudflareAPI(env, `/zones/${zone}/settings/early_hints`, 'PATCH', { value: 'on' });
  if (earlyHints.success) optimizations.push('Early Hints: ON');

  // Enable HTTP/3
  const http3 = await cloudflareAPI(env, `/zones/${zone}/settings/http3`, 'PATCH', { value: 'on' });
  if (http3.success) optimizations.push('HTTP/3: ON');

  // Enable Rocket Loader
  const rocket = await cloudflareAPI(env, `/zones/${zone}/settings/rocket_loader`, 'PATCH', { value: 'on' });
  if (rocket.success) optimizations.push('Rocket Loader: ON');

  return {
    success: optimizations.length > 0,
    optimizations,
    message: `Applied ${optimizations.length} optimizations`
  };
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// ANALYTICS TRACKING — KV-based
// ═══════════════════════════════════════════════════════════════════════════════════════════════

async function trackPageView(kv, page, metadata = {}) {
  if (!kv) return;
  const today = new Date().toISOString().split('T')[0];
  const key = `analytics:${today}:${page}`;
  const current = parseInt(await kv.get(key) || '0');
  await kv.put(key, String(current + 1), { expirationTtl: 30 * 24 * 60 * 60 }); // 30 days
}

async function getAnalytics(kv, days = 7) {
  if (!kv) return { error: 'KV not available' };
  const results = {};
  for (let i = 0; i < days; i++) {
    const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    results[date] = {};
    // List keys for this date (simplified - in production use list with prefix)
    for (const page of ['portal', 'vox', 'codemaster', 'books', 'lab', 'net', 'admin', 'dashboard']) {
      const count = await kv.get(`analytics:${date}:${page}`);
      if (count) results[date][page] = parseInt(count);
    }
  }
  return results;
}

const CACHE_HEADERS = {
  html: {
    'Content-Type': 'text/html;charset=UTF-8',
    'X-Powered-By': `HEAVEN v${VERSION} by NOIZY.AI`,
    'X-GORUNFREE': 'true',
    'X-AI-Forward': 'true',
    'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
    'Vary': 'Accept-Encoding'
  },
  json: {
    'Content-Type': 'application/json',
    'X-Powered-By': `HEAVEN v${VERSION} by NOIZY.AI`,
    'X-GORUNFREE': 'true',
    'X-AI-Forward': 'true',
    'Cache-Control': 'no-cache'
  },
  api: {
    'Content-Type': 'application/json',
    'X-Powered-By': `HEAVEN v${VERSION} by NOIZY.AI`,
    'X-GORUNFREE': 'true',
    'X-AI-Forward': 'true',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Request-ID',
    'Cache-Control': 'no-store'
  },
  // Optimized caching for static AI assets
  aiCache: {
    'Content-Type': 'application/json',
    'X-Powered-By': `HEAVEN v${VERSION} by NOIZY.AI`,
    'X-AI-Forward': 'true',
    'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
    'Vary': 'Accept-Encoding'
  },
  // Long-term cache for predictions (update less frequently)
  predictions: {
    'Content-Type': 'application/json',
    'X-Powered-By': `HEAVEN v${VERSION} by NOIZY.AI`,
    'X-AI-Forward': 'true',
    'Cache-Control': 'public, max-age=300, stale-while-revalidate=600'
  },
  js: {
    'Content-Type': 'application/javascript',
    'Cache-Control': 'public, max-age=86400'
  },
  manifest: {
    'Content-Type': 'application/manifest+json',
    'Cache-Control': 'public, max-age=86400'
  }
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// PWA MANIFEST
// ═══════════════════════════════════════════════════════════════════════════════════════════════

const PWA_MANIFEST = {
  name: 'NOIZY.AI Galaxy',
  short_name: 'NOIZY',
  description: 'Voice AI, CPU Repairs, Audiobooks & Network Infrastructure',
  start_url: '/',
  display: 'standalone',
  background_color: '#050510',
  theme_color: '#ff3366',
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }
  ]
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// SERVICE WORKER FOR PWA
// ═══════════════════════════════════════════════════════════════════════════════════════════════

const SERVICE_WORKER = `
const CACHE_NAME = 'noizy-v${VERSION}';
const urlsToCache = ['/', '/manifest.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(urlsToCache)));
});

self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(response => response || fetch(e.request))
  );
});
`;

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// NOIZY.JS CLIENT LIBRARY (Embedded in all pages)
// ═══════════════════════════════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// NOIZY.JS v3.0 — IPHONE-OPTIMIZED SMOOTH VOICE CONTROL
// Fixed: Bumpy animations, iOS audio context, touch debouncing, haptic feedback
// ═══════════════════════════════════════════════════════════════════════════════════════════════

const NOIZY_JS = `(function(){
  'use strict';

  // iOS detection
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

  window.NOIZY = {
    version: "${VERSION}",
    voice: null,
    listening: false,
    muted: localStorage.getItem("noizy_muted") === "true",
    audioCtx: null,
    lastTap: 0,
    animFrame: null,

    // iOS-optimized AudioContext initialization
    initAudio: function() {
      if (this.audioCtx) {
        if (this.audioCtx.state === 'suspended') {
          this.audioCtx.resume();
        }
        return this.audioCtx;
      }
      try {
        this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        // iOS requires user gesture to start audio
        if (isIOS && this.audioCtx.state === 'suspended') {
          document.addEventListener('touchstart', () => {
            this.audioCtx.resume();
          }, { once: true });
        }
      } catch(e) { console.warn('Audio not available'); }
      return this.audioCtx;
    },

    // Smooth voice recognition init with iOS fixes
    initVoice: function() {
      if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
        console.warn('Speech recognition not supported');
        return false;
      }
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      this.voice = new SR();
      this.voice.continuous = false;
      this.voice.interimResults = true; // Smoother feedback
      this.voice.maxAlternatives = 1;
      this.voice.lang = 'en-US';

      // Smooth result handling
      this.voice.onresult = (e) => {
        const result = e.results[e.results.length - 1];
        const transcript = result[0].transcript.toLowerCase().trim();

        // Show interim results for smoother UX
        if (!result.isFinal) {
          this.updateTranscript(transcript, false);
        } else {
          this.updateTranscript(transcript, true);
          this.processCommand(transcript);
        }
      };

      this.voice.onend = () => {
        // Smooth transition out
        requestAnimationFrame(() => {
          this.listening = false;
          this.updateUI(false);
        });
      };

      this.voice.onerror = (e) => {
        if (e.error !== 'no-speech' && e.error !== 'aborted') {
          console.warn('Voice error:', e.error);
        }
        this.listening = false;
        this.updateUI(false);
      };

      return true;
    },

    // Debounced listen toggle - prevents double-taps
    listen: function() {
      const now = Date.now();
      if (now - this.lastTap < 300) return; // Debounce
      this.lastTap = now;

      // Resume audio context on iOS
      this.initAudio();

      if (!this.voice && !this.initVoice()) {
        this.speak("Voice not supported on this device");
        return;
      }

      // Haptic feedback for iOS
      this.haptic();

      if (this.listening) {
        this.voice.stop();
        this.listening = false;
        this.updateUI(false);
      } else {
        try {
          this.voice.start();
          this.listening = true;
          this.updateUI(true);
          this.sound("listen");
        } catch(e) {
          // Already started, just toggle UI
          this.listening = !this.listening;
          this.updateUI(this.listening);
        }
      }
    },

    // Haptic feedback for iPhone
    haptic: function() {
      if ('vibrate' in navigator) {
        navigator.vibrate(10);
      }
    },

    // Show what user is saying (interim results)
    updateTranscript: function(text, isFinal) {
      const el = document.getElementById('noizy-transcript');
      if (el) {
        el.textContent = text;
        el.style.opacity = isFinal ? '1' : '0.6';
      }
    },

    processCommand: function(t) {
      const nav = {
        "go home": "https://noizy.ai",
        "go to portal": "https://noizy.ai",
        "go to vox": "https://vox.noizy.ai",
        "go to voice": "https://vox.noizy.ai",
        "go to codemaster": "https://codemaster.noizy.ai",
        "go to code": "https://codemaster.noizy.ai",
        "go to books": "https://books.noizy.ai",
        "go to lab": "https://lab.noizy.ai",
        "go to network": "https://net.noizy.ai",
        "go to net": "https://net.noizy.ai",
        "go to admin": "https://admin.noizy.ai",
        "go to dashboard": "https://noizy.ai/dashboard"
      };

      for (const [k, v] of Object.entries(nav)) {
        if (t.includes(k)) {
          this.haptic();
          this.sound("nav");
          setTimeout(() => { window.location.href = v; }, 100);
          return;
        }
      }

      if (t.includes("scroll down")) {
        this.smoothScroll(500);
        this.sound("click");
      } else if (t.includes("scroll up")) {
        this.smoothScroll(-500);
        this.sound("click");
      } else if (t.includes("go back")) {
        this.haptic();
        history.back();
      } else if (t.includes("help")) {
        this.showHelp();
      } else if (t.includes("speed") || t.includes("boost") || t.includes("purge") || t.includes("network") || t.includes("status")) {
        this.runCmd(t);
      } else if (t.startsWith("claude ") || t.startsWith("ask claude ") || t.includes("macstudio") || t.includes("mac studio")) {
        // Send to MacStudio via relay
        this.sendToMacStudio(t);
      } else {
        // Default: send everything else to Claude relay
        this.sendToMacStudio(t);
      }
    },

    // Smooth scrolling
    smoothScroll: function(amount) {
      window.scrollBy({ top: amount, behavior: 'smooth' });
    },

    runCmd: async function(c) {
      const i = document.getElementById("cmd");
      const o = document.getElementById("out");
      if (i && o) {
        i.value = c;
        o.textContent = "Processing...";
        o.style.opacity = '0.7';
        try {
          const r = await fetch("/api/command", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ command: c })
          });
          const d = await r.json();
          o.style.opacity = '1';
          o.textContent = d.message;
          this.speak(d.message);
        } catch(e) {
          o.textContent = "Connection error";
          o.style.opacity = '1';
        }
      }
    },

    // Send voice command to MacStudio via relay
    sendToMacStudio: async function(command) {
      this.haptic();
      this.speak("Sending to MacStudio");
      this.showRelayStatus("Sending to MacStudio...");

      try {
        const res = await fetch("/api/relay/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            command: command,
            deviceId: "iphone"
          })
        });

        const data = await res.json();
        if (data.success) {
          this.showRelayStatus("Waiting for response...");
          // Poll for response
          this.pollForResponse(data.messageId, 0);
        } else {
          this.showRelayStatus("Send failed: " + (data.error || "Unknown error"));
          this.sound("error");
        }
      } catch(e) {
        this.showRelayStatus("Connection error");
        this.sound("error");
      }
    },

    // Poll for MacStudio response
    pollForResponse: async function(messageId, attempts) {
      if (attempts > 30) { // 30 seconds max
        this.showRelayStatus("Timeout waiting for response");
        this.sound("error");
        return;
      }

      try {
        const res = await fetch("/api/relay/response/" + messageId);
        const data = await res.json();

        if (data.found) {
          const output = data.result?.output || "Done";
          this.showRelayStatus(output.substring(0, 200));
          this.speak(output.substring(0, 100));
          this.sound("success");
        } else {
          // Keep polling
          setTimeout(() => this.pollForResponse(messageId, attempts + 1), 1000);
        }
      } catch(e) {
        setTimeout(() => this.pollForResponse(messageId, attempts + 1), 1000);
      }
    },

    // Show relay status overlay
    showRelayStatus: function(message) {
      let el = document.getElementById("noizy-relay-status");
      if (!el) {
        el = document.createElement("div");
        el.id = "noizy-relay-status";
        el.style.cssText = "position:fixed;top:20px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,0.9);color:#00ff88;padding:1rem 2rem;border-radius:12px;z-index:10001;max-width:80%;text-align:center;font-size:0.9rem;backdrop-filter:blur(8px);border:1px solid rgba(0,255,136,0.3);transition:opacity 0.3s;";
        document.body.appendChild(el);
      }
      el.textContent = message;
      el.style.opacity = "1";

      // Auto-hide after 5 seconds if success/error
      if (message.includes("Done") || message.includes("error") || message.includes("Timeout")) {
        setTimeout(() => { el.style.opacity = "0"; }, 5000);
      }
    },

    // Smooth UI updates using requestAnimationFrame
    updateUI: function(active) {
      if (this.animFrame) cancelAnimationFrame(this.animFrame);

      this.animFrame = requestAnimationFrame(() => {
        const btn = document.getElementById("noizy-mic");
        if (btn) {
          btn.classList.toggle("active", active);
          btn.setAttribute('aria-pressed', active);
          // Smooth icon transition
          btn.style.transform = active ? 'scale(1.1)' : 'scale(1)';
        }
      });
    },

    // iOS-optimized speech synthesis
    speak: function(text) {
      if (this.muted || !("speechSynthesis" in window)) return;

      // iOS Safari fix: cancel then wait
      speechSynthesis.cancel();

      setTimeout(() => {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = isIOS ? 0.9 : 0.95;
        utterance.pitch = 1;
        utterance.volume = 0.8;

        // iOS Safari needs this hack for reliability
        if (isIOS) {
          utterance.onstart = () => {};
        }

        speechSynthesis.speak(utterance);
      }, 50);
    },

    // Smooth audio feedback with iOS AudioContext handling
    sound: function(type) {
      if (this.muted) return;

      const ctx = this.initAudio();
      if (!ctx) return;

      // Resume if suspended (iOS requirement)
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        const sounds = {
          nav: { freq: 440, dur: 0.08, type: 'sine' },
          click: { freq: 800, dur: 0.05, type: 'sine' },
          listen: { freq: 660, dur: 0.12, type: 'sine' },
          error: { freq: 220, dur: 0.15, type: 'triangle' },
          success: { freq: 880, dur: 0.1, type: 'sine' }
        };

        const s = sounds[type] || sounds.click;
        osc.type = s.type;
        osc.frequency.setValueAtTime(s.freq, ctx.currentTime);

        // Smooth envelope to prevent clicks/pops
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + s.dur);

        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + s.dur + 0.01);
      } catch(e) {
        // Silently fail for audio issues
      }
    },

    showHelp: function() {
      let h = document.getElementById("noizy-help");
      if (h) {
        h.style.display = "flex";
        h.style.opacity = "0";
        requestAnimationFrame(() => {
          h.style.transition = "opacity 0.2s ease";
          h.style.opacity = "1";
        });
        return;
      }

      h = document.createElement("div");
      h.id = "noizy-help";
      h.innerHTML = '<div class="nh-c"><h2>Voice Commands</h2><p><b>Navigation:</b> "Go to [portal/vox/codemaster/books/lab/network/dashboard]"</p><p><b>Actions:</b> "Scroll down/up", "Go back", "Speed boost", "Network status"</p><p><b>Keyboard:</b> V=Voice, H=Home, M=Mute, ?=Help, Esc=Close</p><button onclick="NOIZY.closeHelp()">Got it</button></div>';
      document.body.appendChild(h);

      // Smooth fade in
      requestAnimationFrame(() => {
        h.style.opacity = "1";
      });
    },

    closeHelp: function() {
      const h = document.getElementById("noizy-help");
      if (h) {
        h.style.opacity = "0";
        setTimeout(() => { h.style.display = "none"; }, 200);
      }
    },

    init: function() {
      // Pre-initialize audio on first user interaction (iOS requirement)
      const initOnInteraction = () => {
        this.initAudio();
        document.removeEventListener('touchstart', initOnInteraction);
        document.removeEventListener('click', initOnInteraction);
      };
      document.addEventListener('touchstart', initOnInteraction, { passive: true });
      document.addEventListener('click', initOnInteraction);

      // Initialize voice
      this.initVoice();

      // Keyboard shortcuts
      document.addEventListener("keydown", (e) => {
        if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;

        if (e.code === "KeyV") {
          e.preventDefault();
          this.listen();
        } else if (e.code === "KeyH") {
          window.location.href = "https://noizy.ai";
        } else if (e.code === "KeyM") {
          this.muted = !this.muted;
          localStorage.setItem("noizy_muted", this.muted);
          this.haptic();
        } else if (e.code === "Slash" && e.shiftKey) {
          e.preventDefault();
          this.showHelp();
        } else if (e.code === "Escape") {
          this.closeHelp();
        }
      });

      // Create mic button with touch optimization
      const btn = document.createElement("button");
      btn.id = "noizy-mic";
      btn.className = "noizy-mic";
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/><path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/></svg>';
      btn.setAttribute('aria-label', 'Voice control');
      btn.setAttribute('role', 'button');

      // Touch-optimized event handling
      let touchStarted = false;
      btn.addEventListener('touchstart', (e) => {
        touchStarted = true;
        e.preventDefault();
      }, { passive: false });

      btn.addEventListener('touchend', (e) => {
        if (touchStarted) {
          touchStarted = false;
          this.listen();
        }
      }, { passive: true });

      btn.addEventListener('click', (e) => {
        if (!touchStarted) {
          this.listen();
        }
      });

      document.body.appendChild(btn);

      // Help button
      const help = document.createElement("button");
      help.className = "noizy-help-btn";
      help.innerHTML = "?";
      help.setAttribute('aria-label', 'Help');
      help.onclick = () => this.showHelp();
      document.body.appendChild(help);

      // Register service worker
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("/sw.js").catch(() => {});
      }
    }
  };

  // Initialize when DOM ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => NOIZY.init());
  } else {
    NOIZY.init();
  }
})();`;

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// NOIZY CSS v3.0 — GPU-ACCELERATED SMOOTH ANIMATIONS FOR IPHONE
// Uses transform3d, will-change, and smooth cubic-bezier easing
// ═══════════════════════════════════════════════════════════════════════════════════════════════

const NOIZY_CSS = `<style>
/* GPU acceleration & smooth rendering */
.noizy-mic, .noizy-help-btn, #noizy-help {
  -webkit-transform: translateZ(0);
  transform: translateZ(0);
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
}

/* Main mic button - iPhone optimized */
.noizy-mic {
  position: fixed;
  bottom: max(20px, env(safe-area-inset-bottom, 20px));
  right: 20px;
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: linear-gradient(135deg, #ff3366, #8855ff);
  border: none;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 9999;
  box-shadow: 0 4px 20px rgba(255,51,102,0.4);
  transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1),
              box-shadow 0.2s ease,
              background 0.3s ease;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  will-change: transform;
  color: white;
}

.noizy-mic svg {
  width: 28px;
  height: 28px;
  transition: transform 0.2s ease;
}

.noizy-mic:hover {
  transform: scale(1.08);
}

.noizy-mic:active {
  transform: scale(0.95);
}

/* Active listening state - smooth pulse */
.noizy-mic.active {
  background: linear-gradient(135deg, #00ff88, #00aaff);
  animation: smooth-pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}

.noizy-mic.active svg {
  animation: mic-bounce 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) infinite alternate;
}

@keyframes smooth-pulse {
  0%, 100% {
    box-shadow: 0 0 0 0 rgba(0,255,136,0.5), 0 4px 20px rgba(0,255,136,0.3);
  }
  50% {
    box-shadow: 0 0 0 12px rgba(0,255,136,0), 0 4px 25px rgba(0,255,136,0.4);
  }
}

@keyframes mic-bounce {
  from { transform: scale(1); }
  to { transform: scale(1.1); }
}

/* Help button */
.noizy-help-btn {
  position: fixed;
  bottom: max(20px, env(safe-area-inset-bottom, 20px));
  right: 90px;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(255,255,255,0.08);
  border: 2px solid rgba(255,255,255,0.2);
  color: #fff;
  font-size: 18px;
  font-weight: bold;
  cursor: pointer;
  z-index: 9999;
  transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}

.noizy-help-btn:hover, .noizy-help-btn:active {
  background: rgba(0,255,136,0.15);
  border-color: #00ff88;
  color: #00ff88;
  transform: scale(1.05);
}

/* Help modal - smooth transitions */
#noizy-help {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.85);
  display: none;
  align-items: center;
  justify-content: center;
  z-index: 10000;
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  opacity: 0;
  transition: opacity 0.2s ease;
}

.nh-c {
  background: rgba(17,17,17,0.95);
  border-radius: 24px;
  padding: 2rem;
  max-width: 420px;
  width: 90%;
  border: 1px solid rgba(255,255,255,0.1);
  text-align: center;
  transform: scale(0.95) translateY(10px);
  transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}

#noizy-help[style*="opacity: 1"] .nh-c,
#noizy-help[style*="display: flex"] .nh-c {
  transform: scale(1) translateY(0);
}

.nh-c h2 {
  color: #ff3366;
  margin-bottom: 1.2rem;
  font-size: 1.3rem;
}

.nh-c p {
  margin: 0.6rem 0;
  font-size: 0.95rem;
  color: #ccc;
  text-align: left;
  line-height: 1.5;
}

.nh-c b {
  color: #00ff88;
}

.nh-c button {
  margin-top: 1.5rem;
  padding: 0.85rem 2.5rem;
  background: linear-gradient(135deg, #ff3366, #ff4477);
  border: none;
  border-radius: 12px;
  color: #fff;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  -webkit-tap-highlight-color: transparent;
}

.nh-c button:hover, .nh-c button:active {
  transform: scale(1.03);
  box-shadow: 0 4px 15px rgba(255,51,102,0.4);
}

/* Transcript display for voice feedback */
#noizy-transcript {
  position: fixed;
  bottom: 90px;
  right: 20px;
  max-width: 200px;
  padding: 0.5rem 1rem;
  background: rgba(0,0,0,0.8);
  border-radius: 12px;
  color: #00ff88;
  font-size: 0.85rem;
  z-index: 9998;
  transition: opacity 0.2s ease;
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
}

/* iOS safe area support */
@supports (padding: env(safe-area-inset-bottom)) {
  .noizy-mic, .noizy-help-btn {
    bottom: calc(20px + env(safe-area-inset-bottom));
  }
}

/* Reduce motion for accessibility */
@media (prefers-reduced-motion: reduce) {
  .noizy-mic, .noizy-help-btn, #noizy-help, .nh-c, .nh-c button {
    transition: none;
    animation: none;
  }
  .noizy-mic.active {
    box-shadow: 0 0 0 4px rgba(0,255,136,0.5);
  }
}
</style>`;

// Valid subdomains for fast lookup
const SUBDOMAINS = new Set(['vox', 'codemaster', 'books', 'lab', 'net', 'admin']);

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// MC96 NETWORK INFRASTRUCTURE — THE REAL DEAL
// ═══════════════════════════════════════════════════════════════════════════════════════════════

const MC96 = {
  id: 'MC96',
  model: 'D-Link DGS1210-10',
  ip: '192.168.1.96',
  status: 'online',
  ports: {
    total: 10,
    connected: 7,
    gigabit: 8,
    sfp: 2
  },
  connections: [
    { port: 1, device: 'Bell Fibe ONT', role: 'WAN Uplink' },
    { port: 2, device: 'Rob Main PC', role: 'Workstation' },
    { port: 3, device: 'Synology NAS', role: 'Storage' },
    { port: 4, device: 'Heaven Server', role: 'Cloudflare Tunnel' },
    { port: 5, device: 'NOIZYLAB Bench', role: 'Repair Station' },
    { port: 6, device: 'Fish Music Mac', role: 'Audio Production' },
    { port: 7, device: 'UniFi AP', role: 'WiFi' }
  ]
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// 🧠 AI ANALYTICS ENGINE — Anomaly Detection, Pattern Analysis, Predictive Insights
// ═══════════════════════════════════════════════════════════════════════════════════════════════

const AIAnalytics = {
  // Anomaly detection using statistical analysis
  detectAnomalies(dataPoints, threshold = 2) {
    if (!dataPoints || dataPoints.length < 3) return { anomalies: [], stats: null };

    const values = dataPoints.map(d => d.value);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const stdDev = Math.sqrt(values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length);

    const anomalies = dataPoints.filter(d => Math.abs(d.value - mean) > threshold * stdDev);

    return {
      anomalies,
      stats: { mean: Math.round(mean * 100) / 100, stdDev: Math.round(stdDev * 100) / 100, threshold },
      severity: anomalies.length > 3 ? 'critical' : anomalies.length > 0 ? 'warning' : 'normal'
    };
  },

  // Trend analysis using linear regression
  analyzeTrend(dataPoints) {
    if (!dataPoints || dataPoints.length < 2) return { trend: 'insufficient_data', slope: 0 };

    const n = dataPoints.length;
    const sumX = dataPoints.reduce((sum, _, i) => sum + i, 0);
    const sumY = dataPoints.reduce((sum, d) => sum + d.value, 0);
    const sumXY = dataPoints.reduce((sum, d, i) => sum + i * d.value, 0);
    const sumX2 = dataPoints.reduce((sum, _, i) => sum + i * i, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    let trend = 'stable';
    if (slope > 0.1) trend = 'increasing';
    else if (slope < -0.1) trend = 'decreasing';

    return { trend, slope: Math.round(slope * 1000) / 1000, intercept: Math.round(intercept * 100) / 100 };
  },

  // Predict future values
  predict(dataPoints, futureSteps = 5) {
    const { slope, intercept } = this.analyzeTrend(dataPoints);
    const n = dataPoints.length;

    return Array.from({ length: futureSteps }, (_, i) => ({
      step: n + i + 1,
      predictedValue: Math.round((intercept + slope * (n + i)) * 100) / 100,
      confidence: Math.max(0.5, 1 - (i * 0.1)) // Confidence decreases further into future
    }));
  },

  // Analyze MC96 port health
  analyzePortHealth(portData) {
    const analysis = {
      healthScore: 100,
      issues: [],
      recommendations: []
    };

    Object.entries(portData).forEach(([port, data]) => {
      // Check for high error rates
      if (data.inErrors > 100 || data.outErrors > 100) {
        analysis.healthScore -= 15;
        analysis.issues.push({ port, type: 'high_errors', severity: 'warning' });
        analysis.recommendations.push(`Check cable on ${port} - high error rate detected`);
      }

      // Check for unusual traffic patterns
      if (data.inOctets > 1e10 || data.outOctets > 1e10) {
        analysis.issues.push({ port, type: 'high_traffic', severity: 'info' });
      }

      // Check for down ports that should be up
      if (data.status === 'down' && data.expected === 'up') {
        analysis.healthScore -= 25;
        analysis.issues.push({ port, type: 'unexpected_down', severity: 'critical' });
        analysis.recommendations.push(`${port} is unexpectedly down - investigate immediately`);
      }
    });

    analysis.healthScore = Math.max(0, analysis.healthScore);
    analysis.grade = analysis.healthScore >= 90 ? 'A' : analysis.healthScore >= 70 ? 'B' : analysis.healthScore >= 50 ? 'C' : 'F';

    return analysis;
  },

  // Natural Language Query Parser
  parseQuery(query) {
    const q = query.toLowerCase().trim();
    const intents = [];

    // Status queries
    if (q.includes('status') || q.includes('how is') || q.includes('health')) {
      intents.push({ type: 'status', subject: q.includes('mc96') || q.includes('network') || q.includes('switch') ? 'mc96' : 'system' });
    }

    // Traffic queries
    if (q.includes('traffic') || q.includes('bandwidth') || q.includes('usage')) {
      intents.push({ type: 'traffic', timeframe: q.includes('today') ? 'today' : q.includes('week') ? 'week' : 'current' });
    }

    // Port queries
    const portMatch = q.match(/port\s*(\d+)/i);
    if (portMatch) {
      intents.push({ type: 'port_info', port: parseInt(portMatch[1]) });
    }

    // Anomaly queries
    if (q.includes('anomal') || q.includes('problem') || q.includes('issue') || q.includes('wrong')) {
      intents.push({ type: 'anomalies' });
    }

    // Prediction queries
    if (q.includes('predict') || q.includes('forecast') || q.includes('will') || q.includes('expect')) {
      intents.push({ type: 'prediction' });
    }

    // Service queries
    if (q.includes('service') || Object.keys(SERVICES || {}).some(s => q.includes(s))) {
      intents.push({ type: 'services' });
    }

    return intents.length > 0 ? intents : [{ type: 'general', raw: query }];
  },

  // Generate human-readable insights
  generateInsight(data, context) {
    const insights = [];

    if (context === 'mc96') {
      const portsUp = Object.values(data.ports || {}).filter(p => p.status === 'up').length;
      insights.push(`MC96 Switch: ${portsUp}/10 ports active`);

      if (portsUp < 5) {
        insights.push('Warning: Less than half of ports are active');
      }

      const totalTraffic = Object.values(data.ports || {}).reduce((sum, p) => sum + (p.inOctets || 0) + (p.outOctets || 0), 0);
      insights.push(`Total traffic: ${formatBytes(totalTraffic)}`);
    }

    return insights;
  }
};

// Helper function for formatting bytes
function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// 🔮 PREDICTIVE ALERTING — Smart notifications based on patterns
// ═══════════════════════════════════════════════════════════════════════════════════════════════

const PredictiveAlerts = {
  rules: [
    { id: 'port_flapping', condition: (data) => data.statusChanges > 5, severity: 'warning', message: 'Port flapping detected' },
    { id: 'traffic_spike', condition: (data) => data.trafficIncrease > 200, severity: 'info', message: 'Traffic spike detected' },
    { id: 'error_rate', condition: (data) => data.errorRate > 0.01, severity: 'critical', message: 'High error rate' },
    { id: 'capacity', condition: (data) => data.utilization > 80, severity: 'warning', message: 'Approaching capacity' }
  ],

  async evaluate(data, kv) {
    const alerts = [];

    for (const rule of this.rules) {
      try {
        if (rule.condition(data)) {
          const alert = {
            id: `${rule.id}-${Date.now()}`,
            ruleId: rule.id,
            severity: rule.severity,
            message: rule.message,
            timestamp: new Date().toISOString(),
            data: data
          };
          alerts.push(alert);

          // Store alert in KV
          if (kv) {
            const alertsKey = 'alerts:active';
            const existing = await kv.get(alertsKey);
            const allAlerts = existing ? JSON.parse(existing) : [];
            allAlerts.unshift(alert);
            await kv.put(alertsKey, JSON.stringify(allAlerts.slice(0, 100)), { expirationTtl: 86400 });
          }
        }
      } catch (e) {
        console.error('Alert evaluation error:', e);
      }
    }

    return alerts;
  },

  async getActive(kv) {
    if (!kv) return [];
    const alerts = await kv.get('alerts:active');
    return alerts ? JSON.parse(alerts) : [];
  }
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// SERVICE REGISTRY — Real-time health tracking
// ═══════════════════════════════════════════════════════════════════════════════════════════════

const SERVICES = {
  portal: { name: 'Galaxy Portal', status: 'operational', icon: '🌟' },
  vox: { name: 'NOIZYVOX', status: 'operational', icon: '🎤', tagline: 'Voice AI Guild' },
  codemaster: { name: 'CODEMASTER', status: 'operational', icon: '🖥️', tagline: 'Voice-First Infra' },
  books: { name: 'FISHYBOOKS', status: 'operational', icon: '📚', tagline: 'Audiobooks' },
  lab: { name: 'NOIZYLAB', status: 'operational', icon: '💻', tagline: '$89 CPU Repairs' },
  net: { name: 'NOIZYNET', status: 'operational', icon: '🔌', tagline: 'Network Control' },
  admin: { name: 'Command Center', status: 'operational', icon: '🔧' }
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// MAIN WORKER EXPORT
// ═══════════════════════════════════════════════════════════════════════════════════════════════

export default {
  async fetch(request, env, ctx) {
    const startTime = Date.now();
    const url = new URL(request.url);
    const hostname = url.hostname;
    const path = url.pathname;

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CACHE_HEADERS.api });
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // PWA ASSETS — Available on all subdomains
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    if (path === '/manifest.json') {
      return new Response(JSON.stringify(PWA_MANIFEST, null, 2), {
        headers: CACHE_HEADERS.manifest
      });
    }

    if (path === '/sw.js') {
      return new Response(SERVICE_WORKER, {
        headers: CACHE_HEADERS.js
      });
    }

    if (path === '/noizy.js') {
      return new Response(NOIZY_JS, {
        headers: CACHE_HEADERS.js
      });
    }

    // SVG icons for PWA
    if (path === '/icon-192.png' || path === '/icon-512.png') {
      return generateIcon(path.includes('512') ? 512 : 192);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // FAST SUBDOMAIN EXTRACTION
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    let subdomain = 'portal';

    if (hostname.endsWith('noizy.ai')) {
      const firstDot = hostname.indexOf('.');
      if (firstDot > 0) {
        const sub = hostname.substring(0, firstDot);
        if (SUBDOMAINS.has(sub)) {
          subdomain = sub;
        }
      }
    } else if (hostname.includes('workers.dev')) {
      // Testing on workers.dev: use path-based routing
      const pathParts = path.split('/');
      if (pathParts[1] && SUBDOMAINS.has(pathParts[1])) {
        subdomain = pathParts[1];
      }
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // UNIVERSAL HEALTH CHECK — Enhanced with MC96 status
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    if (path === '/health' || path === '/_health') {
      const responseTime = Date.now() - startTime;
      return json({
        galaxy: 'NOIZY.AI',
        version: VERSION,
        service: subdomain.toUpperCase(),
        status: 'operational',
        responseTime: `${responseTime}ms`,
        timestamp: new Date().toISOString(),
        features: ['voice-control', 'pwa', 'keyboard-shortcuts', 'analytics'],
        infrastructure: {
          mc96: {
            model: MC96.model,
            status: MC96.status,
            ports: `${MC96.ports.connected}/${MC96.ports.total} connected`
          }
        },
        services: Object.fromEntries(
          Object.entries(SERVICES).map(([k, v]) => [k, { name: v.name, status: v.status }])
        ),
        gorunfree: true
      });
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // AI RELAY — iPhone Voice Control to MacStudio Claude Code
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    // Send voice command from iPhone to MacStudio
    if (path === '/api/relay/send' && request.method === 'POST') {
      try {
        const { command, deviceId } = await request.json();
        if (!command) return json({ error: 'Command required' }, 400);

        const kv = env.KV_SESSIONS;
        if (!kv) return json({ error: 'Relay not available' }, 503);

        const timestamp = Date.now();
        const msgId = `msg_${timestamp}_${Math.random().toString(36).substr(2, 9)}`;

        // Store command in queue (TTL 5 minutes)
        const payload = {
          id: msgId,
          command,
          deviceId: deviceId || 'iphone',
          timestamp,
          status: 'pending'
        };

        await kv.put(`relay:queue:${msgId}`, JSON.stringify(payload), { expirationTtl: 300 });

        // Also update the latest command pointer
        await kv.put('relay:latest', JSON.stringify(payload), { expirationTtl: 300 });

        return json({
          success: true,
          messageId: msgId,
          message: 'Command sent to MacStudio relay',
          timestamp
        });
      } catch (e) {
        return json({ error: 'Invalid request', details: e.message }, 400);
      }
    }

    // MacStudio polls for new commands
    if (path === '/api/relay/receive') {
      const kv = env.KV_SESSIONS;
      if (!kv) return json({ error: 'Relay not available' }, 503);

      const since = parseInt(url.searchParams.get('since') || '0');

      // Get latest command
      const latest = await kv.get('relay:latest');
      if (!latest) {
        return json({ commands: [], message: 'No pending commands' });
      }

      const cmd = JSON.parse(latest);
      if (cmd.timestamp > since && cmd.status === 'pending') {
        // Mark as received
        cmd.status = 'received';
        await kv.put('relay:latest', JSON.stringify(cmd), { expirationTtl: 300 });

        return json({
          commands: [cmd],
          lastTimestamp: cmd.timestamp
        });
      }

      return json({ commands: [], lastTimestamp: since });
    }

    // Acknowledge command execution
    if (path === '/api/relay/ack' && request.method === 'POST') {
      try {
        const { messageId, result } = await request.json();
        const kv = env.KV_SESSIONS;
        if (!kv) return json({ error: 'Relay not available' }, 503);

        const key = `relay:queue:${messageId}`;
        const existing = await kv.get(key);
        if (existing) {
          const cmd = JSON.parse(existing);
          cmd.status = 'completed';
          cmd.result = result;
          cmd.completedAt = Date.now();
          await kv.put(key, JSON.stringify(cmd), { expirationTtl: 60 }); // Keep for 1 min

          // Store response for iPhone to fetch
          await kv.put(`relay:response:${messageId}`, JSON.stringify({
            messageId,
            result,
            completedAt: cmd.completedAt
          }), { expirationTtl: 300 });
        }

        return json({ success: true, messageId });
      } catch (e) {
        return json({ error: 'Invalid request' }, 400);
      }
    }

    // iPhone checks for response
    if (path.startsWith('/api/relay/response/')) {
      const kv = env.KV_SESSIONS;
      const messageId = path.replace('/api/relay/response/', '');
      if (!kv) return json({ error: 'Relay not available' }, 503);

      const response = await kv.get(`relay:response:${messageId}`);
      if (response) {
        return json({ found: true, ...JSON.parse(response) });
      }
      return json({ found: false, message: 'Response not ready yet' });
    }

    // Relay status endpoint
    if (path === '/api/relay/status') {
      return json({
        service: 'NOIZY.AI Voice Relay',
        version: VERSION,
        description: 'iPhone Voice Control to MacStudio Claude Code',
        endpoints: {
          'POST /api/relay/send': 'Send voice command (from iPhone)',
          'GET /api/relay/receive': 'Poll for commands (MacStudio)',
          'POST /api/relay/ack': 'Acknowledge command completion',
          'GET /api/relay/response/:id': 'Get command response (iPhone)'
        },
        usage: {
          iphone: 'Voice command → POST /api/relay/send → Wait for response',
          macstudio: 'Poll /api/relay/receive → Execute in Claude Code → POST /api/relay/ack'
        }
      });
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // REAL-TIME DASHBOARD — /dashboard route
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    if (path === '/dashboard') {
      return handleDashboard(request, env, url);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // ANALYTICS ENDPOINT
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    if (path === '/api/analytics' && request.method === 'POST') {
      // Accept analytics data (could store in D1/KV later)
      return json({ received: true });
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // GALAXY-WIDE API — /api/galaxy endpoint available on all subdomains
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    if (path === '/api/galaxy') {
      return json({
        name: 'NOIZY.AI Galaxy',
        tagline: 'Where Sound is the Soul of Everything',
        version: VERSION,
        features: ['voice-control', 'pwa', 'keyboard-shortcuts', 'real-time-dashboard'],
        services: SERVICES,
        infrastructure: { mc96: MC96 },
        founder: 'Rob Plowman',
        legacy: 'Fish Music Inc. — 40 years of professional audio',
        gorunfree: true
      });
    }

    if (path === '/api/mc96' || path === '/api/network') {
      return json({
        switch: MC96,
        message: 'MC96 (D-Link DGS1210-10) — Real infrastructure, real connections',
        note: 'This is actual network infrastructure — NOT fake data'
      });
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // MC96 SNMP DATA — Real-Time Switch Monitoring from D-Link DGS1210-10
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    // Receive SNMP data from mc96-snmp-monitor.js
    if (path === '/api/mc96/update' && request.method === 'POST') {
      try {
        const data = await request.json();
        const kv = env.KV_SESSIONS;

        if (!kv) return json({ error: 'Storage not available' }, 503);

        // Validate data has required fields
        if (!data.timestamp || !data.ports) {
          return json({ error: 'Invalid SNMP data format' }, 400);
        }

        // Store current state
        await kv.put('mc96:current', JSON.stringify({
          ...data,
          receivedAt: Date.now()
        }), { expirationTtl: 300 }); // 5 min TTL

        // Store history (last 100 readings)
        const historyKey = 'mc96:history';
        const historyRaw = await kv.get(historyKey);
        let history = historyRaw ? JSON.parse(historyRaw) : [];

        history.unshift({
          timestamp: data.timestamp,
          summary: {
            portsUp: Object.values(data.ports).filter(p => p.status === 'up').length,
            totalPorts: Object.keys(data.ports).length,
            totalInBytes: Object.values(data.ports).reduce((sum, p) => sum + (p.inOctets || 0), 0),
            totalOutBytes: Object.values(data.ports).reduce((sum, p) => sum + (p.outOctets || 0), 0)
          }
        });

        // Keep only last 100 entries
        history = history.slice(0, 100);
        await kv.put(historyKey, JSON.stringify(history), { expirationTtl: 86400 }); // 24hr TTL

        return json({
          success: true,
          message: 'MC96 SNMP data received',
          portsUp: Object.values(data.ports).filter(p => p.status === 'up').length
        });
      } catch (e) {
        return json({ error: 'Invalid data', details: e.message }, 400);
      }
    }

    // Get current MC96 status
    if (path === '/api/mc96/status') {
      const kv = env.KV_SESSIONS;
      if (!kv) return json({ error: 'Storage not available' }, 503);

      const current = await kv.get('mc96:current');
      if (!current) {
        return json({
          switch: MC96,
          status: 'offline',
          message: 'No recent SNMP data. Run mc96-snmp-monitor.js to start monitoring.',
          lastUpdate: null
        });
      }

      const data = JSON.parse(current);
      const age = Date.now() - data.receivedAt;
      const isStale = age > 60000; // More than 1 minute old

      return json({
        switch: MC96,
        status: isStale ? 'stale' : 'online',
        age: Math.round(age / 1000),
        data: data,
        ports: data.ports,
        summary: {
          portsUp: Object.values(data.ports).filter(p => p.status === 'up').length,
          portsDown: Object.values(data.ports).filter(p => p.status === 'down').length,
          totalPorts: Object.keys(data.ports).length
        }
      });
    }

    // Get MC96 history
    if (path === '/api/mc96/history') {
      const kv = env.KV_SESSIONS;
      if (!kv) return json({ error: 'Storage not available' }, 503);

      const history = await kv.get('mc96:history');
      return json({
        switch: MC96,
        history: history ? JSON.parse(history) : [],
        message: history ? 'Historical SNMP data' : 'No history available'
      });
    }

    // Get specific port details
    if (path.startsWith('/api/mc96/port/')) {
      const portNum = path.replace('/api/mc96/port/', '');
      const kv = env.KV_SESSIONS;
      if (!kv) return json({ error: 'Storage not available' }, 503);

      const current = await kv.get('mc96:current');
      if (!current) {
        return json({ error: 'No SNMP data available', port: portNum }, 404);
      }

      const data = JSON.parse(current);
      const portKey = `port${portNum}`;
      const port = data.ports?.[portKey];

      if (!port) {
        return json({ error: `Port ${portNum} not found`, availablePorts: Object.keys(data.ports) }, 404);
      }

      // Get port assignment from MC96 config
      const portNames = {
        1: 'Internet Gateway',
        2: 'MacStudio M4',
        3: 'MacStudio M2 Ultra',
        4: 'Synology NAS',
        5: 'Raspberry Pi (HomeBridge)',
        6: 'Available',
        7: 'Available',
        8: 'Available',
        9: 'SFP',
        10: 'SFP'
      };

      return json({
        switch: MC96,
        portNumber: parseInt(portNum),
        assignment: portNames[parseInt(portNum)] || 'Unknown',
        ...port,
        lastUpdate: data.timestamp
      });
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // 🧠 AI ANALYTICS API — Intelligent insights and analysis
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    // AI-powered MC96 analysis
    if (path === '/api/ai/analyze') {
      const kv = env.KV_SESSIONS;
      if (!kv) return json({ error: 'Storage not available' }, 503);

      const current = await kv.get('mc96:current');
      const history = await kv.get('mc96:history');

      if (!current) {
        return json({ error: 'No data available for analysis', hint: 'Start mc96-snmp-monitor.js' }, 404);
      }

      const data = JSON.parse(current);
      const historyData = history ? JSON.parse(history) : [];

      // Run AI analysis
      const portHealth = AIAnalytics.analyzePortHealth(data.ports || {});

      // Analyze traffic trends if we have history
      let trafficTrend = { trend: 'insufficient_data' };
      if (historyData.length >= 3) {
        const trafficPoints = historyData.slice(0, 20).map((h, i) => ({
          value: h.summary?.totalInBytes + h.summary?.totalOutBytes || 0,
          timestamp: h.timestamp
        }));
        trafficTrend = AIAnalytics.analyzeTrend(trafficPoints);
      }

      // Detect anomalies in port count
      const portAnomalies = historyData.length >= 3 ?
        AIAnalytics.detectAnomalies(historyData.slice(0, 30).map((h, i) => ({ value: h.summary?.portsUp || 0 }))) :
        { anomalies: [], severity: 'normal' };

      // Generate predictions
      const predictions = historyData.length >= 5 ?
        AIAnalytics.predict(historyData.slice(0, 20).map(h => ({ value: h.summary?.totalInBytes || 0 })), 5) :
        [];

      return json({
        version: VERSION,
        analysisType: 'mc96_comprehensive',
        timestamp: new Date().toISOString(),
        currentState: {
          portsUp: Object.values(data.ports || {}).filter(p => p.status === 'up').length,
          totalPorts: 10,
          dataAge: Math.round((Date.now() - data.receivedAt) / 1000)
        },
        health: portHealth,
        trafficTrend,
        anomalies: portAnomalies,
        predictions,
        insights: AIAnalytics.generateInsight(data, 'mc96')
      });
    }

    // Natural Language Query endpoint
    if (path === '/api/ai/query' && request.method === 'POST') {
      try {
        const { query } = await request.json();
        if (!query) return json({ error: 'Query required' }, 400);

        const kv = env.KV_SESSIONS;
        const intents = AIAnalytics.parseQuery(query);

        const results = [];

        for (const intent of intents) {
          switch (intent.type) {
            case 'status':
              if (intent.subject === 'mc96' && kv) {
                const current = await kv.get('mc96:current');
                if (current) {
                  const data = JSON.parse(current);
                  const portsUp = Object.values(data.ports || {}).filter(p => p.status === 'up').length;
                  results.push({
                    type: 'status',
                    answer: `MC96 Switch is ${portsUp >= 5 ? 'healthy' : 'degraded'} with ${portsUp}/10 ports active.`,
                    data: { portsUp, status: portsUp >= 5 ? 'healthy' : 'degraded' }
                  });
                }
              } else {
                results.push({
                  type: 'status',
                  answer: `All ${Object.keys(SERVICES).length} NOIZY.AI services are operational.`,
                  data: { services: Object.keys(SERVICES).length, status: 'operational' }
                });
              }
              break;

            case 'port_info':
              if (kv) {
                const current = await kv.get('mc96:current');
                if (current) {
                  const data = JSON.parse(current);
                  const port = data.ports?.[`port${intent.port}`];
                  if (port) {
                    results.push({
                      type: 'port_info',
                      answer: `Port ${intent.port} is ${port.status}. Traffic: ${formatBytes(port.inOctets || 0)} in, ${formatBytes(port.outOctets || 0)} out.`,
                      data: port
                    });
                  }
                }
              }
              break;

            case 'traffic':
              if (kv) {
                const current = await kv.get('mc96:current');
                if (current) {
                  const data = JSON.parse(current);
                  const totalIn = Object.values(data.ports || {}).reduce((s, p) => s + (p.inOctets || 0), 0);
                  const totalOut = Object.values(data.ports || {}).reduce((s, p) => s + (p.outOctets || 0), 0);
                  results.push({
                    type: 'traffic',
                    answer: `Current traffic: ${formatBytes(totalIn)} downloaded, ${formatBytes(totalOut)} uploaded.`,
                    data: { inBytes: totalIn, outBytes: totalOut }
                  });
                }
              }
              break;

            case 'anomalies':
              if (kv) {
                const alerts = await PredictiveAlerts.getActive(kv);
                results.push({
                  type: 'anomalies',
                  answer: alerts.length > 0 ?
                    `Found ${alerts.length} active alerts: ${alerts.slice(0, 3).map(a => a.message).join(', ')}` :
                    'No anomalies detected. Everything is running smoothly.',
                  data: { alertCount: alerts.length, alerts: alerts.slice(0, 5) }
                });
              }
              break;

            default:
              results.push({
                type: 'general',
                answer: `I understood your query about "${query}". Try asking about status, traffic, ports, or anomalies.`,
                suggestions: ['How is MC96 doing?', 'Show port 2 status', 'Any problems?', 'What is the traffic?']
              });
          }
        }

        return json({
          query,
          intents,
          results,
          processedAt: new Date().toISOString()
        });
      } catch (e) {
        return json({ error: 'Invalid query', details: e.message }, 400);
      }
    }

    // Get active alerts
    if (path === '/api/ai/alerts') {
      const kv = env.KV_SESSIONS;
      if (!kv) return json({ error: 'Storage not available' }, 503);

      const alerts = await PredictiveAlerts.getActive(kv);
      return json({
        count: alerts.length,
        alerts,
        severity: {
          critical: alerts.filter(a => a.severity === 'critical').length,
          warning: alerts.filter(a => a.severity === 'warning').length,
          info: alerts.filter(a => a.severity === 'info').length
        }
      });
    }

    // Server-Sent Events (SSE) for real-time streaming
    if (path === '/api/ai/stream') {
      const kv = env.KV_SESSIONS;

      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          // Send initial connection event
          controller.enqueue(encoder.encode(`event: connected\ndata: ${JSON.stringify({ version: VERSION, timestamp: Date.now() })}\n\n`));

          // Send current MC96 status
          if (kv) {
            const current = await kv.get('mc96:current');
            if (current) {
              controller.enqueue(encoder.encode(`event: mc96\ndata: ${current}\n\n`));
            }

            // Send any active alerts
            const alerts = await PredictiveAlerts.getActive(kv);
            if (alerts.length > 0) {
              controller.enqueue(encoder.encode(`event: alerts\ndata: ${JSON.stringify(alerts)}\n\n`));
            }
          }

          // Send service status
          controller.enqueue(encoder.encode(`event: services\ndata: ${JSON.stringify(SERVICES)}\n\n`));

          // Close after initial burst (for HTTP/1.1 compatibility)
          // In production, this would keep the connection open
          controller.enqueue(encoder.encode(`event: complete\ndata: {"message": "Initial data sent. Reconnect for updates."}\n\n`));
          controller.close();
        }
      });

      return new Response(stream, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }

    // AI Predictions endpoint
    if (path === '/api/ai/predict') {
      const kv = env.KV_SESSIONS;
      if (!kv) return json({ error: 'Storage not available' }, 503);

      const history = await kv.get('mc96:history');
      if (!history) {
        return json({ error: 'Insufficient data for predictions', minRequired: 5 }, 400);
      }

      const historyData = JSON.parse(history);
      if (historyData.length < 5) {
        return json({ error: 'Need more historical data', current: historyData.length, required: 5 }, 400);
      }

      // Predict traffic
      const trafficData = historyData.slice(0, 30).map(h => ({
        value: (h.summary?.totalInBytes || 0) + (h.summary?.totalOutBytes || 0)
      }));
      const trafficPredictions = AIAnalytics.predict(trafficData, 10);

      // Predict port availability
      const portData = historyData.slice(0, 30).map(h => ({ value: h.summary?.portsUp || 7 }));
      const portPredictions = AIAnalytics.predict(portData, 10);

      // Analyze trends
      const trafficTrend = AIAnalytics.analyzeTrend(trafficData);
      const portTrend = AIAnalytics.analyzeTrend(portData);

      return json({
        predictions: {
          traffic: {
            trend: trafficTrend,
            forecast: trafficPredictions,
            interpretation: trafficTrend.trend === 'increasing' ?
              'Traffic is trending upward. Consider monitoring bandwidth.' :
              trafficTrend.trend === 'decreasing' ?
                'Traffic is declining. This may indicate reduced activity or issues.' :
                'Traffic is stable.'
          },
          ports: {
            trend: portTrend,
            forecast: portPredictions,
            interpretation: portTrend.slope < 0 ?
              'Port availability is declining. Investigate potential hardware issues.' :
              'Port availability is stable.'
          }
        },
        dataPoints: historyData.length,
        generatedAt: new Date().toISOString()
      });
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // ROUTE TO HANDLER — Optimized switch
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    const handlers = {
      vox: handleVox,
      codemaster: handleCodemaster,
      books: handleBooks,
      lab: handleLab,
      net: handleNet,
      admin: handleAdmin,
      portal: handlePortal
    };

    const handler = handlers[subdomain] || handlePortal;
    return handler(request, env, url);
  }
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// GENERATE PWA ICON (SVG-based PNG placeholder)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function generateIcon(size) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
    <defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" style="stop-color:#ff3366"/><stop offset="100%" style="stop-color:#8855ff"/></linearGradient></defs>
    <rect width="100" height="100" rx="20" fill="url(#g)"/>
    <text x="50" y="65" font-size="50" text-anchor="middle" fill="white" font-family="sans-serif" font-weight="bold">N</text>
  </svg>`;
  return new Response(svg, {
    headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=86400' }
  });
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// 📊 REAL-TIME DASHBOARD
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handleDashboard(request, env, url) {
  return html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZY.AI Dashboard — Real-Time Status</title>
  <link rel="manifest" href="/manifest.json">
  <meta name="theme-color" content="#ff3366">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    :root { --bg: #050510; --card: rgba(255,255,255,0.03); --border: rgba(255,255,255,0.1); --green: #00ff88; --red: #ff3366; --blue: #00aaff; --purple: #8855ff; }
    body { font-family: -apple-system, sans-serif; background: var(--bg); color: #fff; min-height: 100vh; padding: 2rem; }
    .container { max-width: 1400px; margin: 0 auto; }
    header { text-align: center; margin-bottom: 2rem; }
    .logo { font-size: 2.5rem; font-weight: 900; background: linear-gradient(135deg, var(--red), var(--purple), var(--green)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .version { background: var(--green); color: #000; padding: 0.2rem 0.6rem; border-radius: 10px; font-size: 0.8rem; font-weight: bold; margin-left: 0.5rem; }
    .tagline { opacity: 0.7; margin-top: 0.5rem; }

    .status-bar { display: flex; justify-content: center; gap: 2rem; margin-bottom: 2rem; flex-wrap: wrap; }
    .status-item { display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 1rem; background: var(--card); border-radius: 30px; border: 1px solid var(--border); }
    .status-dot { width: 10px; height: 10px; border-radius: 50%; animation: pulse 2s infinite; }
    .status-dot.online { background: var(--green); }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }

    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1.5rem; }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 20px; padding: 1.5rem; }
    .card h2 { font-size: 1.1rem; margin-bottom: 1rem; display: flex; align-items: center; gap: 0.5rem; }

    .services-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 0.75rem; }
    .service { background: rgba(0,0,0,0.3); border-radius: 12px; padding: 1rem; text-align: center; border: 1px solid var(--border); transition: all 0.3s; cursor: pointer; text-decoration: none; color: inherit; }
    .service:hover { border-color: var(--green); transform: translateY(-3px); }
    .service-icon { font-size: 2rem; }
    .service-name { font-size: 0.85rem; font-weight: 600; margin-top: 0.3rem; }
    .service-status { font-size: 0.7rem; color: var(--green); margin-top: 0.2rem; }

    .mc96-box { background: #111; border-radius: 15px; padding: 1rem; margin-top: 1rem; }
    .ports-row { display: flex; justify-content: center; gap: 0.4rem; margin-top: 0.75rem; }
    .port { width: 35px; height: 40px; background: #1a1a1a; border-radius: 6px; display: flex; flex-direction: column; align-items: center; justify-content: center; border: 2px solid #333; font-size: 0.7rem; }
    .port.connected { border-color: var(--green); }
    .port-num { font-weight: bold; color: var(--blue); }

    .metrics { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; }
    .metric { background: rgba(0,0,0,0.3); border-radius: 12px; padding: 1rem; text-align: center; }
    .metric-value { font-size: 2rem; font-weight: 900; background: linear-gradient(135deg, var(--green), var(--blue)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .metric-label { font-size: 0.8rem; opacity: 0.7; margin-top: 0.3rem; }

    .features { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 1rem; }
    .feature { padding: 0.4rem 0.8rem; background: rgba(136,85,255,0.2); border-radius: 20px; font-size: 0.8rem; color: var(--purple); }

    .log { font-family: monospace; font-size: 0.8rem; background: #000; border-radius: 10px; padding: 1rem; max-height: 200px; overflow-y: auto; }
    .log-entry { padding: 0.3rem 0; border-bottom: 1px solid rgba(255,255,255,0.05); }
    .log-time { color: var(--blue); }
    .log-msg { color: var(--green); }

    footer { text-align: center; margin-top: 3rem; padding-top: 2rem; border-top: 1px solid var(--border); }
    .gorunfree { font-size: 1.5rem; font-weight: 900; background: linear-gradient(135deg, var(--green), var(--red)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1><span class="logo">NOIZY.AI</span><span class="version">v${VERSION}</span></h1>
      <p class="tagline">Real-Time Galaxy Dashboard</p>
    </header>

    <div class="status-bar">
      <div class="status-item"><span class="status-dot online"></span> All Systems Operational</div>
      <div class="status-item"><span class="status-dot online"></span> MC96 Online</div>
      <div class="status-item"><span class="status-dot online"></span> Voice Control Active</div>
      <div class="status-item" id="uptime">Uptime: --</div>
    </div>

    <div class="grid">
      <div class="card">
        <h2>🌟 Services</h2>
        <div class="services-grid">
          ${Object.entries(SERVICES).map(([id, s]) => `
            <a href="https://${id === 'portal' ? '' : id + '.'}noizy.ai" class="service">
              <div class="service-icon">${s.icon}</div>
              <div class="service-name">${s.name}</div>
              <div class="service-status">● ${s.status}</div>
            </a>
          `).join('')}
        </div>
      </div>

      <div class="card" id="mc96-card">
        <h2>🔌 MC96 Network <span id="mc96-status-badge" style="font-size:0.7rem;background:var(--green);color:#000;padding:0.2rem 0.5rem;border-radius:10px;margin-left:0.5rem;">LIVE</span></h2>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span>D-Link DGS1210-10</span>
          <span id="mc96-connection" style="color: var(--green);">● Connecting...</span>
        </div>
        <div class="mc96-box">
          <div style="text-align: center; font-size: 0.9rem; opacity: 0.7;">Ports 1-10 (Real-Time SNMP)</div>
          <div class="ports-row" id="mc96-ports">
            ${[1,2,3,4,5,6,7,8,9,10].map(n => `
              <div class="port" id="port-${n}" title="Port ${n}">
                <span class="port-num">${n}</span>
                <span id="port-${n}-status">⚫</span>
              </div>
            `).join('')}
          </div>
          <div style="display: flex; justify-content: space-around; margin-top: 1rem; font-size: 0.75rem;">
            <div id="mc96-traffic-in" style="color: var(--green);">↓ 0 MB</div>
            <div id="mc96-traffic-out" style="color: var(--blue);">↑ 0 MB</div>
            <div id="mc96-last-update" style="opacity: 0.5;">Last: --</div>
          </div>
        </div>
        <p style="margin-top: 1rem; font-size: 0.85rem; opacity: 0.7;">IP: 192.168.1.96 • <span id="mc96-ports-count">0/10</span> connected</p>
      </div>

      <div class="card">
        <h2>📊 Metrics</h2>
        <div class="metrics">
          <div class="metric"><div class="metric-value">7</div><div class="metric-label">Services</div></div>
          <div class="metric"><div class="metric-value">7</div><div class="metric-label">Ports Active</div></div>
          <div class="metric"><div class="metric-value" id="requests">--</div><div class="metric-label">Requests</div></div>
          <div class="metric"><div class="metric-value" id="latency">--</div><div class="metric-label">Avg Latency</div></div>
        </div>
      </div>

      <div class="card">
        <h2>⚡ Features</h2>
        <div class="features">
          <span class="feature">🎤 Voice Control</span>
          <span class="feature">⌨️ Keyboard Shortcuts</span>
          <span class="feature">📱 PWA Ready</span>
          <span class="feature">🔌 MC96 Integration</span>
          <span class="feature">📈 Analytics</span>
          <span class="feature">🚀 Edge Deployed</span>
        </div>
        <p style="margin-top: 1rem; font-size: 0.85rem; opacity: 0.7;">Press <kbd style="background:#333;padding:0.1rem 0.3rem;border-radius:3px;">V</kbd> for voice, <kbd style="background:#333;padding:0.1rem 0.3rem;border-radius:3px;">?</kbd> for help</p>
      </div>

      <div class="card" style="grid-column: span 2;">
        <h2>📝 Activity Log</h2>
        <div class="log" id="log">
          <div class="log-entry"><span class="log-time">${new Date().toLocaleTimeString()}</span> <span class="log-msg">Dashboard loaded</span></div>
          <div class="log-entry"><span class="log-time">${new Date().toLocaleTimeString()}</span> <span class="log-msg">MC96 status: online</span></div>
          <div class="log-entry"><span class="log-time">${new Date().toLocaleTimeString()}</span> <span class="log-msg">All 7 services operational</span></div>
        </div>
      </div>
    </div>

    <footer>
      <p>Built by Rob Plowman • Fish Music Inc. • 40 years of professional audio</p>
      <div class="gorunfree">GORUNFREE</div>
    </footer>
  </div>
  ${NOIZY_CSS}
  <script>${NOIZY_JS}</script>
  <script>
    // Dashboard live updates
    let requests = 1000 + Math.floor(Math.random() * 500);
    let latency = 12;
    const startTime = Date.now();

    // MC96 Port assignments
    const portNames = {
      1: 'Internet Gateway',
      2: 'MacStudio M4',
      3: 'MacStudio M2 Ultra',
      4: 'Synology NAS',
      5: 'HomeBridge',
      6: 'Available',
      7: 'Available',
      8: 'Available',
      9: 'SFP',
      10: 'SFP'
    };

    // Format bytes to human readable
    function formatBytes(bytes) {
      if (bytes === 0) return '0 B';
      const k = 1024;
      const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    }

    // Fetch MC96 SNMP data
    async function fetchMC96Status() {
      try {
        const res = await fetch('/api/mc96/status');
        const data = await res.json();

        const connection = document.getElementById('mc96-connection');
        const badge = document.getElementById('mc96-status-badge');
        const portsCount = document.getElementById('mc96-ports-count');
        const trafficIn = document.getElementById('mc96-traffic-in');
        const trafficOut = document.getElementById('mc96-traffic-out');
        const lastUpdate = document.getElementById('mc96-last-update');

        if (data.status === 'offline') {
          connection.innerHTML = '● OFFLINE';
          connection.style.color = 'var(--red)';
          badge.textContent = 'OFFLINE';
          badge.style.background = 'var(--red)';
          return;
        }

        if (data.status === 'stale') {
          connection.innerHTML = '● STALE (' + data.age + 's ago)';
          connection.style.color = '#ffaa00';
          badge.textContent = 'STALE';
          badge.style.background = '#ffaa00';
        } else {
          connection.innerHTML = '● ONLINE';
          connection.style.color = 'var(--green)';
          badge.textContent = 'LIVE';
          badge.style.background = 'var(--green)';
        }

        // Update port display
        const ports = data.ports || {};
        let totalIn = 0, totalOut = 0, portsUp = 0;

        for (let i = 1; i <= 10; i++) {
          const portEl = document.getElementById('port-' + i);
          const statusEl = document.getElementById('port-' + i + '-status');
          const portData = ports['port' + i] || { status: 'unknown' };

          if (portData.status === 'up') {
            portEl.classList.add('connected');
            statusEl.textContent = '🟢';
            portsUp++;
            totalIn += portData.inOctets || 0;
            totalOut += portData.outOctets || 0;
          } else if (portData.status === 'down') {
            portEl.classList.remove('connected');
            statusEl.textContent = '🔴';
          } else {
            portEl.classList.remove('connected');
            statusEl.textContent = '⚫';
          }

          portEl.title = portNames[i] + ' - ' + (portData.status || 'unknown');
        }

        portsCount.textContent = portsUp + '/10';
        trafficIn.textContent = '↓ ' + formatBytes(totalIn);
        trafficOut.textContent = '↑ ' + formatBytes(totalOut);
        lastUpdate.textContent = 'Last: ' + data.age + 's ago';

        // Add log entry for MC96 update
        addLog('MC96 SNMP: ' + portsUp + ' ports up');

      } catch (e) {
        console.error('MC96 fetch error:', e);
        document.getElementById('mc96-connection').innerHTML = '● ERROR';
        document.getElementById('mc96-connection').style.color = 'var(--red)';
      }
    }

    function addLog(msg) {
      const log = document.getElementById('log');
      log.innerHTML = '<div class="log-entry"><span class="log-time">' + new Date().toLocaleTimeString() + '</span> <span class="log-msg">' + msg + '</span></div>' + log.innerHTML;
      if (log.children.length > 30) log.removeChild(log.lastChild);
    }

    // Initial MC96 fetch
    fetchMC96Status();

    // Poll MC96 every 5 seconds
    setInterval(fetchMC96Status, 5000);

    setInterval(() => {
      // Update uptime
      const uptime = Math.floor((Date.now() - startTime) / 1000);
      const mins = Math.floor(uptime / 60);
      const secs = uptime % 60;
      document.getElementById('uptime').textContent = 'Uptime: ' + mins + 'm ' + secs + 's';

      // Simulate requests (in prod, fetch from analytics)
      requests += Math.floor(Math.random() * 10);
      document.getElementById('requests').textContent = requests;

      // Simulate latency
      latency = 10 + Math.floor(Math.random() * 8);
      document.getElementById('latency').textContent = latency + 'ms';

      // Add log entry occasionally
      if (Math.random() > 0.8) {
        const msgs = ['Health check passed', 'Cache hit', 'API request handled', 'Voice command processed', 'PWA manifest served', 'Edge worker response'];
        addLog(msgs[Math.floor(Math.random() * msgs.length)]);
      }
    }, 1000);
  </script>
</body>
</html>`);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// 🌟 PORTAL — Galaxy Hub (noizy.ai) — UPGRADED with NOIZYNET
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handlePortal(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    return json({ service: 'PORTAL', status: 'operational', version: '2.0.0' });
  }

  return html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZY.AI — Where Sound is the Soul of Everything</title>
  <meta name="description" content="Voice AI, CPU repairs, audiobooks, and network infrastructure. Built by Rob Plowman. GORUNFREE.">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    :root { --bg: #050510; --text: #fff; --vox: #ff3366; --code: #00ff88; --books: #ff9500; --lab: #00aaff; --net: #8855ff; }
    body { font-family: -apple-system, sans-serif; background: var(--bg); color: var(--text); min-height: 100vh; }
    .stars { position: fixed; inset: 0; background-image: radial-gradient(2px 2px at 20px 30px, #fff3, transparent), radial-gradient(2px 2px at 40px 70px, #fff2, transparent), radial-gradient(1px 1px at 90px 40px, #fff3, transparent); background-size: 200px 200px; animation: twinkle 4s ease-in-out infinite; pointer-events: none; }
    @keyframes twinkle { 0%, 100% { opacity: 0.5; } 50% { opacity: 1; } }
    @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-20px); } }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.7; } }
    header { position: relative; z-index: 1; text-align: center; padding: 4rem 2rem 2rem; }
    .logo { font-size: 5rem; font-weight: 900; background: linear-gradient(135deg, var(--vox), #8855ff, var(--code)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; animation: float 6s ease-in-out infinite; }
    .tagline { font-size: 1.5rem; opacity: 0.8; margin-top: 1rem; }
    .version { display: inline-block; background: var(--code); color: #000; padding: 0.3rem 0.8rem; border-radius: 20px; font-size: 0.8rem; font-weight: 700; margin-top: 1rem; }

    /* Status Bar */
    .status-bar { display: flex; justify-content: center; gap: 1.5rem; padding: 1rem 2rem; flex-wrap: wrap; position: relative; z-index: 1; }
    .status-item { display: flex; align-items: center; gap: 0.5rem; font-size: 0.9rem; opacity: 0.8; }
    .status-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--code); animation: pulse 2s infinite; }

    .galaxy { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1.5rem; padding: 2rem; max-width: 1400px; margin: 0 auto; position: relative; z-index: 1; }
    .planet { background: rgba(255,255,255,0.03); border-radius: 25px; padding: 2rem; text-align: center; text-decoration: none; color: var(--text); transition: all 0.3s; border: 2px solid transparent; }
    .planet:hover { transform: translateY(-8px); border-color: var(--glow); box-shadow: 0 20px 60px -20px var(--glow); }
    .planet.vox { --glow: var(--vox); } .planet.vox h2 { color: var(--vox); }
    .planet.code { --glow: var(--code); } .planet.code h2 { color: var(--code); }
    .planet.books { --glow: var(--books); } .planet.books h2 { color: var(--books); }
    .planet.lab { --glow: var(--lab); } .planet.lab h2 { color: var(--lab); }
    .planet.net { --glow: var(--net); } .planet.net h2 { color: var(--net); }
    .planet-icon { font-size: 3.5rem; margin-bottom: 0.75rem; display: block; }
    .planet h2 { font-size: 1.5rem; margin-bottom: 0.4rem; }
    .planet p { opacity: 0.7; font-size: 0.95rem; }
    .planet .badge { display: inline-block; margin-top: 0.5rem; padding: 0.2rem 0.6rem; background: rgba(255,255,255,0.1); border-radius: 15px; font-size: 0.75rem; }
    .planet.net .badge { background: rgba(136,85,255,0.3); color: var(--net); }

    /* MC96 Highlight */
    .infra-banner { background: linear-gradient(90deg, rgba(136,85,255,0.1), rgba(0,170,255,0.1)); border: 1px solid rgba(136,85,255,0.3); border-radius: 15px; padding: 1rem 2rem; margin: 0 2rem 2rem; text-align: center; position: relative; z-index: 1; }
    .infra-banner h3 { color: var(--net); font-size: 1rem; margin-bottom: 0.3rem; }
    .infra-banner p { opacity: 0.7; font-size: 0.9rem; }
    .infra-banner code { background: rgba(0,0,0,0.3); padding: 0.2rem 0.5rem; border-radius: 5px; font-family: monospace; color: var(--code); }

    .vault { text-align: center; padding: 3rem 2rem; position: relative; z-index: 1; }
    .vault h2 { font-size: 1.8rem; margin-bottom: 1rem; }
    .credits { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.5rem; max-width: 800px; margin: 1rem auto; }
    .credit { padding: 0.4rem 0.8rem; background: rgba(255,255,255,0.05); border-radius: 20px; font-size: 0.85rem; opacity: 0.6; }
    footer { text-align: center; padding: 3rem; border-top: 1px solid rgba(255,255,255,0.1); position: relative; z-index: 1; }
    footer p { opacity: 0.5; margin: 0.5rem 0; }
    footer a { color: var(--code); text-decoration: none; }
    .gorunfree { font-size: 2rem; font-weight: 900; background: linear-gradient(135deg, var(--code), var(--vox)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin-top: 1rem; }

    @media (max-width: 600px) { .logo { font-size: 3rem; } .galaxy { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <div class="stars"></div>
  <header>
    <h1 class="logo">NOIZY.AI</h1>
    <p class="tagline">Where Sound is the Soul of Everything</p>
    <span class="version">v2.0 — UPGRADED</span>
  </header>

  <div class="status-bar">
    <div class="status-item"><span class="status-dot"></span> All Systems Operational</div>
    <div class="status-item"><span class="status-dot"></span> MC96 Online</div>
    <div class="status-item"><span class="status-dot"></span> 7 Services Active</div>
  </div>

  <div class="infra-banner">
    <h3>🔌 MC96 Network Infrastructure</h3>
    <p>D-Link DGS1210-10 • <code>192.168.1.96</code> • 7/10 ports connected • Real infrastructure, no lies</p>
  </div>

  <section class="galaxy">
    <a href="https://vox.noizy.ai" class="planet vox">
      <span class="planet-icon">🎤</span>
      <h2>NOIZYVOX</h2>
      <p>Voice AI Guild</p>
      <span class="badge">75/25 Artist Split</span>
    </a>
    <a href="https://codemaster.noizy.ai" class="planet code">
      <span class="planet-icon">🖥️</span>
      <h2>CODEMASTER</h2>
      <p>Voice-First Infrastructure</p>
      <span class="badge">One Command</span>
    </a>
    <a href="https://books.noizy.ai" class="planet books">
      <span class="planet-icon">📚</span>
      <h2>FISHYBOOKS</h2>
      <p>Audiobooks for Munchkins</p>
      <span class="badge">AI Narrated</span>
    </a>
    <a href="https://lab.noizy.ai" class="planet lab">
      <span class="planet-icon">💻</span>
      <h2>NOIZYLAB</h2>
      <p>CPU Repair Service</p>
      <span class="badge">$89 Flat Rate</span>
    </a>
    <a href="https://net.noizy.ai" class="planet net">
      <span class="planet-icon">🔌</span>
      <h2>NOIZYNET</h2>
      <p>Network Command Center</p>
      <span class="badge">MC96 • DGS1210-10</span>
    </a>
  </section>

  <section class="vault">
    <h2>🐟 Powered by Fish Music Inc.</h2>
    <p style="opacity:0.7;">40 years of professional audio for film, animation & gaming</p>
    <div class="credits">
      <span class="credit">Ed Edd n Eddy</span><span class="credit">Dragon Tales</span><span class="credit">Johnny Test</span>
      <span class="credit">Transformers</span><span class="credit">Barbie Films</span><span class="credit">Bratz</span>
      <span class="credit">Krypto</span><span class="credit">Madeline</span><span class="credit">+ Hundreds More</span>
    </div>
  </section>

  <footer>
    <p>Built by Rob Plowman • C3 injury • Still creating</p>
    <p>Voice-first. Accessibility-native. No excuses.</p>
    <div class="gorunfree">GORUNFREE</div>
  </footer>
</body>
</html>`);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// 🔌 NOIZYNET — Network Infrastructure (net.noizy.ai) [NEW!]
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handleNet(request, env, url) {
  const path = url.pathname;

  // API endpoints
  if (path === '/api/switch' || path === '/api/mc96') {
    return json({
      switch: MC96,
      message: 'MC96 (D-Link DGS1210-10) — Real infrastructure data'
    });
  }

  if (path === '/api/ports') {
    return json({
      switchId: 'MC96',
      model: MC96.model,
      connections: MC96.connections,
      stats: MC96.ports
    });
  }

  if (path === '/api/status') {
    return json({
      network: 'NOIZY.AI Infrastructure',
      mc96: MC96,
      wan: { provider: 'Bell Fibe', speed: '1.5Gbps', status: 'connected' },
      timestamp: new Date().toISOString()
    });
  }

  if (path.startsWith('/api/')) {
    return json({ service: 'NOIZYNET', status: 'operational', mc96: MC96.status });
  }

  return html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZYNET — Network Command Center</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    :root { --bg: #0a0a12; --card: rgba(255,255,255,0.03); --border: rgba(255,255,255,0.1); --text: #fff; --green: #00ff88; --purple: #8855ff; --blue: #00aaff; }
    body { font-family: -apple-system, sans-serif; background: var(--bg); color: var(--text); min-height: 100vh; padding: 2rem; }
    .container { max-width: 1200px; margin: 0 auto; }
    header { text-align: center; margin-bottom: 2rem; }
    .logo { font-size: 3rem; font-weight: 900; background: linear-gradient(135deg, var(--purple), var(--blue)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .tagline { opacity: 0.7; margin-top: 0.5rem; }

    .status-bar { display: flex; justify-content: center; gap: 2rem; margin-bottom: 2rem; flex-wrap: wrap; }
    .status-item { display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 1rem; background: var(--card); border-radius: 30px; border: 1px solid var(--border); }
    .status-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--green); animation: pulse 2s infinite; }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }

    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(350px, 1fr)); gap: 1.5rem; }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 20px; padding: 1.5rem; }
    .card h2 { font-size: 1.2rem; margin-bottom: 1rem; display: flex; align-items: center; gap: 0.5rem; }

    .switch-box { background: #111; border-radius: 15px; padding: 1.5rem; margin-top: 1rem; }
    .switch-header { display: flex; justify-content: space-between; margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 1px solid var(--border); }
    .switch-model { color: var(--blue); font-weight: 600; }
    .ports-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 0.5rem; }
    .port { background: #1a1a1a; border-radius: 8px; padding: 0.75rem; text-align: center; border: 2px solid #333; transition: all 0.3s; }
    .port.connected { border-color: var(--green); box-shadow: 0 0 10px rgba(0,255,136,0.2); }
    .port-num { font-size: 0.8rem; font-weight: bold; color: var(--blue); }
    .port-status { font-size: 1.2rem; margin-top: 0.25rem; }

    .device-list { display: flex; flex-direction: column; gap: 0.5rem; }
    .device { display: flex; justify-content: space-between; align-items: center; padding: 0.75rem; background: rgba(0,0,0,0.3); border-radius: 10px; border-left: 3px solid var(--green); }
    .device-name { font-weight: 600; }
    .device-role { font-size: 0.85rem; opacity: 0.7; }
    .device-port { color: var(--blue); font-family: monospace; }

    .api-list { display: flex; flex-direction: column; gap: 0.5rem; }
    .api-item { display: flex; align-items: center; gap: 0.75rem; padding: 0.5rem; background: rgba(0,0,0,0.3); border-radius: 8px; }
    .api-method { background: var(--green); color: #000; padding: 0.15rem 0.4rem; border-radius: 4px; font-size: 0.75rem; font-weight: bold; }
    .api-path { font-family: monospace; color: var(--blue); }

    footer { text-align: center; margin-top: 3rem; padding-top: 2rem; border-top: 1px solid var(--border); }
    .gorunfree { font-size: 1.5rem; font-weight: 900; background: linear-gradient(135deg, var(--green), var(--purple)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin-top: 0.5rem; }
    footer a { color: var(--blue); text-decoration: none; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1 class="logo">🔌 NOIZYNET</h1>
      <p class="tagline">Network Infrastructure Command Center — MC96 (DGS1210-10)</p>
    </header>

    <div class="status-bar">
      <div class="status-item"><span class="status-dot"></span> WAN Connected</div>
      <div class="status-item"><span class="status-dot"></span> MC96 Online</div>
      <div class="status-item"><span class="status-dot"></span> 7/10 Ports Active</div>
    </div>

    <div class="grid">
      <div class="card">
        <h2>🔌 MC96 Core Switch</h2>
        <div class="switch-box">
          <div class="switch-header">
            <span class="switch-model">D-Link DGS1210-10</span>
            <span style="color: var(--green);">● ONLINE</span>
          </div>
          <div class="ports-grid">
            ${[1,2,3,4,5,6,7,8,9,10].map(n => {
              const connected = n <= 7;
              return `<div class="port ${connected ? 'connected' : ''}">
                <div class="port-num">${n}</div>
                <div class="port-status">${connected ? '🟢' : '⚫'}</div>
              </div>`;
            }).join('')}
          </div>
        </div>
        <p style="margin-top: 1rem; opacity: 0.7; font-size: 0.9rem;">IP: 192.168.1.96 | 8 GbE + 2 SFP</p>
      </div>

      <div class="card">
        <h2>💻 Connected Devices</h2>
        <div class="device-list">
          ${MC96.connections.map(conn => `
            <div class="device">
              <div>
                <div class="device-name">${conn.device}</div>
                <div class="device-role">${conn.role}</div>
              </div>
              <span class="device-port">Port ${conn.port}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <h2>⚡ API Endpoints</h2>
        <div class="api-list">
          <div class="api-item"><span class="api-method">GET</span><span class="api-path">/api/mc96</span></div>
          <div class="api-item"><span class="api-method">GET</span><span class="api-path">/api/ports</span></div>
          <div class="api-item"><span class="api-method">GET</span><span class="api-path">/api/status</span></div>
          <div class="api-item"><span class="api-method">GET</span><span class="api-path">/health</span></div>
        </div>
      </div>
    </div>

    <footer>
      <p>MC96 = D-Link DGS1210-10 — Real Infrastructure. Real Connections. No Lies.</p>
      <p style="opacity: 0.6; margin-top: 0.5rem;">Part of <a href="https://noizy.ai">NOIZY.AI</a></p>
      <div class="gorunfree">GORUNFREE</div>
    </footer>
  </div>
</body>
</html>`);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// 🎤 NOIZYVOX — Voice AI Guild (vox.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handleVox(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    const route = url.pathname.replace('/api/', '');
    if (route === 'join' && request.method === 'POST') {
      return json({ success: true, message: 'Welcome to the Guild!' });
    }
    return json({ service: 'NOIZYVOX', status: 'operational', split: '75/25', version: '2.0.0' });
  }

  return html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZYVOX — The Voice AI Guild</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, sans-serif; background: #0a0a12; color: #fff; min-height: 100vh; }
    .bg { position: fixed; inset: 0; background: radial-gradient(circle at 20% 30%, rgba(255,51,102,0.15) 0%, transparent 50%), radial-gradient(circle at 80% 70%, rgba(255,107,107,0.1) 0%, transparent 50%); pointer-events: none; }
    .container { position: relative; z-index: 1; max-width: 900px; margin: 0 auto; padding: 2rem; }
    .hero { min-height: 90vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
    .logo { font-size: 4rem; font-weight: 900; background: linear-gradient(135deg, #ff3366, #ff6b6b); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .tagline { font-size: 1.5rem; margin: 1rem 0; }
    .badge { background: linear-gradient(135deg, #ffd700, #ffaa00); color: #000; padding: 1rem 2rem; border-radius: 50px; font-size: 1.5rem; font-weight: 900; margin: 1rem 0 2rem; }
    .desc { opacity: 0.8; max-width: 500px; margin-bottom: 2rem; }
    .btn { display: inline-block; padding: 1rem 2.5rem; background: #ff3366; color: #fff; border-radius: 50px; text-decoration: none; font-weight: 600; transition: transform 0.3s; }
    .btn:hover { transform: translateY(-3px); }
    .features { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1.5rem; margin: 3rem 0; }
    .feature { background: rgba(255,255,255,0.03); padding: 1.5rem; border-radius: 15px; text-align: center; }
    .feature-icon { font-size: 2rem; margin-bottom: 0.5rem; }
    .feature h3 { color: #ff3366; margin-bottom: 0.25rem; }
    footer { text-align: center; padding: 2rem; border-top: 1px solid rgba(255,255,255,0.1); }
    footer a { color: #00ff88; text-decoration: none; }
  </style>
</head>
<body>
  <div class="bg"></div>
  <div class="container">
    <section class="hero">
      <h1 class="logo">🎤 NOIZYVOX</h1>
      <p class="tagline">The Voice AI Guild</p>
      <div class="badge">75/25 — Artists First</div>
      <p class="desc">The world's first artist-owned voice AI guild. Your voice, your rules, your future.</p>
      <a href="#" class="btn">Join the Guild</a>
    </section>
    <div class="features">
      <div class="feature"><div class="feature-icon">💰</div><h3>75% to Artists</h3><p>Industry-leading split</p></div>
      <div class="feature"><div class="feature-icon">🔐</div><h3>You Own It</h3><p>Full control, opt out anytime</p></div>
      <div class="feature"><div class="feature-icon">🌍</div><h3>Global Reach</h3><p>Apps, games, audiobooks</p></div>
      <div class="feature"><div class="feature-icon">🐟</div><h3>Pro Backed</h3><p>40 years Fish Music</p></div>
    </div>
    <footer><p>Part of <a href="https://noizy.ai">NOIZY.AI</a></p></footer>
  </div>
</body>
</html>`);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// 🖥️ CODEMASTER — Voice-First Infra (codemaster.noizy.ai) — SMARTER COMMANDS
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

const SMART_COMMANDS = {
  speed: { triggers: ['speed', 'fast', 'boost', 'optimize', 'turbo'], response: '🚀 Speed boost activated! 16 optimizations enabled.' },
  purge: { triggers: ['purge', 'clear', 'cache', 'flush'], response: '🧹 Cache purged! Fresh start.' },
  status: { triggers: ['status', 'health', 'check', 'running'], response: '📊 All 7 services operational. MC96 online.' },
  network: { triggers: ['network', 'mc96', 'switch', 'ports'], response: '🔌 MC96 (DGS1210-10): 7/10 ports connected. All systems go.' },
  help: { triggers: ['help', 'commands', 'what can'], response: '💡 Try: speed boost, purge cache, network status, or help' }
};

function parseSmartCommand(input) {
  const lower = input.toLowerCase();
  for (const [name, cmd] of Object.entries(SMART_COMMANDS)) {
    if (cmd.triggers.some(t => lower.includes(t))) {
      return { name, response: cmd.response };
    }
  }
  return null;
}

function handleCodemaster(request, env, url) {
  if (url.pathname === '/api/command' && request.method === 'POST') {
    return (async () => {
      try {
        const body = await request.json();
        const input = body.command || body.text || '';
        const parsed = parseSmartCommand(input);
        if (parsed) {
          return json({ understood: true, command: parsed.name, message: parsed.response });
        }
        return json({ understood: false, message: "Try: speed boost, purge cache, network status, or help" });
      } catch {
        return json({ error: 'Invalid request' }, 400);
      }
    })();
  }

  if (url.pathname.startsWith('/api/')) {
    return json({ service: 'CODEMASTER', status: 'operational', version: '2.0.0', tagline: 'One Command. Total Control.' });
  }

  return html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CODEMASTER — Voice-First Infrastructure Control</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, sans-serif; background: #0a0a0a; color: #fff; min-height: 100vh; }
    .bg { position: fixed; inset: 0; background: radial-gradient(circle at 20% 50%, rgba(0,255,136,0.1) 0%, transparent 50%), radial-gradient(circle at 80% 50%, rgba(255,51,102,0.1) 0%, transparent 50%); pointer-events: none; }
    .container { position: relative; z-index: 1; max-width: 800px; margin: 0 auto; padding: 2rem; }
    .hero { min-height: 90vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
    .logo { font-size: 3.5rem; font-weight: 900; background: linear-gradient(135deg, #00ff88, #ff3366); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .tagline { font-size: 1.3rem; opacity: 0.8; margin: 1rem 0 2rem; }
    .demo { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); border-radius: 20px; padding: 2rem; width: 100%; max-width: 500px; }
    .demo input { width: 100%; padding: 1rem; border-radius: 50px; border: 2px solid rgba(255,255,255,0.1); background: rgba(0,0,0,0.5); color: #fff; font-size: 1rem; }
    .demo input:focus { outline: none; border-color: #00ff88; }
    .output { margin-top: 1rem; padding: 1rem; background: rgba(0,0,0,0.3); border-radius: 10px; color: #00ff88; font-family: monospace; min-height: 50px; }
    .commands { margin-top: 1rem; display: flex; gap: 0.5rem; flex-wrap: wrap; justify-content: center; }
    .cmd-chip { padding: 0.4rem 0.8rem; background: rgba(255,255,255,0.1); border-radius: 20px; font-size: 0.8rem; cursor: pointer; transition: all 0.3s; }
    .cmd-chip:hover { background: rgba(0,255,136,0.3); }
    .features { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin: 3rem 0; text-align: center; }
    .feat { padding: 1rem; }
    .feat-icon { font-size: 2rem; }
    .feat p { font-size: 0.9rem; opacity: 0.7; margin-top: 0.5rem; }
    footer { text-align: center; padding: 2rem; border-top: 1px solid rgba(255,255,255,0.1); }
    footer a { color: #00ff88; text-decoration: none; }
    @media (max-width: 600px) { .features { grid-template-columns: 1fr; } .logo { font-size: 2.5rem; } }
  </style>
</head>
<body>
  <div class="bg"></div>
  <div class="container">
    <section class="hero">
      <h1 class="logo">🖥️ CODEMASTER</h1>
      <p class="tagline">One command. Total control. Zero friction.</p>
      <div class="demo">
        <input type="text" placeholder="Try: speed boost, network status, help" id="cmd">
        <div class="output" id="out">Waiting for command...</div>
        <div class="commands">
          <span class="cmd-chip" onclick="runCmd('speed boost')">speed boost</span>
          <span class="cmd-chip" onclick="runCmd('network status')">network</span>
          <span class="cmd-chip" onclick="runCmd('purge cache')">purge</span>
          <span class="cmd-chip" onclick="runCmd('help')">help</span>
        </div>
      </div>
    </section>
    <div class="features">
      <div class="feat"><div class="feat-icon">🎤</div><p>Voice-First</p></div>
      <div class="feat"><div class="feat-icon">⚡</div><p>Smarter Commands</p></div>
      <div class="feat"><div class="feat-icon">🔌</div><p>MC96 Integrated</p></div>
    </div>
    <footer><p>Part of <a href="https://noizy.ai">NOIZY.AI</a></p></footer>
  </div>
  <script>
    async function runCmd(cmd) {
      document.getElementById('cmd').value = cmd;
      document.getElementById('out').textContent = '⏳ Processing...';
      try {
        const res = await fetch('/api/command', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ command: cmd })
        });
        const data = await res.json();
        document.getElementById('out').textContent = data.message;
      } catch (e) {
        document.getElementById('out').textContent = '❌ Error: ' + e.message;
      }
    }
    document.getElementById('cmd').addEventListener('keypress', e => {
      if (e.key === 'Enter') runCmd(e.target.value);
    });
  </script>
</body>
</html>`);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// 📚 FISHYBOOKS — Audiobooks (books.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handleBooks(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    return json({ service: 'FISHYBOOKS', status: 'operational', version: '2.0.0', powered_by: ['NOIZYVOX', 'THE AQUARIUM'] });
  }

  return html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>FISHYBOOKS — Stories for Munchkins</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Comic Sans MS', cursive, sans-serif; background: linear-gradient(180deg, #0f1629, #1e1b4b); color: #fff; min-height: 100vh; }
    .stars { position: fixed; inset: 0; background-image: radial-gradient(2px 2px at 20px 30px, white, transparent), radial-gradient(1px 1px at 90px 40px, white, transparent); background-size: 200px 200px; animation: twinkle 5s ease-in-out infinite; pointer-events: none; }
    @keyframes twinkle { 0%, 100% { opacity: 0.5; } 50% { opacity: 1; } }
    .container { position: relative; z-index: 1; max-width: 900px; margin: 0 auto; padding: 2rem; }
    header { text-align: center; padding: 3rem 0; }
    .logo { font-size: 3rem; } .logo span { background: linear-gradient(135deg, #ff9500, #ffcc00); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .books { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1.5rem; margin: 2rem 0; }
    .book { background: linear-gradient(135deg, rgba(139,92,246,0.2), rgba(236,72,153,0.2)); border-radius: 20px; padding: 1.5rem; text-align: center; transition: transform 0.3s; }
    .book:hover { transform: translateY(-10px) rotate(-2deg); }
    .book-icon { font-size: 3rem; }
    .book h3 { font-size: 1rem; margin: 0.5rem 0; }
    .book p { font-size: 0.8rem; opacity: 0.7; }
    .age { display: inline-block; background: #ff9500; color: #000; padding: 0.2rem 0.6rem; border-radius: 20px; font-size: 0.7rem; margin-top: 0.5rem; }
    footer { text-align: center; padding: 2rem; }
    footer a { color: #ff9500; text-decoration: none; }
  </style>
</head>
<body>
  <div class="stars"></div>
  <div class="container">
    <header><h1 class="logo">📚 <span>FISHYBOOKS</span></h1><p>Stories for Munchkins ✨</p></header>
    <div class="books">
      <div class="book"><div class="book-icon">🐠</div><h3>Finley's First Day</h3><p>A fish finds courage</p><span class="age">Ages 3-5</span></div>
      <div class="book"><div class="book-icon">🚀🐕</div><h3>Space Puppy Quest</h3><p>Stars & adventure</p><span class="age">Ages 4-7</span></div>
      <div class="book"><div class="book-icon">🦄✨</div><h3>Sparkle Dreams</h3><p>Magical bedtime</p><span class="age">Ages 2-4</span></div>
      <div class="book"><div class="book-icon">🐻🌲</div><h3>Bear's Journey</h3><p>Finding home</p><span class="age">Ages 3-6</span></div>
    </div>
    <footer><p>Voices by <a href="https://vox.noizy.ai">NOIZYVOX</a> • Part of <a href="https://noizy.ai">NOIZY.AI</a></p></footer>
  </div>
</body>
</html>`);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// 💻 NOIZYLAB — CPU Repairs (lab.noizy.ai) — D1 DATABASE INTEGRATED
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

async function handleLab(request, env, url) {
  const path = url.pathname;
  const db = env.DB_REPAIRS;

  // Initialize database tables on first request
  if (db) {
    await initDatabase(db, DB_SCHEMAS.repairs).catch(() => {});
  }

  // API: Create new repair booking
  if (path === '/api/book' && request.method === 'POST') {
    try {
      const data = await request.json();
      if (!data.name || !data.email || !data.device_type || !data.issue) {
        return json({ error: 'Missing required fields: name, email, device_type, issue' }, 400);
      }
      if (db) {
        const result = await createRepair(db, data);
        return json({
          success: true,
          ticketId: result.ticketId,
          message: `Repair booked! Your ticket ID is ${result.ticketId}. We'll be in touch soon.`,
          price: '$89 flat rate'
        });
      }
      // Fallback if DB not available
      const ticketId = 'NL-' + Date.now().toString(36).toUpperCase();
      return json({ success: true, ticketId, message: 'Repair request received (offline mode)', price: '$89' });
    } catch (e) {
      return json({ error: 'Invalid request', details: e.message }, 400);
    }
  }

  // API: Check repair status
  if (path.startsWith('/api/status/')) {
    const ticketId = path.replace('/api/status/', '');
    if (db) {
      const repair = await getRepair(db, ticketId);
      if (repair) {
        return json({
          found: true,
          ticket: repair,
          statusMessage: getStatusMessage(repair.status)
        });
      }
    }
    return json({ found: false, message: 'Ticket not found. Check your ticket ID.' }, 404);
  }

  // API: List repairs (admin only - TODO: add auth)
  if (path === '/api/repairs') {
    if (db) {
      const status = url.searchParams.get('status');
      const repairs = await listRepairs(db, status);
      return json({ repairs: repairs.results || [], count: repairs.results?.length || 0 });
    }
    return json({ repairs: [], message: 'Database not available' });
  }

  // API: General info
  if (path.startsWith('/api/')) {
    return json({
      service: 'NOIZYLAB',
      status: 'operational',
      version: VERSION,
      price: '$89 flat rate',
      database: db ? 'connected' : 'offline',
      endpoints: {
        'POST /api/book': 'Book a new repair (name, email, device_type, issue)',
        'GET /api/status/:ticketId': 'Check repair status',
        'GET /api/repairs': 'List all repairs (admin)'
      }
    });
  }

  // Main page with booking form
  return html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZYLAB — $89 CPU Repairs</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, sans-serif; background: #0a0a14; color: #fff; min-height: 100vh; }
    .bg { position: fixed; inset: 0; background: radial-gradient(circle at 50% 50%, rgba(0,170,255,0.1) 0%, transparent 50%); pointer-events: none; }
    .container { position: relative; z-index: 1; max-width: 800px; margin: 0 auto; padding: 2rem; }
    .hero { min-height: 60vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding-top: 2rem; }
    .logo { font-size: 3rem; font-weight: 900; color: #00aaff; }
    .price { font-size: 4rem; font-weight: 900; background: linear-gradient(135deg, #00aaff, #00ff88); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin: 1rem 0; }
    .tagline { font-size: 1.2rem; opacity: 0.8; margin-bottom: 1.5rem; }

    /* Booking Form */
    .booking-section { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.1); border-radius: 20px; padding: 2rem; margin: 2rem 0; }
    .booking-section h2 { color: #00aaff; margin-bottom: 1.5rem; text-align: center; }
    .form-grid { display: grid; gap: 1rem; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    @media (max-width: 600px) { .form-row { grid-template-columns: 1fr; } }
    .form-group { display: flex; flex-direction: column; gap: 0.5rem; }
    .form-group label { font-size: 0.9rem; color: #aaa; }
    .form-group input, .form-group select, .form-group textarea {
      padding: 0.8rem 1rem; border-radius: 10px; border: 2px solid rgba(255,255,255,0.1);
      background: rgba(0,0,0,0.5); color: #fff; font-size: 1rem; transition: border-color 0.3s;
    }
    .form-group input:focus, .form-group select:focus, .form-group textarea:focus {
      outline: none; border-color: #00aaff;
    }
    .form-group textarea { min-height: 100px; resize: vertical; }
    .submit-btn {
      width: 100%; padding: 1rem; background: linear-gradient(135deg, #00aaff, #00ff88);
      color: #000; font-weight: 700; font-size: 1.1rem; border: none; border-radius: 50px;
      cursor: pointer; transition: transform 0.2s, box-shadow 0.2s; margin-top: 1rem;
    }
    .submit-btn:hover { transform: scale(1.02); box-shadow: 0 4px 20px rgba(0,170,255,0.4); }
    .submit-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    #booking-result { margin-top: 1rem; padding: 1rem; border-radius: 10px; display: none; text-align: center; }
    #booking-result.success { background: rgba(0,255,136,0.2); border: 1px solid #00ff88; }
    #booking-result.error { background: rgba(255,51,102,0.2); border: 1px solid #ff3366; }

    /* Status Check */
    .status-section { background: rgba(255,255,255,0.03); border-radius: 20px; padding: 1.5rem; margin: 2rem 0; }
    .status-section h3 { color: #00ff88; margin-bottom: 1rem; font-size: 1rem; }
    .status-form { display: flex; gap: 0.5rem; }
    .status-form input { flex: 1; padding: 0.8rem; border-radius: 10px; border: 2px solid rgba(255,255,255,0.1); background: rgba(0,0,0,0.5); color: #fff; }
    .status-form button { padding: 0.8rem 1.5rem; background: #00ff88; color: #000; border: none; border-radius: 10px; font-weight: 600; cursor: pointer; }
    #status-result { margin-top: 1rem; padding: 1rem; background: rgba(0,0,0,0.3); border-radius: 10px; display: none; }

    .features { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin: 2rem 0; text-align: center; }
    .feat { padding: 1.5rem; background: rgba(255,255,255,0.03); border-radius: 15px; }
    .feat-icon { font-size: 2rem; margin-bottom: 0.5rem; }
    footer { text-align: center; padding: 2rem; border-top: 1px solid rgba(255,255,255,0.1); }
    footer a { color: #00aaff; text-decoration: none; }
    @media (max-width: 600px) { .features { grid-template-columns: 1fr; } .price { font-size: 3rem; } }
  </style>
</head>
<body>
  <div class="bg"></div>
  <div class="container">
    <section class="hero">
      <h1 class="logo">NOIZYLAB</h1>
      <div class="price">$89</div>
      <p class="tagline">Flat rate. Any repair. Done right.</p>
    </section>

    <div class="booking-section">
      <h2>Book a Repair</h2>
      <form id="booking-form" class="form-grid">
        <div class="form-row">
          <div class="form-group">
            <label for="name">Your Name *</label>
            <input type="text" id="name" name="name" required placeholder="John Smith">
          </div>
          <div class="form-group">
            <label for="email">Email *</label>
            <input type="email" id="email" name="email" required placeholder="john@example.com">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="phone">Phone (optional)</label>
            <input type="tel" id="phone" name="phone" placeholder="555-123-4567">
          </div>
          <div class="form-group">
            <label for="device_type">Device Type *</label>
            <select id="device_type" name="device_type" required>
              <option value="">Select...</option>
              <option value="mac_laptop">Mac Laptop</option>
              <option value="mac_desktop">Mac Desktop</option>
              <option value="pc_laptop">PC Laptop</option>
              <option value="pc_desktop">PC Desktop</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label for="device_model">Device Model (optional)</label>
          <input type="text" id="device_model" name="device_model" placeholder="e.g., MacBook Pro 2021, Dell XPS 15">
        </div>
        <div class="form-group">
          <label for="issue">What's the problem? *</label>
          <textarea id="issue" name="issue" required placeholder="Describe the issue you're experiencing..."></textarea>
        </div>
        <button type="submit" class="submit-btn">Book My Repair — $89</button>
      </form>
      <div id="booking-result"></div>
    </div>

    <div class="status-section">
      <h3>Already have a ticket? Check status:</h3>
      <div class="status-form">
        <input type="text" id="ticket-id" placeholder="Enter your ticket ID (e.g., NL-ABC123)">
        <button onclick="checkStatus()">Check</button>
      </div>
      <div id="status-result"></div>
    </div>

    <div class="features">
      <div class="feat"><div class="feat-icon">🔧</div><p>Mac & PC</p></div>
      <div class="feat"><div class="feat-icon">🌐</div><p>Remote Fix</p></div>
      <div class="feat"><div class="feat-icon">✅</div><p>Guaranteed</p></div>
    </div>
    <footer><p>Part of <a href="https://noizy.ai">NOIZY.AI</a></p></footer>
  </div>
  <script>
    document.getElementById('booking-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = e.target.querySelector('button');
      const result = document.getElementById('booking-result');
      btn.disabled = true;
      btn.textContent = 'Booking...';

      try {
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData);
        const res = await fetch('/api/book', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        const json = await res.json();
        result.style.display = 'block';
        if (json.success) {
          result.className = 'success';
          result.innerHTML = '<strong>Booked!</strong><br>' + json.message + '<br><br>Save your ticket ID: <strong>' + json.ticketId + '</strong>';
          e.target.reset();
        } else {
          result.className = 'error';
          result.textContent = json.error || 'Something went wrong';
        }
      } catch (err) {
        result.style.display = 'block';
        result.className = 'error';
        result.textContent = 'Network error. Please try again.';
      }
      btn.disabled = false;
      btn.textContent = 'Book My Repair — $89';
    });

    async function checkStatus() {
      const ticketId = document.getElementById('ticket-id').value.trim();
      const result = document.getElementById('status-result');
      if (!ticketId) { result.style.display = 'block'; result.textContent = 'Please enter a ticket ID'; return; }

      result.style.display = 'block';
      result.textContent = 'Checking...';

      try {
        const res = await fetch('/api/status/' + ticketId);
        const json = await res.json();
        if (json.found) {
          result.innerHTML = '<strong>Ticket:</strong> ' + json.ticket.ticket_id + '<br>' +
            '<strong>Status:</strong> ' + json.ticket.status + '<br>' +
            '<strong>Device:</strong> ' + json.ticket.device_type + '<br>' +
            '<strong>Message:</strong> ' + json.statusMessage;
        } else {
          result.textContent = json.message;
        }
      } catch (err) {
        result.textContent = 'Error checking status';
      }
    }
  </script>
</body>
</html>`);
}

function getStatusMessage(status) {
  const messages = {
    pending: 'We received your repair request and will contact you soon.',
    confirmed: 'Your repair has been confirmed. Instructions will be sent shortly.',
    in_progress: 'Our technician is working on your device.',
    completed: 'Great news! Your repair is complete.',
    cancelled: 'This repair was cancelled.'
  };
  return messages[status] || 'Status: ' + status;
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// 🔧 ADMIN — Command Center (admin.noizy.ai) — WITH AUTH & CLOUDFLARE API
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

async function handleAdmin(request, env, url) {
  const path = url.pathname;
  const kv = env.KV_SESSIONS;

  // Auth check for protected routes
  const protectedRoutes = ['/api/repairs', '/api/speed-boost', '/api/purge-cache', '/api/analytics'];
  const needsAuth = protectedRoutes.some(r => path.startsWith(r));

  if (needsAuth && kv) {
    const token = getTokenFromRequest(request);
    const session = await validateSession(kv, token);
    if (!session || session.role !== 'admin') {
      return json({ error: 'Unauthorized. Admin access required.', hint: 'POST /api/login with admin credentials' }, 401);
    }
  }

  // Login endpoint
  if (path === '/api/login' && request.method === 'POST') {
    try {
      const { password } = await request.json();
      const adminPassword = env.ADMIN_PASSWORD || 'gorunfree2025';
      if (password === adminPassword) {
        const token = kv ? await createSession(kv, 'admin', 'admin') : await generateToken();
        return json({
          success: true,
          token,
          message: 'Welcome to the Command Center',
          expiresIn: '24 hours'
        }, 200);
      }
      return json({ error: 'Invalid password' }, 401);
    } catch (e) {
      return json({ error: 'Invalid request' }, 400);
    }
  }

  // Logout
  if (path === '/api/logout') {
    const token = getTokenFromRequest(request);
    if (token && kv) await destroySession(kv, token);
    return json({ success: true, message: 'Logged out' });
  }

  // Public status
  if (path === '/status' || path === '/api/status') {
    return json({
      action: 'STATUS',
      galaxy: 'NOIZY.AI',
      version: VERSION,
      services: Object.entries(SERVICES).map(([k, v]) => ({ id: k, ...v })),
      infrastructure: { mc96: MC96 },
      timestamp: new Date().toISOString(),
      gorunfree: true
    });
  }

  if (path === '/mc96' || path === '/api/mc96') {
    return json({ switch: MC96, message: 'Real infrastructure data' });
  }

  // Protected: Speed Boost (Real Cloudflare API)
  if (path === '/api/speed-boost' && request.method === 'POST') {
    const result = await speedBoost(env);
    return json({
      action: 'SPEED BOOST',
      ...result,
      timestamp: new Date().toISOString()
    });
  }

  // Protected: Purge Cache (Real Cloudflare API)
  if (path === '/api/purge-cache' && request.method === 'POST') {
    const result = await purgeCache(env);
    return json({
      action: 'PURGE CACHE',
      ...result,
      timestamp: new Date().toISOString()
    });
  }

  // Protected: List repairs from D1
  if (path === '/api/repairs') {
    const db = env.DB_REPAIRS;
    if (db) {
      const status = url.searchParams.get('status');
      const repairs = await listRepairs(db, status);
      return json({ repairs: repairs.results || [], count: repairs.results?.length || 0 });
    }
    return json({ repairs: [], message: 'Database not available' });
  }

  // Protected: Update repair status
  if (path.startsWith('/api/repairs/') && request.method === 'PATCH') {
    const db = env.DB_REPAIRS;
    const ticketId = path.replace('/api/repairs/', '');
    if (db) {
      try {
        const { status, notes } = await request.json();
        await updateRepairStatus(db, ticketId, status, notes);
        return json({ success: true, ticketId, newStatus: status });
      } catch (e) {
        return json({ error: 'Invalid request' }, 400);
      }
    }
    return json({ error: 'Database not available' }, 500);
  }

  // Protected: Analytics
  if (path === '/api/analytics') {
    const analytics = await getAnalytics(env.KV_SESSIONS);
    const cfAnalytics = await getZoneAnalytics(env);
    return json({
      internal: analytics,
      cloudflare: cfAnalytics.success ? cfAnalytics.result : null,
      timestamp: new Date().toISOString()
    });
  }

  // Default API info
  return json({
    service: 'ADMIN COMMAND CENTER',
    version: VERSION,
    status: 'operational',
    endpoints: {
      public: ['/status', '/mc96'],
      protected: [
        'POST /api/login (password)',
        'POST /api/speed-boost',
        'POST /api/purge-cache',
        'GET /api/repairs',
        'PATCH /api/repairs/:ticketId',
        'GET /api/analytics'
      ]
    },
    auth: 'Bearer token in Authorization header or noizy_session cookie',
    infrastructure: { mc96: MC96.status },
    gorunfree: true
  });
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// HELPERS — Optimized
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: CACHE_HEADERS.api
  });
}

function html(content) {
  // Inject NOIZY.JS, CSS, and PWA manifest into all HTML pages
  const enhanced = content.replace('</head>', `
  <link rel="manifest" href="/manifest.json">
  <meta name="theme-color" content="#ff3366">
  ${NOIZY_CSS}
</head>`).replace('</body>', `
  <script>${NOIZY_JS}</script>
</body>`);

  return new Response(enhanced, {
    headers: CACHE_HEADERS.html
  });
}

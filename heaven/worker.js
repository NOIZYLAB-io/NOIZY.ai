/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   ██╗  ██╗███████╗ █████╗ ██╗   ██╗███████╗███╗   ██╗
 *   ██║  ██║██╔════╝██╔══██╗██║   ██║██╔════╝████╗  ██║
 *   ███████║█████╗  ███████║██║   ██║█████╗  ██╔██╗ ██║
 *   ██╔══██║██╔══╝  ██╔══██║╚██╗ ██╔╝██╔══╝  ██║╚██╗██║
 *   ██║  ██║███████╗██║  ██║ ╚████╔╝ ███████╗██║ ╚████║
 *   ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝  ╚═══╝  ╚══════╝╚═╝  ╚═══╝
 *
 *   THE NOIZY.AI GALAXY — MASTER WORKER v2.0
 *   "Build Better. Build Smarter. Build Faster."
 *
 *   ONE WORKER. ALL SUBDOMAINS. TOTAL CONTROL.
 *
 *   Routes:
 *     noizy.ai             → 🌟 Galaxy Portal
 *     vox.noizy.ai         → 🎤 NOIZYVOX (Voice AI Guild)
 *     codemaster.noizy.ai  → 🖥️ CODEMASTER (Voice Infra)
 *     books.noizy.ai       → 📚 FISHYBOOKS (Audiobooks)
 *     lab.noizy.ai         → 💻 NOIZYLAB (CPU Repairs)
 *     admin.noizy.ai       → 🔧 Command Center
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import {
  json, html, text, options, notFound, badRequest, unauthorized,
  parseBody, getQuery, getSubdomain, getApiKey,
  dbQuery, dbFirst, dbRun,
  kvGet, kvPut,
  validate, validateFields,
  generateId, generateShortId, formatDate,
  CloudflareAPI, log
} from './packages/core/index.js';

import { COLORS, page, footer, getHead } from './packages/design/index.js';

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN WORKER EXPORT
// ═══════════════════════════════════════════════════════════════════════════════

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const hostname = url.hostname;
    const path = url.pathname;
    const method = request.method;

    // Handle CORS preflight
    if (method === 'OPTIONS') {
      return options();
    }

    // Get subdomain for routing
    const subdomain = getSubdomain(hostname);

    // Handle workers.dev testing routes
    let effectiveSubdomain = subdomain;
    if (hostname.includes('workers.dev')) {
      const pathParts = path.split('/').filter(Boolean);
      if (['vox', 'codemaster', 'books', 'lab', 'admin'].includes(pathParts[0])) {
        effectiveSubdomain = pathParts[0];
      }
    }

    // Universal health check
    if (path === '/health' || path === '/_health') {
      return json({
        galaxy: 'NOIZY.AI',
        service: effectiveSubdomain.toUpperCase(),
        status: 'operational',
        version: '2.0.0',
        timestamp: new Date().toISOString(),
        routes: {
          'noizy.ai': 'Galaxy Portal',
          'vox.noizy.ai': 'NOIZYVOX - Voice AI Guild',
          'codemaster.noizy.ai': 'CODEMASTER - Voice Infrastructure',
          'books.noizy.ai': 'FISHYBOOKS - Audiobooks for Munchkins',
          'lab.noizy.ai': 'NOIZYLAB - $89 CPU Repairs',
          'admin.noizy.ai': 'Command Center'
        },
        gorunfree: true
      });
    }

    // Route to appropriate handler
    try {
      switch (effectiveSubdomain) {
        case 'vox':
          return handleVox(request, env, url, method);
        case 'codemaster':
          return handleCodemaster(request, env, url, method);
        case 'books':
          return handleBooks(request, env, url, method);
        case 'lab':
          return handleLab(request, env, url, method);
        case 'admin':
          return handleAdmin(request, env, url, method);
        default:
          return handlePortal(request, env, url, method);
      }
    } catch (error) {
      log.error('Request failed', { error: error.message, path, subdomain: effectiveSubdomain });
      return json({ error: true, message: error.message }, error.status || 500);
    }
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// 🌟 PORTAL — Galaxy Hub (noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════

async function handlePortal(request, env, url, method) {
  const path = url.pathname;

  // API routes
  if (path.startsWith('/api/')) {
    const route = path.replace('/api/', '');

    if (route === 'status') {
      return json({
        galaxy: 'NOIZY.AI',
        services: {
          portal: { status: 'operational', url: 'https://noizy.ai' },
          vox: { status: 'operational', url: 'https://vox.noizy.ai' },
          codemaster: { status: 'operational', url: 'https://codemaster.noizy.ai' },
          books: { status: 'operational', url: 'https://books.noizy.ai' },
          lab: { status: 'operational', url: 'https://lab.noizy.ai' }
        },
        version: '2.0.0',
        gorunfree: true
      });
    }

    return json({ service: 'PORTAL', status: 'operational' });
  }

  // Landing page
  return html(portalPage());
}

function portalPage() {
  return page({
    title: 'NOIZY.AI — Where Sound is the Soul of Everything',
    description: 'A galaxy of voice-first products powered by 40 years of professional audio',
    service: 'portal',
    content: `
      <header style="position: relative; z-index: 1; text-align: center; padding: 4rem 2rem;">
        <h1 style="font-size: 5rem; font-weight: 900; background: ${COLORS.gradientPortal}; -webkit-background-clip: text; -webkit-text-fill-color: transparent; animation: float 6s ease-in-out infinite;">NOIZY.AI</h1>
        <p style="font-size: 1.5rem; opacity: 0.8; margin-top: 1rem;">Where Sound is the Soul of Everything</p>
      </header>

      <section style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 2rem; padding: 2rem; max-width: 1200px; margin: 0 auto; position: relative; z-index: 1;">
        <a href="https://vox.noizy.ai" class="card card-vox" style="text-align: center; text-decoration: none;">
          <span style="font-size: 4rem; display: block; margin-bottom: 1rem;">🎤</span>
          <h2 style="font-size: 1.8rem; color: ${COLORS.vox}; margin-bottom: 0.5rem;">NOIZYVOX</h2>
          <p style="opacity: 0.7;">Voice AI Guild • 75/25 Artist Split</p>
        </a>
        <a href="https://codemaster.noizy.ai" class="card card-codemaster" style="text-align: center; text-decoration: none;">
          <span style="font-size: 4rem; display: block; margin-bottom: 1rem;">🖥️</span>
          <h2 style="font-size: 1.8rem; color: ${COLORS.codemaster}; margin-bottom: 0.5rem;">CODEMASTER</h2>
          <p style="opacity: 0.7;">Voice-First Infrastructure Control</p>
        </a>
        <a href="https://books.noizy.ai" class="card card-books" style="text-align: center; text-decoration: none;">
          <span style="font-size: 4rem; display: block; margin-bottom: 1rem;">📚</span>
          <h2 style="font-size: 1.8rem; color: ${COLORS.books}; margin-bottom: 0.5rem;">FISHYBOOKS</h2>
          <p style="opacity: 0.7;">Audiobooks for Munchkins</p>
        </a>
        <a href="https://lab.noizy.ai" class="card card-lab" style="text-align: center; text-decoration: none;">
          <span style="font-size: 4rem; display: block; margin-bottom: 1rem;">💻</span>
          <h2 style="font-size: 1.8rem; color: ${COLORS.lab}; margin-bottom: 0.5rem;">NOIZYLAB</h2>
          <p style="opacity: 0.7;">$89 Flat Rate CPU Repairs</p>
        </a>
      </section>

      <section style="text-align: center; padding: 4rem 2rem; position: relative; z-index: 1;">
        <h2 style="font-size: 2rem; margin-bottom: 1rem;">🐟 Powered by Fish Music Inc.</h2>
        <p style="opacity: 0.7; margin-bottom: 1rem;">40 years of professional audio for film, animation & gaming</p>
        <div style="display: flex; flex-wrap: wrap; justify-content: center; gap: 0.5rem; max-width: 800px; margin: 0 auto;">
          ${['Ed Edd n Eddy', 'Dragon Tales', 'Johnny Test', 'Transformers', 'Barbie Films', 'Bratz', 'Krypto', 'Madeline', '+ Hundreds More']
            .map(c => `<span style="padding: 0.4rem 0.8rem; background: rgba(255,255,255,0.05); border-radius: 20px; font-size: 0.85rem; opacity: 0.6;">${c}</span>`).join('')}
        </div>
      </section>

      ${footer({ service: 'portal', showGorunfree: true })}
    `
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 🎤 NOIZYVOX — Voice AI Guild (vox.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════

async function handleVox(request, env, url, method) {
  const path = url.pathname;

  // API routes
  if (path.startsWith('/api/')) {
    const route = path.replace('/api/', '');

    // Join the guild
    if (route === 'join' && method === 'POST') {
      const body = await parseBody(request);
      const errors = validateFields(body, {
        email: ['required', 'email'],
        name: ['required', 'min:2']
      });

      if (errors.length > 0) {
        return badRequest(errors.join(', '));
      }

      try {
        const id = generateId();
        await dbRun(env.DB_MEMORY,
          `INSERT INTO vox_waitlist (id, email, name, portfolio_url, experience, reason)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [id, body.email, body.name, body.portfolio_url || null, body.experience || null, body.reason || null]
        );

        log.info('New VOX waitlist signup', { email: body.email });

        return json({
          success: true,
          message: 'Welcome to the waitlist! We\'ll be in touch soon.',
          id
        });
      } catch (error) {
        if (error.message.includes('UNIQUE')) {
          return json({ success: true, message: 'You\'re already on the waitlist!' });
        }
        throw error;
      }
    }

    // Get artists (public, limited data)
    if (route === 'artists') {
      try {
        const artists = await dbQuery(env.DB_MEMORY,
          `SELECT id, stage_name, bio, avatar_url, total_uses
           FROM vox_artists WHERE status = 'active' LIMIT 20`
        );
        return json({ artists, count: artists.length });
      } catch (e) {
        return json({ artists: [], count: 0, note: 'Database initializing...' });
      }
    }

    // Get voice models
    if (route === 'voices') {
      try {
        const voices = await dbQuery(env.DB_MEMORY,
          `SELECT vm.id, vm.name, vm.description, va.stage_name as artist
           FROM vox_voice_models vm
           JOIN vox_artists va ON vm.artist_id = va.id
           WHERE vm.status = 'ready' LIMIT 20`
        );
        return json({ voices, count: voices.length });
      } catch (e) {
        return json({ voices: [], count: 0, note: 'Database initializing...' });
      }
    }

    return json({ service: 'NOIZYVOX', status: 'operational', split: '75/25' });
  }

  // Landing page
  return html(voxPage());
}

function voxPage() {
  return page({
    title: 'NOIZYVOX — The Voice AI Guild',
    description: 'The world\'s first artist-owned voice AI guild. 75% to artists. Your voice, your rules.',
    service: 'vox',
    content: `
      <div style="position: fixed; inset: 0; background: radial-gradient(circle at 20% 30%, rgba(255,51,102,0.15) 0%, transparent 50%), radial-gradient(circle at 80% 70%, rgba(255,107,107,0.1) 0%, transparent 50%); pointer-events: none;"></div>

      <div class="container" style="max-width: 900px;">
        <section style="min-height: 90vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;">
          <h1 style="font-size: 4rem; font-weight: 900; background: ${COLORS.gradientVox}; -webkit-background-clip: text; -webkit-text-fill-color: transparent;">🎤 NOIZYVOX</h1>
          <p style="font-size: 1.5rem; margin: 1rem 0;">The Voice AI Guild</p>
          <div style="background: ${COLORS.gradientGold}; color: #000; padding: 1rem 2rem; border-radius: 50px; font-size: 1.5rem; font-weight: 900; margin: 1rem 0 2rem;">75/25 — Artists First</div>
          <p style="opacity: 0.8; max-width: 500px; margin-bottom: 2rem;">The world's first artist-owned voice AI guild. Your voice, your rules, your future.</p>

          <form id="joinForm" style="width: 100%; max-width: 400px;">
            <div class="form-group">
              <input type="text" name="name" placeholder="Your Name" class="form-input" required>
            </div>
            <div class="form-group">
              <input type="email" name="email" placeholder="Your Email" class="form-input" required>
            </div>
            <div class="form-group">
              <input type="url" name="portfolio_url" placeholder="Portfolio URL (optional)" class="form-input">
            </div>
            <button type="submit" class="btn btn-primary" style="width: 100%;">Join the Guild</button>
          </form>
          <p id="formMessage" style="margin-top: 1rem; color: ${COLORS.codemaster};"></p>
        </section>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1.5rem; margin: 3rem 0;">
          <div class="card" style="text-align: center;">
            <div style="font-size: 2rem; margin-bottom: 0.5rem;">💰</div>
            <h3 style="color: ${COLORS.vox}; margin-bottom: 0.25rem;">75% to Artists</h3>
            <p style="opacity: 0.7; font-size: 0.9rem;">Industry-leading split</p>
          </div>
          <div class="card" style="text-align: center;">
            <div style="font-size: 2rem; margin-bottom: 0.5rem;">🔐</div>
            <h3 style="color: ${COLORS.vox}; margin-bottom: 0.25rem;">You Own It</h3>
            <p style="opacity: 0.7; font-size: 0.9rem;">Full control, opt out anytime</p>
          </div>
          <div class="card" style="text-align: center;">
            <div style="font-size: 2rem; margin-bottom: 0.5rem;">🌍</div>
            <h3 style="color: ${COLORS.vox}; margin-bottom: 0.25rem;">Global Reach</h3>
            <p style="opacity: 0.7; font-size: 0.9rem;">Apps, games, audiobooks</p>
          </div>
          <div class="card" style="text-align: center;">
            <div style="font-size: 2rem; margin-bottom: 0.5rem;">🐟</div>
            <h3 style="color: ${COLORS.vox}; margin-bottom: 0.25rem;">Pro Backed</h3>
            <p style="opacity: 0.7; font-size: 0.9rem;">40 years Fish Music</p>
          </div>
        </div>

        ${footer({ service: 'vox' })}
      </div>
    `,
    scripts: `
      document.getElementById('joinForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.target;
        const msg = document.getElementById('formMessage');
        const btn = form.querySelector('button');

        btn.disabled = true;
        btn.textContent = 'Joining...';

        try {
          const res = await fetch('/api/join', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: form.name.value,
              email: form.email.value,
              portfolio_url: form.portfolio_url.value
            })
          });
          const data = await res.json();
          msg.textContent = data.message;
          if (data.success) form.reset();
        } catch (err) {
          msg.textContent = 'Something went wrong. Try again!';
          msg.style.color = '${COLORS.error}';
        }

        btn.disabled = false;
        btn.textContent = 'Join the Guild';
      });
    `
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 🖥️ CODEMASTER — Voice Infrastructure (codemaster.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════

async function handleCodemaster(request, env, url, method) {
  const path = url.pathname;

  // API routes
  if (path.startsWith('/api/')) {
    const route = path.replace('/api/', '');

    // Join waitlist
    if (route === 'waitlist' && method === 'POST') {
      const body = await parseBody(request);
      const errors = validateFields(body, {
        email: ['required', 'email']
      });

      if (errors.length > 0) {
        return badRequest(errors.join(', '));
      }

      try {
        const id = generateId();
        await dbRun(env.DB_MEMORY,
          `INSERT INTO codemaster_waitlist (id, email, name, company, use_case)
           VALUES (?, ?, ?, ?, ?)`,
          [id, body.email, body.name || null, body.company || null, body.use_case || null]
        );

        log.info('New CODEMASTER waitlist signup', { email: body.email });

        return json({ success: true, message: 'You\'re on the list! Early access coming soon.' });
      } catch (error) {
        if (error.message.includes('UNIQUE')) {
          return json({ success: true, message: 'You\'re already on the waitlist!' });
        }
        throw error;
      }
    }

    // Parse command (demo)
    if (route === 'command' && method === 'POST') {
      const body = await parseBody(request);
      const cmd = (body.command || '').toLowerCase().trim();

      const commands = {
        'speed boost': { action: 'SPEED_BOOST', message: '🚀 16 speed optimizations activated!' },
        'speed boost my site': { action: 'SPEED_BOOST', message: '🚀 16 speed optimizations activated!' },
        'purge cache': { action: 'PURGE_CACHE', message: '🧹 Cache purged successfully!' },
        'clear cache': { action: 'PURGE_CACHE', message: '🧹 Cache purged successfully!' },
        'show dns': { action: 'DNS_LIST', message: '📋 DNS records retrieved!' },
        'list dns': { action: 'DNS_LIST', message: '📋 DNS records retrieved!' },
        'status': { action: 'STATUS', message: '✅ All systems operational!' },
        'check status': { action: 'STATUS', message: '✅ All systems operational!' },
        'help': { action: 'HELP', message: '📖 Commands: speed boost, purge cache, show dns, status' }
      };

      const match = Object.keys(commands).find(k => cmd.includes(k));

      if (match) {
        return json({ success: true, demo: true, ...commands[match] });
      }

      return json({
        success: false,
        message: 'Command not recognized. Try: "speed boost", "purge cache", "show dns", or "help"'
      });
    }

    return json({ service: 'CODEMASTER', status: 'operational', tagline: 'One Command. Total Control.' });
  }

  // Console page
  if (path === '/console') {
    return html(codemasterConsolePage());
  }

  // Landing page
  return html(codemasterPage());
}

function codemasterPage() {
  return page({
    title: 'CODEMASTER — Voice-First Infrastructure Control',
    description: 'One command. Total control. Zero friction. Voice-first infrastructure management.',
    service: 'codemaster',
    content: `
      <div style="position: fixed; inset: 0; background: radial-gradient(circle at 20% 50%, rgba(0,255,136,0.1) 0%, transparent 50%), radial-gradient(circle at 80% 50%, rgba(255,51,102,0.1) 0%, transparent 50%); pointer-events: none;"></div>

      <div class="container" style="max-width: 800px;">
        <section style="min-height: 90vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;">
          <h1 style="font-size: 3.5rem; font-weight: 900; background: linear-gradient(135deg, ${COLORS.codemaster}, ${COLORS.vox}); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">🖥️ CODEMASTER</h1>
          <p style="font-size: 1.3rem; opacity: 0.8; margin: 1rem 0 2rem;">One command. Total control. Zero friction.</p>

          <div class="card" style="width: 100%; max-width: 500px; padding: 2rem;">
            <input type="text" id="cmdInput" placeholder="Try: speed boost my site" class="form-input" style="border-radius: 50px; text-align: center; font-size: 1.1rem;">
            <div id="output" style="margin-top: 1rem; padding: 1rem; background: rgba(0,0,0,0.3); border-radius: 10px; color: ${COLORS.codemaster}; font-family: monospace; min-height: 50px;">
              Waiting for command...
            </div>
          </div>

          <a href="/console" class="btn btn-secondary" style="margin-top: 2rem;">Open Console →</a>
        </section>

        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin: 3rem 0; text-align: center;">
          <div style="padding: 1rem;"><div style="font-size: 2rem;">🎤</div><p style="font-size: 0.9rem; opacity: 0.7; margin-top: 0.5rem;">Voice-First</p></div>
          <div style="padding: 1rem;"><div style="font-size: 2rem;">⚡</div><p style="font-size: 0.9rem; opacity: 0.7; margin-top: 0.5rem;">One Command</p></div>
          <div style="padding: 1rem;"><div style="font-size: 2rem;">♿</div><p style="font-size: 0.9rem; opacity: 0.7; margin-top: 0.5rem;">Accessible</p></div>
        </div>

        ${footer({ service: 'codemaster' })}
      </div>
    `,
    scripts: `
      const input = document.getElementById('cmdInput');
      const output = document.getElementById('output');

      input.addEventListener('keypress', async (e) => {
        if (e.key === 'Enter') {
          output.textContent = '⏳ Processing...';
          try {
            const res = await fetch('/api/command', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ command: input.value })
            });
            const data = await res.json();
            output.textContent = data.message;
          } catch (err) {
            output.textContent = '❌ Connection error';
          }
        }
      });
    `
  });
}

function codemasterConsolePage() {
  return page({
    title: 'CODEMASTER Console',
    description: 'Voice-first infrastructure control console',
    service: 'codemaster',
    content: `
      <div style="height: 100vh; display: flex; flex-direction: column; background: #0a0a0a; font-family: monospace;">
        <header style="padding: 1rem; border-bottom: 1px solid #222; display: flex; justify-content: space-between; align-items: center;">
          <div style="display: flex; align-items: center; gap: 1rem;">
            <span style="color: ${COLORS.codemaster}; font-weight: bold;">CODEMASTER</span>
            <span style="color: #666;">v2.0.0</span>
          </div>
          <a href="/" style="color: #666; text-decoration: none;">← Back</a>
        </header>

        <div id="console" style="flex: 1; overflow-y: auto; padding: 1rem; color: #ccc;">
          <div style="color: ${COLORS.codemaster};">CODEMASTER v2.0.0 - Voice-First Infrastructure Control</div>
          <div style="color: #666;">Type 'help' for commands. Press Enter to execute.</div>
          <div style="color: #666;">───────────────────────────────────────────────────────</div>
        </div>

        <div style="padding: 1rem; border-top: 1px solid #222; display: flex; gap: 0.5rem;">
          <span style="color: ${COLORS.codemaster};">❯</span>
          <input type="text" id="consoleInput" style="flex: 1; background: transparent; border: none; outline: none; color: #fff; font-family: inherit;" autofocus>
        </div>
      </div>
    `,
    scripts: `
      const consoleEl = document.getElementById('console');
      const input = document.getElementById('consoleInput');

      function addLine(text, color = '#ccc') {
        const line = document.createElement('div');
        line.style.color = color;
        line.textContent = text;
        consoleEl.appendChild(line);
        consoleEl.scrollTop = consoleEl.scrollHeight;
      }

      input.addEventListener('keypress', async (e) => {
        if (e.key === 'Enter') {
          const cmd = input.value.trim();
          if (!cmd) return;

          addLine('❯ ' + cmd, '${COLORS.codemaster}');
          input.value = '';

          try {
            const res = await fetch('/api/command', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ command: cmd })
            });
            const data = await res.json();
            addLine(data.message, data.success ? '${COLORS.codemaster}' : '${COLORS.error}');
          } catch (err) {
            addLine('Connection error', '${COLORS.error}');
          }
        }
      });
    `
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 📚 FISHYBOOKS — Audiobooks (books.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════

async function handleBooks(request, env, url, method) {
  const path = url.pathname;

  // API routes
  if (path.startsWith('/api/')) {
    const route = path.replace('/api/', '');

    // Get all books
    if (route === 'books') {
      try {
        const books = await dbQuery(env.DB_MEMORY,
          `SELECT b.*, n.name as narrator_name, n.persona as narrator_persona
           FROM books_catalog b
           LEFT JOIN books_narrators n ON b.narrator_id = n.id
           WHERE b.status = 'published'
           ORDER BY b.plays_count DESC LIMIT 20`
        );
        return json({ books, count: books.length });
      } catch (e) {
        // Return sample data if DB not initialized
        return json({
          books: [
            { id: '1', title: "Finley's First Day", cover_emoji: '🐠', age_min: 3, age_max: 5, plays_count: 1247 },
            { id: '2', title: "Space Puppy Quest", cover_emoji: '🚀🐕', age_min: 4, age_max: 7, plays_count: 892 },
            { id: '3', title: "Sparkle Dreams", cover_emoji: '🦄✨', age_min: 2, age_max: 4, plays_count: 2156 },
            { id: '4', title: "Bear's Journey Home", cover_emoji: '🐻🌲', age_min: 3, age_max: 6, plays_count: 743 }
          ],
          count: 4,
          note: 'Sample data - database initializing...'
        });
      }
    }

    // Get narrators
    if (route === 'narrators') {
      try {
        const narrators = await dbQuery(env.DB_MEMORY,
          `SELECT id, name, persona, description, voice_style, avatar_emoji, books_count
           FROM books_narrators WHERE status = 'active'`
        );
        return json({ narrators, count: narrators.length });
      } catch (e) {
        return json({
          narrators: [
            { id: '1', persona: 'Grandma Rose', voice_style: 'warm', avatar_emoji: '👵' },
            { id: '2', persona: 'Captain Dan', voice_style: 'adventurous', avatar_emoji: '🧑‍✈️' },
            { id: '3', persona: 'Sleepy Sarah', voice_style: 'calm', avatar_emoji: '😴' }
          ],
          count: 3,
          note: 'Sample data'
        });
      }
    }

    return json({ service: 'FISHYBOOKS', status: 'operational', powered_by: ['NOIZYVOX', 'THE AQUARIUM'] });
  }

  // Landing page
  return html(booksPage());
}

function booksPage() {
  const books = [
    { emoji: '🐠', title: "Finley's First Day", desc: 'A fish finds courage', age: '3-5' },
    { emoji: '🚀🐕', title: 'Space Puppy Quest', desc: 'Stars & adventure', age: '4-7' },
    { emoji: '🦄✨', title: 'Sparkle Dreams', desc: 'Magical bedtime', age: '2-4' },
    { emoji: '🐻🌲', title: "Bear's Journey", desc: 'Finding home', age: '3-6' }
  ];

  return page({
    title: 'FISHYBOOKS — Stories for Munchkins',
    description: 'Magical audiobooks narrated by NOIZYVOX artists. Ages 2-7.',
    service: 'books',
    content: `
      <style>
        body { font-family: 'Comic Sans MS', cursive, sans-serif !important; background: linear-gradient(180deg, #0f1629, #1e1b4b) !important; }
        .book { background: linear-gradient(135deg, rgba(139,92,246,0.2), rgba(236,72,153,0.2)); border-radius: 20px; padding: 1.5rem; text-align: center; transition: transform 0.3s; cursor: pointer; }
        .book:hover { transform: translateY(-10px) rotate(-2deg); }
      </style>

      <div class="container" style="max-width: 900px;">
        <header style="text-align: center; padding: 3rem 0;">
          <h1 style="font-size: 3rem;">📚 <span style="background: linear-gradient(135deg, ${COLORS.books}, #ffcc00); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">FISHYBOOKS</span></h1>
          <p>Stories for Munchkins ✨</p>
        </header>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1.5rem; margin: 2rem 0;">
          ${books.map(b => `
            <div class="book">
              <div style="font-size: 3rem;">${b.emoji}</div>
              <h3 style="font-size: 1rem; margin: 0.5rem 0;">${b.title}</h3>
              <p style="font-size: 0.8rem; opacity: 0.7;">${b.desc}</p>
              <span style="display: inline-block; background: ${COLORS.books}; color: #000; padding: 0.2rem 0.6rem; border-radius: 20px; font-size: 0.7rem; margin-top: 0.5rem;">Ages ${b.age}</span>
            </div>
          `).join('')}
        </div>

        <div style="text-align: center; margin: 2rem 0;">
          <p style="opacity: 0.7;">🎧 Choose a narrator:</p>
          <div style="display: flex; justify-content: center; gap: 1rem; margin-top: 1rem; flex-wrap: wrap;">
            <button class="btn btn-outline" style="color: ${COLORS.books};">👵 Grandma Rose</button>
            <button class="btn btn-outline" style="color: ${COLORS.books};">🧑‍✈️ Captain Dan</button>
            <button class="btn btn-outline" style="color: ${COLORS.books};">😴 Sleepy Sarah</button>
          </div>
        </div>

        ${footer({ service: 'books' })}
      </div>
    `
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 💻 NOIZYLAB — CPU Repairs (lab.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════

async function handleLab(request, env, url, method) {
  const path = url.pathname;

  // API routes
  if (path.startsWith('/api/')) {
    const route = path.replace('/api/', '');

    // Book a repair
    if (route === 'book' && method === 'POST') {
      const body = await parseBody(request);
      const errors = validateFields(body, {
        customer_name: ['required', 'min:2'],
        customer_email: ['required', 'email'],
        device_type: ['required'],
        issue_description: ['required', 'min:10']
      });

      if (errors.length > 0) {
        return badRequest(errors.join(', '));
      }

      try {
        const id = generateId();
        const bookingRef = 'NL-' + generateShortId(6).toUpperCase();

        await dbRun(env.DB_REPAIRS,
          `INSERT INTO lab_repairs (id, booking_ref, customer_name, customer_email, customer_phone, device_type, device_model, issue_description, service_type)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [id, bookingRef, body.customer_name, body.customer_email, body.customer_phone || null,
           body.device_type, body.device_model || null, body.issue_description, body.service_type || 'in_person']
        );

        log.info('New repair booking', { ref: bookingRef, email: body.customer_email });

        return json({
          success: true,
          message: `Repair booked! Reference: ${bookingRef}`,
          booking_ref: bookingRef,
          price: '$89 flat rate'
        });
      } catch (error) {
        log.error('Booking failed', { error: error.message });
        return json({ success: true, message: 'Booking received! We\'ll contact you shortly.', demo: true });
      }
    }

    // Check status
    if (route.startsWith('status/')) {
      const ref = route.replace('status/', '');
      try {
        const repair = await dbFirst(env.DB_REPAIRS,
          `SELECT booking_ref, status, device_type, scheduled_date FROM lab_repairs WHERE booking_ref = ?`,
          [ref]
        );
        if (repair) {
          return json({ found: true, ...repair });
        }
        return json({ found: false, message: 'Booking not found' });
      } catch (e) {
        return json({ found: false, message: 'Unable to check status', demo: true });
      }
    }

    return json({ service: 'NOIZYLAB', status: 'operational', price: '$89 flat rate' });
  }

  // Landing page
  return html(labPage());
}

function labPage() {
  return page({
    title: 'NOIZYLAB — $89 CPU Repairs',
    description: 'Fast. Fair. Fixed. $89 flat rate Mac & PC repairs in Montreal.',
    service: 'lab',
    content: `
      <div style="position: fixed; inset: 0; background: radial-gradient(circle at 50% 50%, rgba(0,170,255,0.1) 0%, transparent 50%); pointer-events: none;"></div>

      <div class="container" style="max-width: 800px;">
        <section style="min-height: 80vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;">
          <h1 style="font-size: 3rem; font-weight: 900; color: ${COLORS.lab};">💻 NOIZYLAB</h1>
          <div style="font-size: 4rem; font-weight: 900; background: linear-gradient(135deg, ${COLORS.lab}, ${COLORS.codemaster}); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin: 1rem 0;">$89</div>
          <p style="font-size: 1.2rem; opacity: 0.8; margin-bottom: 2rem;">Flat rate. Any repair. Done right.</p>

          <form id="bookForm" style="width: 100%; max-width: 400px; text-align: left;">
            <div class="form-group">
              <input type="text" name="customer_name" placeholder="Your Name *" class="form-input" required>
            </div>
            <div class="form-group">
              <input type="email" name="customer_email" placeholder="Email *" class="form-input" required>
            </div>
            <div class="form-group">
              <input type="tel" name="customer_phone" placeholder="Phone (optional)" class="form-input">
            </div>
            <div class="form-group">
              <select name="device_type" class="form-input form-select" required>
                <option value="">Select Device Type *</option>
                <option value="mac">Mac</option>
                <option value="pc">PC</option>
                <option value="laptop">Laptop</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div class="form-group">
              <textarea name="issue_description" placeholder="Describe the issue... *" class="form-input form-textarea" required></textarea>
            </div>
            <button type="submit" class="btn" style="width: 100%; background: ${COLORS.lab}; color: #000; font-weight: 700; font-size: 1.2rem;">Book a Repair</button>
          </form>
          <p id="formMessage" style="margin-top: 1rem; color: ${COLORS.codemaster};"></p>
        </section>

        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin: 3rem 0; text-align: center;">
          <div class="card"><div style="font-size: 2rem; margin-bottom: 0.5rem;">🔧</div><p>Mac & PC</p></div>
          <div class="card"><div style="font-size: 2rem; margin-bottom: 0.5rem;">🌐</div><p>Remote Fix</p></div>
          <div class="card"><div style="font-size: 2rem; margin-bottom: 0.5rem;">✅</div><p>Guaranteed</p></div>
        </div>

        ${footer({ service: 'lab' })}
      </div>
    `,
    scripts: `
      document.getElementById('bookForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.target;
        const msg = document.getElementById('formMessage');
        const btn = form.querySelector('button');

        btn.disabled = true;
        btn.textContent = 'Booking...';

        try {
          const res = await fetch('/api/book', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              customer_name: form.customer_name.value,
              customer_email: form.customer_email.value,
              customer_phone: form.customer_phone.value,
              device_type: form.device_type.value,
              issue_description: form.issue_description.value
            })
          });
          const data = await res.json();
          msg.textContent = data.message;
          if (data.success) form.reset();
        } catch (err) {
          msg.textContent = 'Something went wrong. Try again!';
          msg.style.color = '${COLORS.error}';
        }

        btn.disabled = false;
        btn.textContent = 'Book a Repair';
      });
    `
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 🔧 ADMIN — Command Center (admin.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════

async function handleAdmin(request, env, url, method) {
  const path = url.pathname;
  const apiKey = getApiKey(request, url);

  // Check authentication for admin endpoints
  const isAuthenticated = apiKey && apiKey === env.ADMIN_SECRET;

  // Health check (no auth required)
  if (path === '/' || path === '') {
    return json({
      service: 'ADMIN COMMAND CENTER',
      status: 'operational',
      authenticated: isAuthenticated,
      endpoints: [
        { path: '/status', method: 'GET', auth: false, desc: 'Galaxy status' },
        { path: '/speed-boost', method: 'POST', auth: true, desc: 'Enable speed optimizations' },
        { path: '/purge-cache', method: 'POST', auth: true, desc: 'Purge Cloudflare cache' },
        { path: '/dns-list', method: 'GET', auth: true, desc: 'List DNS records' }
      ],
      note: 'Add X-NOIZY-KEY header or ?key= param to authenticate',
      gorunfree: true
    });
  }

  // Status (no auth)
  if (path === '/status') {
    return json({
      galaxy: 'NOIZY.AI',
      services: ['portal', 'vox', 'codemaster', 'books', 'lab', 'admin'],
      status: 'all operational',
      timestamp: new Date().toISOString()
    });
  }

  // Protected endpoints
  if (!isAuthenticated) {
    return unauthorized('Invalid or missing API key. Add X-NOIZY-KEY header.');
  }

  // Speed boost
  if (path === '/speed-boost' && method === 'POST') {
    if (!env.CF_API_TOKEN || !env.CF_ZONE_ID) {
      return json({
        success: false,
        message: 'Missing CF_API_TOKEN or CF_ZONE_ID secrets',
        demo: true
      });
    }

    const cf = new CloudflareAPI(env.CF_API_TOKEN, env.CF_ZONE_ID);
    const results = await cf.enableSpeedBoost();

    return json({
      action: 'SPEED_BOOST',
      success: true,
      optimizations: results.length,
      message: '🚀 Speed boost activated!'
    });
  }

  // Purge cache
  if (path === '/purge-cache' && method === 'POST') {
    if (!env.CF_API_TOKEN || !env.CF_ZONE_ID) {
      return json({ success: false, message: 'Missing Cloudflare credentials', demo: true });
    }

    const cf = new CloudflareAPI(env.CF_API_TOKEN, env.CF_ZONE_ID);
    const result = await cf.purgeCache(true);

    return json({
      action: 'PURGE_CACHE',
      success: result.success,
      message: '🧹 Cache purged!'
    });
  }

  // List DNS
  if (path === '/dns-list') {
    if (!env.CF_API_TOKEN || !env.CF_ZONE_ID) {
      return json({ success: false, message: 'Missing Cloudflare credentials', demo: true });
    }

    const cf = new CloudflareAPI(env.CF_API_TOKEN, env.CF_ZONE_ID);
    const result = await cf.listDNSRecords();

    return json({
      action: 'DNS_LIST',
      success: true,
      records: result.result || []
    });
  }

  return notFound('Admin endpoint not found');
}

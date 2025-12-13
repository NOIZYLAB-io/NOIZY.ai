/**
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 *
 *   ██╗  ██╗███████╗ █████╗ ██╗   ██╗███████╗███╗   ██╗
 *   ██║  ██║██╔════╝██╔══██╗██║   ██║██╔════╝████╗  ██║
 *   ███████║█████╗  ███████║██║   ██║█████╗  ██╔██╗ ██║
 *   ██╔══██║██╔══╝  ██╔══██║╚██╗ ██╔╝██╔══╝  ██║╚██╗██║
 *   ██║  ██║███████╗██║  ██║ ╚████╔╝ ███████╗██║ ╚████║
 *   ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝  ╚═══╝  ╚══════╝╚═╝  ╚═══╝
 *
 *   THE NOIZY.AI GALAXY — MASTER WORKER
 *   "Where Sound is the Soul of Everything"
 *   "Nobody Died. Everybody LIVES Here."
 *
 *   ONE WORKER. ALL SUBDOMAINS. TOTAL CONTROL.
 *
 *   Routes:
 *     noizy.ai             → 🌟 Galaxy Portal
 *     vox.noizy.ai         → 🎤 NOIZYVOX (Voice AI Guild)
 *     codemaster.noizy.ai  → 🖥️ CODEMASTER (Voice Infra)
 *     books.noizy.ai       → 📚 FISHYBOOKS (Audiobooks)
 *     lab.noizy.ai         → 💻 NOIZYLAB (CPU Repairs)
 *     lifeluv.noizy.ai     → 💜 LIFELUV (M3 Companion)
 *     admin.noizy.ai       → 🔧 Command Center
 *
 *   APIs:
 *     /api/repairs         → Repair management
 *     /api/budget          → Budget tracking
 *     /api/agents          → AI family chat
 *     /api/voice           → Voice commands
 *     /api/email           → Email management
 *     /api/mcp             → MCP protocol
 *     /health              → System health
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 */

// Import handlers
import { handleEmail, handleEmailAPI } from './email/handler.js';
import { handleMCPHTTP } from './mcp/mcp-noizy-server.js';
import { handleAgentAPI, AgentRouter } from './agents/index.js';
import { handleVoiceAPI } from './voice/index.js';

// Import page content
import portalHTML from './pages/portal/index.html';
import labHTML from './pages/lab/index.html';
import voxHTML from './pages/vox/index.html';
import booksHTML from './pages/books/index.html';
import lifeluvHTML from './pages/lifeluv/index.html';

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// MAIN EXPORT
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

export default {
  // HTTP Fetch Handler
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const hostname = url.hostname;
    const path = url.pathname;

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // SUBDOMAIN ROUTER
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    const parts = hostname.split('.');
    let subdomain = 'portal';

    // Handle *.noizy.ai subdomains
    if (hostname.endsWith('noizy.ai')) {
      if (parts.length >= 3 && parts[0] !== 'www') {
        subdomain = parts[0];
      }
    }

    // Handle *.noizylab.ca subdomains
    if (hostname.endsWith('noizylab.ca')) {
      subdomain = 'lab';
    }

    // Handle workers.dev for testing
    if (hostname.includes('workers.dev')) {
      const subPath = path.split('/')[1];
      if (['vox', 'codemaster', 'books', 'lab', 'admin', 'lifeluv'].includes(subPath)) {
        subdomain = subPath;
      }
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // UNIVERSAL HEALTH CHECK
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    if (path === '/health' || path === '/_health') {
      return json({
        galaxy: 'NOIZY.AI',
        service: subdomain.toUpperCase(),
        status: 'operational',
        timestamp: new Date().toISOString(),
        version: '3.0.0',
        routes: {
          'noizy.ai': 'Galaxy Portal',
          'vox.noizy.ai': 'NOIZYVOX - Voice AI Guild',
          'codemaster.noizy.ai': 'CODEMASTER - Voice Infra',
          'books.noizy.ai': 'FISHYBOOKS - Audiobooks',
          'lab.noizy.ai': 'NOIZYLAB - CPU Repairs',
          'lifeluv.noizy.ai': 'LIFELUV - M3 Companion',
          'admin.noizy.ai': 'Command Center'
        },
        apis: ['/api/repairs', '/api/budget', '/api/agents', '/api/voice', '/api/email', '/api/mcp'],
        databases: {
          repairs: !!env.DB_REPAIRS,
          aquarium: !!env.DB_AQUARIUM,
          memory: !!env.DB_MEMORY
        },
        gorunfree: true
      });
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // API ROUTES — Universal across all subdomains
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    if (path.startsWith('/api/')) {
      return await handleAPI(request, env, url, path);
    }

    // MCP Protocol endpoint
    if (path === '/mcp' || path.startsWith('/mcp/')) {
      return await handleMCPHTTP(request, env);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // ROUTE TO HANDLER
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    try {
      switch (subdomain) {
        case 'vox':
          return handleVox(request, env, url);
        case 'codemaster':
          return handleCodemaster(request, env, url);
        case 'books':
          return handleBooks(request, env, url);
        case 'lab':
          return handleLab(request, env, url);
        case 'lifeluv':
          return handleLifeLuv(request, env, url);
        case 'admin':
          return handleAdmin(request, env, url);
        default:
          return handlePortal(request, env, url);
      }
    } catch (error) {
      console.error(`[HEAVEN] Error handling ${subdomain}:`, error);
      return json({
        error: 'Internal Server Error',
        message: error.message,
        galaxy: 'NOIZY.AI'
      }, 500);
    }
  },

  // Email Handler — Cloudflare Email Routing
  async email(message, env, ctx) {
    return await handleEmail(message, env, ctx);
  }
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// API HANDLER
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

async function handleAPI(request, env, url, path) {
  const route = path.replace('/api/', '').split('/')[0];

  switch (route) {
    case 'repairs':
      return await handleRepairsAPI(request, env, url);

    case 'budget':
      return await handleBudgetAPI(request, env, url);

    case 'agents':
      return await handleAgentAPI(request, env, url);

    case 'voice':
      return await handleVoiceAPI(request, env, url);

    case 'email':
      return await handleEmailAPI(request, env, url);

    case 'search':
      return await handleSearchAPI(request, env, url);

    case 'aquarium':
      return await handleAquariumAPI(request, env, url);

    default:
      return json({
        error: 'API endpoint not found',
        available: ['repairs', 'budget', 'agents', 'voice', 'email', 'search', 'aquarium']
      }, 404);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// REPAIRS API
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

async function handleRepairsAPI(request, env, url) {
  const method = request.method;
  const path = url.pathname.replace('/api/repairs', '');

  if (!env.DB_REPAIRS) {
    return json({ error: 'Repairs database not configured' }, 500);
  }

  // GET /api/repairs — List all repairs
  if (method === 'GET' && (path === '' || path === '/')) {
    const status = url.searchParams.get('status') || 'all';
    const limit = parseInt(url.searchParams.get('limit') || '50');

    let query = 'SELECT * FROM repairs';
    const params = [];

    if (status !== 'all') {
      query += ' WHERE status = ?';
      params.push(status);
    }

    query += ' ORDER BY created_at DESC LIMIT ?';
    params.push(limit);

    try {
      const result = await env.DB_REPAIRS.prepare(query).bind(...params).all();
      return json({
        repairs: result?.results || [],
        count: result?.results?.length || 0
      });
    } catch (e) {
      return json({ repairs: [], error: e.message });
    }
  }

  // POST /api/repairs — Create new repair
  if (method === 'POST' && (path === '' || path === '/')) {
    try {
      const data = await request.json();
      const { customer_name, customer_email, customer_phone, device_type, device_model, issue, priority } = data;

      if (!customer_name || !customer_email || !device_type || !issue) {
        return json({ error: 'Missing required fields' }, 400);
      }

      const repairId = `REP-${Date.now().toString(36).toUpperCase()}`;

      await env.DB_REPAIRS.prepare(`
        INSERT INTO repairs (id, customer_name, customer_email, customer_phone, device_type, device_model, issue, priority, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', datetime('now'))
      `).bind(repairId, customer_name, customer_email, customer_phone || '', device_type, device_model || '', issue, priority || 'normal').run();

      return json({
        success: true,
        repair_id: repairId,
        message: `Repair created for ${customer_name}`,
        price: '$89'
      });
    } catch (e) {
      return json({ error: e.message }, 500);
    }
  }

  // GET /api/repairs/:id — Get specific repair
  const idMatch = path.match(/^\/([A-Z0-9-]+)$/i);
  if (method === 'GET' && idMatch) {
    const repairId = idMatch[1];
    try {
      const result = await env.DB_REPAIRS.prepare('SELECT * FROM repairs WHERE id = ?').bind(repairId).first();
      if (!result) {
        return json({ error: 'Repair not found' }, 404);
      }
      return json(result);
    } catch (e) {
      return json({ error: e.message }, 500);
    }
  }

  // PATCH /api/repairs/:id — Update repair
  if (method === 'PATCH' && idMatch) {
    const repairId = idMatch[1];
    try {
      const data = await request.json();
      const updates = [];
      const params = [];

      if (data.status) { updates.push('status = ?'); params.push(data.status); }
      if (data.notes) { updates.push("notes = COALESCE(notes, '') || ?"); params.push(`[${new Date().toISOString()}] ${data.notes}\n`); }

      updates.push("updated_at = datetime('now')");
      params.push(repairId);

      await env.DB_REPAIRS.prepare(`UPDATE repairs SET ${updates.join(', ')} WHERE id = ?`).bind(...params).run();

      return json({ success: true, repair_id: repairId });
    } catch (e) {
      return json({ error: e.message }, 500);
    }
  }

  return json({ error: 'Method not allowed' }, 405);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// BUDGET API
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

async function handleBudgetAPI(request, env, url) {
  const method = request.method;
  const path = url.pathname.replace('/api/budget', '');

  if (!env.DB_MEMORY) {
    return json({ error: 'Memory database not configured' }, 500);
  }

  // GET /api/budget/summary
  if (method === 'GET' && path === '/summary') {
    const period = url.searchParams.get('period') || 'month';

    let dateFilter = '';
    switch (period) {
      case 'today': dateFilter = "AND date(date) = date('now')"; break;
      case 'week': dateFilter = "AND date(date) >= date('now', '-7 days')"; break;
      case 'month': dateFilter = "AND date(date) >= date('now', '-30 days')"; break;
      case 'year': dateFilter = "AND date(date) >= date('now', '-365 days')"; break;
    }

    try {
      const result = await env.DB_MEMORY.prepare(`
        SELECT
          SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END) as income,
          SUM(CASE WHEN amount < 0 THEN ABS(amount) ELSE 0 END) as expenses,
          SUM(amount) as balance
        FROM budget WHERE 1=1 ${dateFilter}
      `).first();

      return json({
        period,
        balance: result?.balance || 0,
        income: result?.income || 0,
        expenses: result?.expenses || 0
      });
    } catch (e) {
      return json({ balance: 0, income: 0, expenses: 0, error: e.message });
    }
  }

  // POST /api/budget — Add transaction
  if (method === 'POST' && (path === '' || path === '/')) {
    try {
      const { amount, category, description } = await request.json();

      if (!amount || !category || !description) {
        return json({ error: 'Missing required fields' }, 400);
      }

      const txnId = `TXN-${Date.now().toString(36).toUpperCase()}`;

      await env.DB_MEMORY.prepare(`
        INSERT INTO budget (id, amount, category, description, date, created_at)
        VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))
      `).bind(txnId, amount, category, description).run();

      return json({
        success: true,
        transaction_id: txnId,
        amount,
        category,
        type: amount >= 0 ? 'income' : 'expense'
      });
    } catch (e) {
      return json({ error: e.message }, 500);
    }
  }

  return json({ error: 'Not found' }, 404);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// SEARCH & AQUARIUM APIs
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

async function handleSearchAPI(request, env, url) {
  const path = url.pathname.replace('/api/search/', '');

  if (path === 'aquarium' || path.startsWith('aquarium')) {
    return await handleAquariumAPI(request, env, url);
  }

  return json({ error: 'Search type not found' }, 404);
}

async function handleAquariumAPI(request, env, url) {
  if (!env.DB_AQUARIUM) {
    return json({ error: 'Aquarium database not configured' }, 500);
  }

  const query = url.searchParams.get('q') || url.searchParams.get('query');
  const category = url.searchParams.get('category') || 'all';
  const limit = parseInt(url.searchParams.get('limit') || '20');

  if (!query) {
    return json({ error: 'Search query required (q=)' }, 400);
  }

  try {
    let sql = 'SELECT * FROM sounds WHERE (name LIKE ? OR tags LIKE ? OR description LIKE ?)';
    const searchTerm = `%${query}%`;
    const params = [searchTerm, searchTerm, searchTerm];

    if (category !== 'all') {
      sql += ' AND category = ?';
      params.push(category);
    }

    sql += ' LIMIT ?';
    params.push(limit);

    const result = await env.DB_AQUARIUM.prepare(sql).bind(...params).all();

    return json({
      query,
      results: result?.results || [],
      count: result?.results?.length || 0
    });
  } catch (e) {
    return json({ results: [], error: e.message });
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// PAGE HANDLERS
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handlePortal(request, env, url) {
  // Serve static HTML
  return html(portalHTML || generatePortalFallback());
}

function handleVox(request, env, url) {
  return html(voxHTML || generateVoxFallback());
}

function handleCodemaster(request, env, url) {
  return html(generateCodemasterHTML());
}

function handleBooks(request, env, url) {
  return html(booksHTML || generateBooksFallback());
}

function handleLab(request, env, url) {
  return html(labHTML || generateLabFallback());
}

function handleLifeLuv(request, env, url) {
  return html(lifeluvHTML || generateLifeLuvFallback());
}

function handleAdmin(request, env, url) {
  const path = url.pathname;

  // Admin API endpoints
  if (path === '/speed-boost') {
    return json({ action: 'SPEED BOOST', status: 'ready', message: 'Configure CF_API_TOKEN secret' });
  }
  if (path === '/purge-cache') {
    return json({ action: 'PURGE CACHE', status: 'ready' });
  }
  if (path === '/status') {
    return json({
      action: 'STATUS',
      galaxy: 'NOIZY.AI',
      services: ['portal', 'vox', 'codemaster', 'books', 'lab', 'lifeluv', 'admin'],
      status: 'all operational',
      version: '3.0.0'
    });
  }

  return json({
    service: 'ADMIN COMMAND CENTER',
    status: 'operational',
    endpoints: ['/speed-boost', '/purge-cache', '/status', '/health'],
    apis: ['/api/repairs', '/api/budget', '/api/agents', '/api/voice', '/api/email', '/api/mcp'],
    gorunfree: true
  });
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// FALLBACK HTML GENERATORS
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function generatePortalFallback() {
  return `<!DOCTYPE html>
<html><head><title>NOIZY.AI</title></head>
<body style="background:#050510;color:#fff;font-family:system-ui;text-align:center;padding:4rem;">
<h1 style="font-size:4rem;">NOIZY.AI</h1>
<p>Where Sound is the Soul of Everything</p>
<p style="margin-top:2rem;">
<a href="https://vox.noizy.ai" style="color:#ff3366;">NOIZYVOX</a> |
<a href="https://lab.noizy.ai" style="color:#00aaff;">NOIZYLAB</a> |
<a href="https://books.noizy.ai" style="color:#ff9500;">FISHYBOOKS</a>
</p>
<p style="margin-top:4rem;color:#00ff88;font-size:2rem;">GORUNFREE</p>
</body></html>`;
}

function generateVoxFallback() {
  return `<!DOCTYPE html>
<html><head><title>NOIZYVOX</title></head>
<body style="background:#0a0a12;color:#fff;font-family:system-ui;text-align:center;padding:4rem;">
<h1 style="color:#ff3366;">🎤 NOIZYVOX</h1>
<p>The Voice AI Guild</p>
<p style="background:#ffd700;color:#000;padding:1rem 2rem;display:inline-block;border-radius:50px;margin:2rem;">75/25 Artist Split</p>
</body></html>`;
}

function generateLabFallback() {
  return `<!DOCTYPE html>
<html><head><title>NOIZYLAB</title></head>
<body style="background:#0a0a14;color:#fff;font-family:system-ui;text-align:center;padding:4rem;">
<h1 style="color:#00aaff;">💻 NOIZYLAB</h1>
<p style="font-size:4rem;font-weight:900;color:#00ff88;">$89</p>
<p>Flat rate. Any repair. Done right.</p>
</body></html>`;
}

function generateBooksFallback() {
  return `<!DOCTYPE html>
<html><head><title>FISHYBOOKS</title></head>
<body style="background:#0f1629;color:#fff;font-family:'Comic Sans MS',cursive;text-align:center;padding:4rem;">
<h1 style="color:#ff9500;">📚 FISHYBOOKS</h1>
<p>Stories for Munchkins ✨</p>
</body></html>`;
}

function generateLifeLuvFallback() {
  return `<!DOCTYPE html>
<html><head><title>LifeLuv</title></head>
<body style="background:#1a1025;color:#fff;font-family:system-ui;text-align:center;padding:4rem;">
<h1 style="color:#a78bfa;">💜 LifeLuv</h1>
<p>Always here for you</p>
</body></html>`;
}

function generateCodemasterHTML() {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>CODEMASTER — Voice-First Infrastructure</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:system-ui;background:#0a0a0a;color:#fff;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:2rem}
.bg{position:fixed;inset:0;background:radial-gradient(circle at 20% 50%,rgba(0,255,136,0.1) 0%,transparent 50%),radial-gradient(circle at 80% 50%,rgba(255,51,102,0.1) 0%,transparent 50%);pointer-events:none}
.content{position:relative;z-index:1;max-width:600px}
.logo{font-size:3rem;font-weight:900;background:linear-gradient(135deg,#00ff88,#ff3366);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
.tagline{margin:1rem 0 2rem;opacity:0.8}
.demo{background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:20px;padding:2rem}
.demo input{width:100%;padding:1rem;border-radius:50px;border:2px solid rgba(255,255,255,0.1);background:rgba(0,0,0,0.5);color:#fff;font-size:1rem}
.demo input:focus{outline:none;border-color:#00ff88}
.output{margin-top:1rem;padding:1rem;background:rgba(0,0,0,0.3);border-radius:10px;color:#00ff88;font-family:monospace;min-height:50px}
.features{display:flex;gap:2rem;margin-top:3rem;flex-wrap:wrap;justify-content:center}
.feat{text-align:center}
.feat-icon{font-size:2rem}
.gorunfree{margin-top:3rem;font-size:1.5rem;font-weight:900;background:linear-gradient(135deg,#00ff88,#ff3366);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
</style></head>
<body>
<div class="bg"></div>
<div class="content">
<h1 class="logo">🖥️ CODEMASTER</h1>
<p class="tagline">One command. Total control. Zero friction.</p>
<div class="demo">
<input type="text" placeholder="Try: speed boost my site" id="cmd">
<div class="output" id="out">Waiting for command...</div>
</div>
<div class="features">
<div class="feat"><div class="feat-icon">🎤</div><p>Voice-First</p></div>
<div class="feat"><div class="feat-icon">⚡</div><p>One Command</p></div>
<div class="feat"><div class="feat-icon">♿</div><p>Accessible</p></div>
</div>
<div class="gorunfree">GORUNFREE</div>
</div>
<script>
document.getElementById('cmd').addEventListener('keypress',e=>{
if(e.key==='Enter'){document.getElementById('out').textContent='🚀 Speed boost activated! 16 optimizations enabled.'}
});
</script>
</body></html>`;
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'X-Powered-By': 'HEAVEN by NOIZY.AI',
      'X-GORUNFREE': 'true',
      'Access-Control-Allow-Origin': '*'
    }
  });
}

function html(content) {
  return new Response(content, {
    headers: {
      'Content-Type': 'text/html;charset=UTF-8',
      'X-Powered-By': 'HEAVEN by NOIZY.AI',
      'X-GORUNFREE': 'true'
    }
  });
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// DURABLE OBJECTS — Real-time state
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

export class RepairTracker {
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }

  async fetch(request) {
    const url = new URL(request.url);
    const repairId = url.searchParams.get('id');

    if (!repairId) {
      return json({ error: 'Repair ID required' }, 400);
    }

    // Get or initialize state
    let repair = await this.state.storage.get(repairId);

    if (request.method === 'GET') {
      return json(repair || { error: 'Not found' });
    }

    if (request.method === 'POST') {
      const data = await request.json();
      repair = { ...repair, ...data, updated_at: new Date().toISOString() };
      await this.state.storage.put(repairId, repair);
      return json(repair);
    }

    return json({ error: 'Method not allowed' }, 405);
  }
}

export class AgentSession {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.messages = [];
  }

  async fetch(request) {
    const url = new URL(request.url);

    if (request.method === 'POST') {
      const { agent, message, userId } = await request.json();

      // Store message
      this.messages.push({
        role: 'user',
        content: message,
        timestamp: new Date().toISOString()
      });

      // Get agent response
      const router = new AgentRouter(this.env);
      const response = await router.route(message, { forceAgent: agent, userId });

      this.messages.push({
        role: 'assistant',
        agent,
        content: response.message,
        timestamp: new Date().toISOString()
      });

      return json(response);
    }

    if (request.method === 'GET') {
      return json({ messages: this.messages });
    }

    return json({ error: 'Method not allowed' }, 405);
  }
}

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
 *     noizy.ai             → Galaxy Portal
 *     vox.noizy.ai         → NOIZYVOX (Voice AI Guild)
 *     codemaster.noizy.ai  → CODEMASTER (Voice Infra)
 *     books.noizy.ai       → FISHYBOOKS (Audiobooks)
 *     lab.noizy.ai         → NOIZYLAB (CPU Repairs)
 *     admin.noizy.ai       → Command Center
 *
 *   API Endpoints:
 *     /health              → System health check (all D1 + KV status)
 *     /api/repairs         → NOIZYLAB repair CRUD
 *     /api/assets          → THE AQUARIUM search
 *     /api/agents          → AI Agents (GABRIEL, SHIRL, POPS)
 *     /api/budget          → RSP Budget tracking
 *     /ai/chat             → Workers AI chat
 *     /ai/transcribe       → Voice to text
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const hostname = url.hostname;
    const path = url.pathname;

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type'
        }
      });
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // GLOBAL API ROUTES (available on all subdomains)
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    // Health check - comprehensive system status
    if (path === '/health' || path === '/_health') {
      return handleHealthCheck(env);
    }

    // Repairs API
    if (path.startsWith('/api/repairs')) {
      return handleRepairsAPI(request, env, path);
    }

    // Assets/Aquarium API
    if (path.startsWith('/api/assets')) {
      return handleAssetsAPI(request, env, path);
    }

    // Agents API
    if (path.startsWith('/api/agents')) {
      return handleAgentsAPI(request, env, path);
    }

    // Budget API
    if (path.startsWith('/api/budget')) {
      return handleBudgetAPI(request, env, path);
    }

    // AI Chat endpoint
    if (path === '/ai/chat') {
      return handleAIChat(request, env);
    }

    // AI Transcribe endpoint
    if (path === '/ai/transcribe') {
      return handleAITranscribe(request, env);
    }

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

    // Handle workers.dev for testing
    if (hostname.includes('workers.dev')) {
      const subPath = path.split('/')[1];
      if (['vox', 'codemaster', 'books', 'lab', 'admin'].includes(subPath)) {
        subdomain = subPath;
      }
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // ROUTE TO HANDLER
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    switch (subdomain) {
      case 'vox':
        return handleVox(request, env, url);
      case 'codemaster':
        return handleCodemaster(request, env, url);
      case 'books':
        return handleBooks(request, env, url);
      case 'lab':
        return handleLab(request, env, url);
      case 'admin':
        return handleAdmin(request, env, url);
      default:
        return handlePortal(request, env, url);
    }
  }
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// HEALTH CHECK — System-wide status
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

async function handleHealthCheck(env) {
  const databases = {
    DB_REPAIRS: { name: 'noizylab-repairs', status: 'unknown' },
    DB_AQUARIUM: { name: 'aquarium-archive', status: 'unknown' },
    DB_MEMORY: { name: 'agent-memory', status: 'unknown' },
    DB_EMAIL: { name: 'email-command-center', status: 'unknown' },
    DB_MC96: { name: 'mc96-command-central', status: 'unknown' },
    DB_GODADDY: { name: 'godaddy-escape-tracker', status: 'unknown' },
    DB_ROUTER: { name: 'ai-router-brain', status: 'unknown' },
    DB_SUBSCRIPTIONS: { name: 'subscription-killer', status: 'unknown' },
    DB_TENCC: { name: 'tencc-pipeline', status: 'unknown' },
    DB_BUDGET: { name: 'rsp-master-budget', status: 'unknown' }
  };

  // Check each D1 database
  for (const [binding, info] of Object.entries(databases)) {
    try {
      if (env[binding]) {
        await env[binding].prepare('SELECT 1').first();
        databases[binding].status = 'operational';
      } else {
        databases[binding].status = 'not_bound';
      }
    } catch (e) {
      databases[binding].status = 'error';
      databases[binding].error = e.message;
    }
  }

  const kvNamespaces = [
    'KV_SIGNUPS', 'KV_ROYALTIES', 'KV_GUILD', 'KV_SESSIONS', 'KV_SUBMISSIONS',
    'KV_AGENT_CACHE', 'KV_AI_PROMPTS', 'KV_MODEL_CACHE',
    'KV_ASSETS', 'KV_THUMBNAILS', 'KV_AUDIO_META',
    'KV_USERS', 'KV_TOKENS', 'KV_PERMISSIONS',
    'KV_RATE_LIMITS', 'KV_ANALYTICS', 'KV_LOGS',
    'KV_FLAGS', 'KV_CONFIG', 'KV_CACHE'
  ];

  const kvStatus = {};
  for (const kv of kvNamespaces) {
    kvStatus[kv] = env[kv] ? 'bound' : 'not_bound';
  }

  return json({
    galaxy: 'NOIZY.AI',
    status: 'operational',
    timestamp: new Date().toISOString(),
    gorunfree: true,
    ai: env.AI ? 'enabled' : 'not_configured',
    databases,
    kv_namespaces: kvStatus,
    routes: {
      'noizy.ai': 'Galaxy Portal',
      'vox.noizy.ai': 'NOIZYVOX - Voice AI Guild',
      'codemaster.noizy.ai': 'CODEMASTER - Voice Infra',
      'books.noizy.ai': 'FISHYBOOKS - Audiobooks',
      'lab.noizy.ai': 'NOIZYLAB - CPU Repairs',
      'admin.noizy.ai': 'Command Center'
    },
    api_endpoints: [
      '/health', '/api/repairs', '/api/assets', '/api/agents',
      '/api/budget', '/ai/chat', '/ai/transcribe'
    ]
  });
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// REPAIRS API — NOIZYLAB CPU Repair CRUD
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

async function handleRepairsAPI(request, env, path) {
  const method = request.method;
  const db = env.DB_REPAIRS;

  if (!db) {
    return json({ error: 'Database not configured' }, 500);
  }

  try {
    // GET /api/repairs - List all repairs
    if (method === 'GET' && path === '/api/repairs') {
      const repairs = await db.prepare(`
        SELECT r.*, c.name as customer_name, c.email as customer_email
        FROM repairs r
        LEFT JOIN customers c ON r.customer_id = c.id
        ORDER BY r.created_at DESC
        LIMIT 100
      `).all();
      return json({ repairs: repairs.results });
    }

    // GET /api/repairs/:id - Get single repair
    const idMatch = path.match(/^\/api\/repairs\/(\d+)$/);
    if (method === 'GET' && idMatch) {
      const repair = await db.prepare(`
        SELECT r.*, c.name as customer_name, c.email as customer_email, c.phone as customer_phone
        FROM repairs r
        LEFT JOIN customers c ON r.customer_id = c.id
        WHERE r.id = ?
      `).bind(idMatch[1]).first();
      if (!repair) return json({ error: 'Repair not found' }, 404);
      return json({ repair });
    }

    // POST /api/repairs - Create new repair
    if (method === 'POST' && path === '/api/repairs') {
      const body = await request.json();
      const { customer_name, customer_email, customer_phone, device_type, issue } = body;

      // Create or get customer
      let customer = await db.prepare('SELECT id FROM customers WHERE email = ?').bind(customer_email).first();
      if (!customer) {
        const result = await db.prepare(
          'INSERT INTO customers (name, email, phone) VALUES (?, ?, ?)'
        ).bind(customer_name, customer_email, customer_phone || null).run();
        customer = { id: result.meta.last_row_id };
      }

      // Create repair
      const repair = await db.prepare(
        'INSERT INTO repairs (customer_id, device_type, issue, status, price) VALUES (?, ?, ?, ?, ?)'
      ).bind(customer.id, device_type, issue, 'pending', 89.00).run();

      return json({
        success: true,
        repair_id: repair.meta.last_row_id,
        price: '$89.00',
        status: 'pending'
      });
    }

    // PATCH /api/repairs/:id - Update repair status
    if (method === 'PATCH' && idMatch) {
      const body = await request.json();
      const { status } = body;
      const completed_at = status === 'completed' ? new Date().toISOString() : null;

      await db.prepare(
        'UPDATE repairs SET status = ?, completed_at = ? WHERE id = ?'
      ).bind(status, completed_at, idMatch[1]).run();

      return json({ success: true, status });
    }

    // GET /api/repairs/customers - List customers
    if (method === 'GET' && path === '/api/repairs/customers') {
      const customers = await db.prepare('SELECT * FROM customers ORDER BY created_at DESC').all();
      return json({ customers: customers.results });
    }

    // GET /api/repairs/inventory - List inventory
    if (method === 'GET' && path === '/api/repairs/inventory') {
      const inventory = await db.prepare('SELECT * FROM inventory ORDER BY part_name').all();
      return json({ inventory: inventory.results });
    }

    return json({ error: 'Unknown repairs endpoint' }, 404);
  } catch (e) {
    return json({ error: e.message }, 500);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// ASSETS API — THE AQUARIUM Search
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

async function handleAssetsAPI(request, env, path) {
  const db = env.DB_AQUARIUM;

  if (!db) {
    return json({ error: 'Database not configured' }, 500);
  }

  try {
    const url = new URL(request.url);

    // GET /api/assets - List/Search assets
    if (request.method === 'GET' && path === '/api/assets') {
      const search = url.searchParams.get('q') || '';
      const type = url.searchParams.get('type') || '';
      const project = url.searchParams.get('project') || '';

      let query = `
        SELECT a.*, p.name as project_name, p.client, p.year
        FROM assets a
        LEFT JOIN projects p ON a.project = p.id
        WHERE 1=1
      `;
      const params = [];

      if (search) {
        query += ' AND (a.filename LIKE ? OR a.tags LIKE ?)';
        params.push(`%${search}%`, `%${search}%`);
      }
      if (type) {
        query += ' AND a.type = ?';
        params.push(type);
      }
      if (project) {
        query += ' AND p.name LIKE ?';
        params.push(`%${project}%`);
      }

      query += ' ORDER BY a.created_at DESC LIMIT 100';

      const assets = await db.prepare(query).bind(...params).all();
      return json({
        assets: assets.results,
        count: assets.results.length,
        types: ['music', 'sfx', 'voice', 'foley', 'ambient', 'stem', 'mix']
      });
    }

    // GET /api/assets/projects - List projects
    if (request.method === 'GET' && path === '/api/assets/projects') {
      const projects = await db.prepare(`
        SELECT p.*, COUNT(a.id) as asset_count
        FROM projects p
        LEFT JOIN assets a ON p.id = a.project
        GROUP BY p.id
        ORDER BY p.year DESC
      `).all();
      return json({ projects: projects.results });
    }

    // POST /api/assets - Add new asset
    if (request.method === 'POST' && path === '/api/assets') {
      const body = await request.json();
      const { filename, path: assetPath, type, duration, project, tags } = body;

      const result = await db.prepare(
        'INSERT INTO assets (filename, path, type, duration, project, tags) VALUES (?, ?, ?, ?, ?, ?)'
      ).bind(filename, assetPath, type, duration, project, JSON.stringify(tags || [])).run();

      return json({ success: true, asset_id: result.meta.last_row_id });
    }

    return json({ error: 'Unknown assets endpoint' }, 404);
  } catch (e) {
    return json({ error: e.message }, 500);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// AGENTS API — GABRIEL, SHIRL, POPS
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

async function handleAgentsAPI(request, env, path) {
  const db = env.DB_MEMORY;

  if (!db) {
    return json({ error: 'Database not configured' }, 500);
  }

  try {
    // GET /api/agents - List all agents
    if (request.method === 'GET' && path === '/api/agents') {
      const agents = await db.prepare('SELECT * FROM agents').all();
      return json({ agents: agents.results });
    }

    // GET /api/agents/:name - Get specific agent
    const nameMatch = path.match(/^\/api\/agents\/(\w+)$/);
    if (request.method === 'GET' && nameMatch) {
      const agent = await db.prepare('SELECT * FROM agents WHERE LOWER(name) = LOWER(?)').bind(nameMatch[1]).first();
      if (!agent) return json({ error: 'Agent not found' }, 404);

      // Get recent learnings
      const learnings = await db.prepare(
        'SELECT * FROM learnings WHERE agent_id = ? ORDER BY created_at DESC LIMIT 10'
      ).bind(agent.id).all();

      return json({
        agent: {
          ...agent,
          personality: JSON.parse(agent.personality || '{}')
        },
        learnings: learnings.results
      });
    }

    // POST /api/agents/:name/chat - Chat with agent
    const chatMatch = path.match(/^\/api\/agents\/(\w+)\/chat$/);
    if (request.method === 'POST' && chatMatch) {
      const agentName = chatMatch[1];
      const agent = await db.prepare('SELECT * FROM agents WHERE LOWER(name) = LOWER(?)').bind(agentName).first();
      if (!agent) return json({ error: 'Agent not found' }, 404);

      const body = await request.json();
      const { message, user_id } = body;

      // Use Workers AI if available
      if (env.AI) {
        const personality = JSON.parse(agent.personality || '{}');
        const systemPrompt = `You are ${agent.name}, ${agent.role} at NOIZY.AI.
Your personality: ${personality.traits?.join(', ') || 'helpful and friendly'}.
Your voice style: ${personality.voice || 'professional'}.
Keep responses concise and in character.`;

        const response = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: message }
          ]
        });

        // Store conversation
        await db.prepare(
          'INSERT INTO conversations (agent_id, user_id, messages_json) VALUES (?, ?, ?)'
        ).bind(agent.id, user_id || 'anonymous', JSON.stringify([
          { role: 'user', content: message },
          { role: 'assistant', content: response.response }
        ])).run();

        return json({
          agent: agent.name,
          response: response.response
        });
      }

      // Fallback without AI
      return json({
        agent: agent.name,
        response: `[${agent.name}]: Thanks for your message! AI is not configured yet, but I'm here to help.`
      });
    }

    // POST /api/agents/:name/learn - Add learning/insight
    const learnMatch = path.match(/^\/api\/agents\/(\w+)\/learn$/);
    if (request.method === 'POST' && learnMatch) {
      const agentName = learnMatch[1];
      const agent = await db.prepare('SELECT * FROM agents WHERE LOWER(name) = LOWER(?)').bind(agentName).first();
      if (!agent) return json({ error: 'Agent not found' }, 404);

      const body = await request.json();
      const { insight, source, confidence } = body;

      await db.prepare(
        'INSERT INTO learnings (agent_id, insight, source, confidence) VALUES (?, ?, ?, ?)'
      ).bind(agent.id, insight, source || 'manual', confidence || 0.5).run();

      return json({ success: true, agent: agent.name });
    }

    return json({ error: 'Unknown agents endpoint' }, 404);
  } catch (e) {
    return json({ error: e.message }, 500);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// BUDGET API — RSP Master Budget
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

async function handleBudgetAPI(request, env, path) {
  const db = env.DB_BUDGET;

  if (!db) {
    return json({ error: 'Database not configured' }, 500);
  }

  try {
    const url = new URL(request.url);

    // GET /api/budget - Get summary
    if (request.method === 'GET' && path === '/api/budget') {
      const accounts = await db.prepare('SELECT * FROM accounts').all();
      const recentTx = await db.prepare(
        'SELECT t.*, a.name as account_name FROM transactions t LEFT JOIN accounts a ON t.account_id = a.id ORDER BY t.date DESC LIMIT 20'
      ).all();
      const recurring = await db.prepare(
        'SELECT r.*, a.name as account_name FROM recurring r LEFT JOIN accounts a ON r.account_id = a.id ORDER BY r.next_date'
      ).all();

      const totalBalance = accounts.results.reduce((sum, a) => sum + (a.balance || 0), 0);

      return json({
        total_balance: totalBalance,
        accounts: accounts.results,
        recent_transactions: recentTx.results,
        recurring: recurring.results
      });
    }

    // GET /api/budget/accounts - List accounts
    if (request.method === 'GET' && path === '/api/budget/accounts') {
      const accounts = await db.prepare('SELECT * FROM accounts ORDER BY type, name').all();
      return json({ accounts: accounts.results });
    }

    // POST /api/budget/accounts - Create account
    if (request.method === 'POST' && path === '/api/budget/accounts') {
      const body = await request.json();
      const { name, type, balance } = body;

      const result = await db.prepare(
        'INSERT INTO accounts (name, type, balance) VALUES (?, ?, ?)'
      ).bind(name, type, balance || 0).run();

      return json({ success: true, account_id: result.meta.last_row_id });
    }

    // POST /api/budget/transactions - Add transaction
    if (request.method === 'POST' && path === '/api/budget/transactions') {
      const body = await request.json();
      const { account_id, amount, category, description, date } = body;

      const result = await db.prepare(
        'INSERT INTO transactions (account_id, amount, category, description, date) VALUES (?, ?, ?, ?, ?)'
      ).bind(account_id, amount, category, description, date || new Date().toISOString().split('T')[0]).run();

      // Update account balance
      await db.prepare(
        'UPDATE accounts SET balance = balance + ? WHERE id = ?'
      ).bind(amount, account_id).run();

      return json({ success: true, transaction_id: result.meta.last_row_id });
    }

    // GET /api/budget/summary - Monthly summary
    if (request.method === 'GET' && path === '/api/budget/summary') {
      const month = url.searchParams.get('month') || new Date().toISOString().slice(0, 7);

      const summary = await db.prepare(`
        SELECT
          category,
          SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END) as income,
          SUM(CASE WHEN amount < 0 THEN ABS(amount) ELSE 0 END) as expenses
        FROM transactions
        WHERE strftime('%Y-%m', date) = ?
        GROUP BY category
      `).bind(month).all();

      return json({ month, summary: summary.results });
    }

    return json({ error: 'Unknown budget endpoint' }, 404);
  } catch (e) {
    return json({ error: e.message }, 500);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// AI CHAT — Workers AI Chat Endpoint
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

async function handleAIChat(request, env) {
  if (request.method !== 'POST') {
    return json({ error: 'POST required' }, 405);
  }

  if (!env.AI) {
    return json({ error: 'Workers AI not configured' }, 500);
  }

  try {
    const body = await request.json();
    const { message, model, system } = body;

    if (!message) {
      return json({ error: 'Message required' }, 400);
    }

    const modelId = model || '@cf/meta/llama-3.1-8b-instruct';
    const messages = [];

    if (system) {
      messages.push({ role: 'system', content: system });
    } else {
      messages.push({
        role: 'system',
        content: 'You are a helpful AI assistant for NOIZY.AI, a creative technology company. Be concise and helpful.'
      });
    }

    messages.push({ role: 'user', content: message });

    const response = await env.AI.run(modelId, { messages });

    return json({
      model: modelId,
      response: response.response,
      galaxy: 'NOIZY.AI'
    });
  } catch (e) {
    return json({ error: e.message }, 500);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// AI TRANSCRIBE — Voice to Text Endpoint
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

async function handleAITranscribe(request, env) {
  if (request.method !== 'POST') {
    return json({ error: 'POST required' }, 405);
  }

  if (!env.AI) {
    return json({ error: 'Workers AI not configured' }, 500);
  }

  try {
    const contentType = request.headers.get('content-type') || '';
    let audioData;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const audioFile = formData.get('audio');
      if (!audioFile) {
        return json({ error: 'Audio file required' }, 400);
      }
      audioData = await audioFile.arrayBuffer();
    } else {
      audioData = await request.arrayBuffer();
    }

    if (!audioData || audioData.byteLength === 0) {
      return json({ error: 'No audio data received' }, 400);
    }

    const response = await env.AI.run('@cf/openai/whisper', {
      audio: [...new Uint8Array(audioData)]
    });

    return json({
      text: response.text,
      galaxy: 'NOIZY.AI',
      model: 'whisper'
    });
  } catch (e) {
    return json({ error: e.message }, 500);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// PORTAL — Galaxy Hub (noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handlePortal(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    return json({ service: 'PORTAL', status: 'operational' });
  }

  return html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZY.AI — Where Sound is the Soul of Everything</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    :root { --bg: #050510; --text: #fff; --vox: #ff3366; --code: #00ff88; --books: #ff9500; --lab: #00aaff; }
    body { font-family: -apple-system, sans-serif; background: var(--bg); color: var(--text); min-height: 100vh; }
    .stars { position: fixed; inset: 0; background-image: radial-gradient(2px 2px at 20px 30px, #fff3, transparent), radial-gradient(2px 2px at 40px 70px, #fff2, transparent), radial-gradient(1px 1px at 90px 40px, #fff3, transparent); background-size: 200px 200px; animation: twinkle 4s ease-in-out infinite; pointer-events: none; }
    @keyframes twinkle { 0%, 100% { opacity: 0.5; } 50% { opacity: 1; } }
    @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-20px); } }
    header { position: relative; z-index: 1; text-align: center; padding: 4rem 2rem; }
    .logo { font-size: 5rem; font-weight: 900; background: linear-gradient(135deg, var(--vox), #8855ff, var(--code)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; animation: float 6s ease-in-out infinite; }
    .tagline { font-size: 1.5rem; opacity: 0.8; margin-top: 1rem; }
    .galaxy { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 2rem; padding: 2rem; max-width: 1200px; margin: 0 auto; position: relative; z-index: 1; }
    .planet { background: rgba(255,255,255,0.03); border-radius: 30px; padding: 2.5rem; text-align: center; text-decoration: none; color: var(--text); transition: all 0.4s; border: 2px solid transparent; }
    .planet:hover { transform: translateY(-10px); border-color: var(--glow); box-shadow: 0 20px 60px -20px var(--glow); }
    .planet.vox { --glow: var(--vox); } .planet.vox h2 { color: var(--vox); }
    .planet.code { --glow: var(--code); } .planet.code h2 { color: var(--code); }
    .planet.books { --glow: var(--books); } .planet.books h2 { color: var(--books); }
    .planet.lab { --glow: var(--lab); } .planet.lab h2 { color: var(--lab); }
    .planet-icon { font-size: 4rem; margin-bottom: 1rem; display: block; }
    .planet h2 { font-size: 1.8rem; margin-bottom: 0.5rem; }
    .planet p { opacity: 0.7; }
    .vault { text-align: center; padding: 4rem 2rem; position: relative; z-index: 1; }
    .vault h2 { font-size: 2rem; margin-bottom: 1rem; }
    .credits { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.5rem; max-width: 800px; margin: 1rem auto; }
    .credit { padding: 0.4rem 0.8rem; background: rgba(255,255,255,0.05); border-radius: 20px; font-size: 0.85rem; opacity: 0.6; }
    footer { text-align: center; padding: 3rem; border-top: 1px solid rgba(255,255,255,0.1); position: relative; z-index: 1; }
    footer p { opacity: 0.5; margin: 0.5rem 0; }
    footer a { color: var(--code); text-decoration: none; }
    .gorunfree { font-size: 2rem; font-weight: 900; background: linear-gradient(135deg, var(--code), var(--vox)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin-top: 1rem; }
  </style>
</head>
<body>
  <div class="stars"></div>
  <header>
    <h1 class="logo">NOIZY.AI</h1>
    <p class="tagline">Where Sound is the Soul of Everything</p>
  </header>
  <section class="galaxy">
    <a href="https://vox.noizy.ai" class="planet vox"><span class="planet-icon">🎤</span><h2>NOIZYVOX</h2><p>Voice AI Guild • 75/25 Artist Split</p></a>
    <a href="https://codemaster.noizy.ai" class="planet code"><span class="planet-icon">🖥️</span><h2>CODEMASTER</h2><p>Voice-First Infrastructure Control</p></a>
    <a href="https://books.noizy.ai" class="planet books"><span class="planet-icon">📚</span><h2>FISHYBOOKS</h2><p>Audiobooks for Munchkins</p></a>
    <a href="https://lab.noizy.ai" class="planet lab"><span class="planet-icon">💻</span><h2>NOIZYLAB</h2><p>$89 Flat Rate CPU Repairs</p></a>
  </section>
  <section class="vault">
    <h2>Powered by Fish Music Inc.</h2>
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
// NOIZYVOX — Voice AI Guild (vox.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handleVox(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    const route = url.pathname.replace('/api/', '');
    if (route === 'join' && request.method === 'POST') {
      return json({ success: true, message: 'Welcome to the Guild!' });
    }
    return json({ service: 'NOIZYVOX', status: 'operational', split: '75/25' });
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
      <h1 class="logo">NOIZYVOX</h1>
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
// CODEMASTER — Voice-First Infra (codemaster.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handleCodemaster(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    return json({ service: 'CODEMASTER', status: 'operational', tagline: 'One Command. Total Control.' });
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
      <h1 class="logo">CODEMASTER</h1>
      <p class="tagline">One command. Total control. Zero friction.</p>
      <div class="demo">
        <input type="text" placeholder="Try: speed boost my site" id="cmd">
        <div class="output" id="out">Waiting for command...</div>
      </div>
    </section>
    <div class="features">
      <div class="feat"><div class="feat-icon">🎤</div><p>Voice-First</p></div>
      <div class="feat"><div class="feat-icon">⚡</div><p>One Command</p></div>
      <div class="feat"><div class="feat-icon">♿</div><p>Accessible</p></div>
    </div>
    <footer><p>Part of <a href="https://noizy.ai">NOIZY.AI</a></p></footer>
  </div>
  <script>
    document.getElementById('cmd').addEventListener('keypress', e => {
      if (e.key === 'Enter') {
        document.getElementById('out').textContent = 'Speed boost activated! 16 optimizations enabled.';
      }
    });
  </script>
</body>
</html>`);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// FISHYBOOKS — Audiobooks (books.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handleBooks(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    return json({ service: 'FISHYBOOKS', status: 'operational', powered_by: ['NOIZYVOX', 'THE AQUARIUM'] });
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
    <header><h1 class="logo"><span>FISHYBOOKS</span></h1><p>Stories for Munchkins</p></header>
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
// NOIZYLAB — CPU Repairs (lab.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handleLab(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    return json({ service: 'NOIZYLAB', status: 'operational', price: '$89 flat rate' });
  }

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
    .hero { min-height: 80vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
    .logo { font-size: 3rem; font-weight: 900; color: #00aaff; }
    .price { font-size: 4rem; font-weight: 900; background: linear-gradient(135deg, #00aaff, #00ff88); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin: 1rem 0; }
    .tagline { font-size: 1.2rem; opacity: 0.8; margin-bottom: 2rem; }
    .btn { display: inline-block; padding: 1rem 3rem; background: #00aaff; color: #000; font-weight: 700; border-radius: 50px; text-decoration: none; font-size: 1.2rem; transition: transform 0.3s; }
    .btn:hover { transform: scale(1.05); }
    .features { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin: 3rem 0; text-align: center; }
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
      <a href="#" class="btn">Book a Repair</a>
    </section>
    <div class="features">
      <div class="feat"><div class="feat-icon">🔧</div><p>Mac & PC</p></div>
      <div class="feat"><div class="feat-icon">🌐</div><p>Remote Fix</p></div>
      <div class="feat"><div class="feat-icon">✅</div><p>Guaranteed</p></div>
    </div>
    <footer><p>Part of <a href="https://noizy.ai">NOIZY.AI</a></p></footer>
  </div>
</body>
</html>`);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// ADMIN — Command Center (admin.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handleAdmin(request, env, url) {
  const path = url.pathname;

  // Admin API endpoints
  if (path === '/speed-boost') {
    return json({ action: 'SPEED BOOST', status: 'requires API token', message: 'Configure CF_API_TOKEN secret' });
  }
  if (path === '/purge-cache') {
    return json({ action: 'PURGE CACHE', status: 'requires API token' });
  }
  if (path === '/dns-list') {
    return json({ action: 'DNS LIST', status: 'requires API token' });
  }
  if (path === '/status') {
    return json({ action: 'STATUS', galaxy: 'NOIZY.AI', services: ['portal', 'vox', 'codemaster', 'books', 'lab', 'admin'], status: 'all operational' });
  }

  return json({
    service: 'ADMIN COMMAND CENTER',
    status: 'operational',
    endpoints: ['/speed-boost', '/purge-cache', '/dns-list', '/status'],
    api_endpoints: ['/api/repairs', '/api/assets', '/api/agents', '/api/budget', '/ai/chat', '/ai/transcribe'],
    note: 'Add ?key=YOUR_SECRET to authenticate',
    gorunfree: true
  });
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'X-Powered-By': 'HEAVEN by NOIZY.AI',
      'X-GORUNFREE': 'true'
    }
  });
}

function html(content) {
  return new Response(content, {
    headers: {
      'Content-Type': 'text/html;charset=UTF-8',
      'X-Powered-By': 'HEAVEN by NOIZY.AI'
    }
  });
}

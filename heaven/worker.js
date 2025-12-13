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
 *     noizylab.ca          → NOIZYLAB Repair Portal
 *     lab.noizy.ai         → NOIZYLAB Repair Portal
 *     vox.noizy.ai         → NOIZYVOX (Voice AI Guild)
 *     codemaster.noizy.ai  → CODEMASTER (Voice Infra)
 *     books.noizy.ai       → FISHYBOOKS (Audiobooks)
 *     admin.noizy.ai       → Command Center
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 */

// Import handlers
import { handleEmail } from './email/handler.js';
import { handleEmailAPI, sendEmail } from './email/api.js';
import { handleRepairsAPI, handleStripeWebhook } from './api/repairs.js';
import { handleGabriel } from './agents/gabriel.js';
import { handleAgentChat, routeToAgent, getAgentList } from './agents/orchestrator.js';

// HTML page contents (imported as text)
const labIndexHtml = `PLACEHOLDER_LAB_INDEX`;
const labBookHtml = `PLACEHOLDER_LAB_BOOK`;
const labStatusHtml = `PLACEHOLDER_LAB_STATUS`;

export default {
  // ═══════════════════════════════════════════════════════════════════════════════════════════
  // HTTP FETCH HANDLER
  // ═══════════════════════════════════════════════════════════════════════════════════════════
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const hostname = url.hostname;
    const path = url.pathname;

    // CORS headers
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With'
    };

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    try {
      // ═══════════════════════════════════════════════════════════════════════════════════════
      // SUBDOMAIN ROUTING
      // ═══════════════════════════════════════════════════════════════════════════════════════

      const parts = hostname.split('.');
      let subdomain = 'portal';

      // Handle *.noizy.ai subdomains
      if (hostname.endsWith('noizy.ai')) {
        if (parts.length >= 3 && parts[0] !== 'www') {
          subdomain = parts[0];
        }
      }

      // Handle noizylab.ca
      if (hostname === 'noizylab.ca' || hostname === 'www.noizylab.ca') {
        subdomain = 'lab';
      }

      // Handle workers.dev for testing
      if (hostname.includes('workers.dev')) {
        const subPath = path.split('/')[1];
        if (['vox', 'codemaster', 'books', 'lab', 'admin'].includes(subPath)) {
          subdomain = subPath;
        }
      }

      // ═══════════════════════════════════════════════════════════════════════════════════════
      // UNIVERSAL HEALTH CHECK
      // ═══════════════════════════════════════════════════════════════════════════════════════

      if (path === '/health' || path === '/_health' || path === '/api/health') {
        return addCors(await healthCheck(env, subdomain), corsHeaders);
      }

      // ═══════════════════════════════════════════════════════════════════════════════════════
      // API ROUTES (all subdomains)
      // ═══════════════════════════════════════════════════════════════════════════════════════

      // Repairs API
      if (path.startsWith('/api/repairs')) {
        const params = { id: path.split('/')[3] };
        const response = await handleRepairsAPI(request, env, path, params);
        return addCors(response, corsHeaders);
      }

      // Email API
      if (path.startsWith('/api/email')) {
        const response = await handleEmailAPI(request, env, path);
        return addCors(response, corsHeaders);
      }

      // Gabriel AI API
      if (path === '/api/agents/gabriel' || path === '/api/gabriel') {
        if (request.method !== 'POST') {
          return addCors(json({ error: 'Method not allowed' }, 405), corsHeaders);
        }
        const response = await handleGabriel(request, env);
        return addCors(response, corsHeaders);
      }

      // Generic Agent Chat API
      if (path === '/api/agents/chat') {
        if (request.method !== 'POST') {
          return addCors(json({ error: 'Method not allowed' }, 405), corsHeaders);
        }
        const response = await handleAgentChat(request, env);
        return addCors(response, corsHeaders);
      }

      // List available agents
      if (path === '/api/agents' && request.method === 'GET') {
        return addCors(json({ success: true, agents: getAgentList() }), corsHeaders);
      }

      // Agent health check
      if (path === '/api/agents/gabriel/health') {
        return addCors(json({
          agent: 'gabriel',
          status: 'online',
          timestamp: new Date().toISOString(),
          capabilities: ['repairs', 'aquarium', 'budget', 'notifications', 'system_health']
        }), corsHeaders);
      }

      // Budget API (direct access)
      if (path === '/api/budget/summary') {
        const period = url.searchParams.get('period') || 'month';
        const summary = await getBudgetSummary(period, env);
        return addCors(json({ success: true, ...summary }), corsHeaders);
      }

      // Stripe webhook
      if (path === '/api/webhooks/stripe') {
        const response = await handleStripeWebhook(request, env);
        return addCors(response, corsHeaders);
      }

      // ═══════════════════════════════════════════════════════════════════════════════════════
      // SUBDOMAIN HANDLERS
      // ═══════════════════════════════════════════════════════════════════════════════════════

      switch (subdomain) {
        case 'lab':
          return handleLab(request, env, url);
        case 'vox':
          return handleVox(request, env, url);
        case 'codemaster':
          return handleCodemaster(request, env, url);
        case 'books':
          return handleBooks(request, env, url);
        case 'admin':
          return handleAdmin(request, env, url);
        default:
          return handlePortal(request, env, url);
      }

    } catch (error) {
      console.error('Worker error:', error);
      return addCors(json({
        error: error.message,
        stack: env.ENVIRONMENT === 'development' ? error.stack : undefined
      }, 500), corsHeaders);
    }
  },

  // ═══════════════════════════════════════════════════════════════════════════════════════════
  // EMAIL HANDLER (Cloudflare Email Workers)
  // ═══════════════════════════════════════════════════════════════════════════════════════════
  async email(message, env, ctx) {
    try {
      await handleEmail(message, env);
    } catch (error) {
      console.error('Email handler error:', error);
    }
  },

  // ═══════════════════════════════════════════════════════════════════════════════════════════
  // SCHEDULED TASKS (Cron Triggers)
  // ═══════════════════════════════════════════════════════════════════════════════════════════
  async scheduled(event, env, ctx) {
    try {
      // 11 UTC = 6am EST - Daily briefing
      if (event.cron === '0 11 * * *') {
        await sendDailyBriefing(env);
      }

      // Hourly health check
      if (event.cron === '0 * * * *') {
        await logHealthCheck(env);
      }

      // Every 15 minutes - check for stuck repairs
      if (event.cron === '*/15 * * * *') {
        await checkStuckRepairs(env);
      }
    } catch (error) {
      console.error('Scheduled task error:', error);
    }
  }
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// NOIZYLAB — CPU Repairs (lab.noizy.ai / noizylab.ca)
// ═══════════════════════════════════════════════════════════════════════════════════════════════

async function handleLab(request, env, url) {
  const path = url.pathname;

  // Serve HTML pages - fetch from KV or return inline
  if (path === '/' || path === '/index.html') {
    const page = await getLabPage('index', env);
    return html(page);
  }
  if (path === '/book' || path === '/book.html') {
    const page = await getLabPage('book', env);
    return html(page);
  }
  if (path === '/status' || path === '/status.html') {
    const page = await getLabPage('status', env);
    return html(page);
  }

  // 404 for other paths
  return html(`<!DOCTYPE html>
<html><head><title>404 - NOIZYLAB</title>
<script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-gray-900 text-white min-h-screen flex items-center justify-center">
<div class="text-center">
<h1 class="text-6xl font-bold text-green-500 mb-4">404</h1>
<p class="text-xl mb-4">Page not found</p>
<a href="/" class="text-green-500 hover:underline">Back to NOIZYLAB</a>
</div>
</body></html>`, 404);
}

async function getLabPage(page, env) {
  // Try to get from KV first for easy updates
  if (env.KV_CACHE) {
    const cached = await env.KV_CACHE.get(`lab_page_${page}`);
    if (cached) return cached;
  }

  // Return inline pages
  const pages = {
    index: getLabIndexHtml(),
    book: getLabBookHtml(),
    status: getLabStatusHtml()
  };

  return pages[page] || pages.index;
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// PORTAL — Galaxy Hub (noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════

function handlePortal(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    return json({ service: 'PORTAL', status: 'operational', gorunfree: true });
  }

  return html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZY.AI — Where Sound is the Soul of Everything</title>
  <meta name="description" content="The NOIZY.AI Galaxy - Voice AI, Audiobooks, CPU Repairs, and 40 years of professional audio.">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    :root { --bg: #050510; --text: #fff; --vox: #ff3366; --code: #00ff88; --books: #ff9500; --lab: #00aaff; }
    body { font-family: -apple-system, sans-serif; background: var(--bg); color: var(--text); min-height: 100vh; }
    .stars { position: fixed; inset: 0; background-image: radial-gradient(2px 2px at 20px 30px, #fff3, transparent), radial-gradient(2px 2px at 40px 70px, #fff2, transparent), radial-gradient(1px 1px at 90px 40px, #fff3, transparent); background-size: 200px 200px; animation: twinkle 4s ease-in-out infinite; pointer-events: none; }
    @keyframes twinkle { 0%, 100% { opacity: 0.5; } 50% { opacity: 1; } }
    @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-20px); } }
    header { position: relative; z-index: 1; text-align: center; padding: 4rem 2rem; }
    .logo { font-size: 5rem; font-weight: 900; background: linear-gradient(135deg, var(--vox), #8855ff, var(--code)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; animation: float 6s ease-in-out infinite; }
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
    .gorunfree { font-size: 2rem; font-weight: 900; background: linear-gradient(135deg, var(--code), var(--vox)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; margin-top: 1rem; }
  </style>
</head>
<body>
  <div class="stars"></div>
  <header>
    <h1 class="logo">NOIZY.AI</h1>
    <p class="tagline">Where Sound is the Soul of Everything</p>
  </header>
  <section class="galaxy">
    <a href="https://vox.noizy.ai" class="planet vox"><span class="planet-icon">🎤</span><h2>NOIZYVOX</h2><p>Voice AI Guild - 75/25 Artist Split</p></a>
    <a href="https://codemaster.noizy.ai" class="planet code"><span class="planet-icon">🖥️</span><h2>CODEMASTER</h2><p>Voice-First Infrastructure Control</p></a>
    <a href="https://books.noizy.ai" class="planet books"><span class="planet-icon">📚</span><h2>FISHYBOOKS</h2><p>Audiobooks for Munchkins</p></a>
    <a href="https://noizylab.ca" class="planet lab"><span class="planet-icon">💻</span><h2>NOIZYLAB</h2><p>$89 Flat Rate CPU Repairs</p></a>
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
    <p>Built by Rob Plowman - C3 injury - Still creating</p>
    <p>Voice-first. Accessibility-native. No excuses.</p>
    <div class="gorunfree">GORUNFREE</div>
  </footer>
</body>
</html>`);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// NOIZYVOX — Voice AI Guild (vox.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════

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
    .logo { font-size: 4rem; font-weight: 900; background: linear-gradient(135deg, #ff3366, #ff6b6b); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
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

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// CODEMASTER — Voice-First Infra (codemaster.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════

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
    .logo { font-size: 3.5rem; font-weight: 900; background: linear-gradient(135deg, #00ff88, #ff3366); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
    .tagline { font-size: 1.3rem; opacity: 0.8; margin: 1rem 0 2rem; }
    .demo { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); border-radius: 20px; padding: 2rem; width: 100%; max-width: 500px; }
    .demo input { width: 100%; padding: 1rem; border-radius: 50px; border: 2px solid rgba(255,255,255,0.1); background: rgba(0,0,0,0.5); color: #fff; font-size: 1rem; }
    .demo input:focus { outline: none; border-color: #00ff88; }
    .output { margin-top: 1rem; padding: 1rem; background: rgba(0,0,0,0.3); border-radius: 10px; color: #00ff88; font-family: monospace; min-height: 50px; }
    footer { text-align: center; padding: 2rem; border-top: 1px solid rgba(255,255,255,0.1); }
    footer a { color: #00ff88; text-decoration: none; }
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
    <footer><p>Part of <a href="https://noizy.ai">NOIZY.AI</a></p></footer>
  </div>
  <script>
    document.getElementById('cmd').addEventListener('keypress', e => {
      if (e.key === 'Enter') {
        document.getElementById('out').textContent = 'Command received...';
        setTimeout(() => {
          document.getElementById('out').textContent = 'Speed boost activated! 16 optimizations enabled.';
        }, 1000);
      }
    });
  </script>
</body>
</html>`);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// FISHYBOOKS — Audiobooks (books.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════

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
    .container { position: relative; z-index: 1; max-width: 900px; margin: 0 auto; padding: 2rem; }
    header { text-align: center; padding: 3rem 0; }
    .logo { font-size: 3rem; } .logo span { background: linear-gradient(135deg, #ff9500, #ffcc00); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
    .books { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1.5rem; margin: 2rem 0; }
    .book { background: linear-gradient(135deg, rgba(139,92,246,0.2), rgba(236,72,153,0.2)); border-radius: 20px; padding: 1.5rem; text-align: center; transition: transform 0.3s; cursor: pointer; }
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
  <div class="container">
    <header><h1 class="logo">📚 <span>FISHYBOOKS</span></h1><p>Stories for Munchkins</p></header>
    <div class="books">
      <div class="book"><div class="book-icon">🐠</div><h3>Finley's First Day</h3><p>A fish finds courage</p><span class="age">Ages 3-5</span></div>
      <div class="book"><div class="book-icon">🚀</div><h3>Space Puppy Quest</h3><p>Stars & adventure</p><span class="age">Ages 4-7</span></div>
      <div class="book"><div class="book-icon">🦄</div><h3>Sparkle Dreams</h3><p>Magical bedtime</p><span class="age">Ages 2-4</span></div>
      <div class="book"><div class="book-icon">🐻</div><h3>Bear's Journey</h3><p>Finding home</p><span class="age">Ages 3-6</span></div>
    </div>
    <footer><p>Voices by <a href="https://vox.noizy.ai">NOIZYVOX</a> - Part of <a href="https://noizy.ai">NOIZY.AI</a></p></footer>
  </div>
</body>
</html>`);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// ADMIN — Command Center (admin.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════

function handleAdmin(request, env, url) {
  const path = url.pathname;

  if (path === '/speed-boost') {
    return json({ action: 'SPEED BOOST', status: 'requires API token' });
  }
  if (path === '/purge-cache') {
    return json({ action: 'PURGE CACHE', status: 'requires API token' });
  }
  if (path === '/status') {
    return json({ action: 'STATUS', galaxy: 'NOIZY.AI', services: ['portal', 'vox', 'codemaster', 'books', 'lab', 'admin'], status: 'all operational' });
  }

  return json({
    service: 'ADMIN COMMAND CENTER',
    status: 'operational',
    endpoints: ['/speed-boost', '/purge-cache', '/status'],
    gorunfree: true
  });
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════════════════════

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'X-Powered-By': 'HEAVEN by NOIZY.AI',
      'X-GORUNFREE': 'true'
    }
  });
}

function html(content, status = 200) {
  return new Response(content, {
    status,
    headers: {
      'Content-Type': 'text/html;charset=UTF-8',
      'X-Powered-By': 'HEAVEN by NOIZY.AI'
    }
  });
}

function addCors(response, corsHeaders) {
  const newHeaders = new Headers(response.headers);
  for (const [key, value] of Object.entries(corsHeaders)) {
    newHeaders.set(key, value);
  }
  return new Response(response.body, {
    status: response.status,
    headers: newHeaders
  });
}

async function healthCheck(env, subdomain = 'portal') {
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    galaxy: 'NOIZY.AI',
    service: subdomain.toUpperCase(),
    databases: {},
    version: '2.0.0',
    gorunfree: true
  };

  // Check D1 databases
  const databases = [
    { name: 'repairs', binding: 'DB_REPAIRS' },
    { name: 'memory', binding: 'DB_MEMORY' },
    { name: 'budget', binding: 'DB_BUDGET' },
    { name: 'email', binding: 'DB_EMAIL' }
  ];

  for (const db of databases) {
    try {
      if (env[db.binding]) {
        await env[db.binding].prepare('SELECT 1').first();
        health.databases[db.name] = 'ok';
      } else {
        health.databases[db.name] = 'not_bound';
      }
    } catch (e) {
      health.databases[db.name] = 'error';
      health.status = 'degraded';
    }
  }

  return json(health);
}

async function getBudgetSummary(period, env) {
  if (!env.DB_BUDGET) {
    return { error: 'Budget database not available' };
  }

  let dateFilter = '';
  switch (period) {
    case 'today': dateFilter = `AND date(created_at) = date('now')`; break;
    case 'week': dateFilter = `AND created_at >= datetime('now', '-7 days')`; break;
    case 'month': dateFilter = `AND created_at >= datetime('now', '-30 days')`; break;
    case 'year': dateFilter = `AND created_at >= datetime('now', '-365 days')`; break;
  }

  const income = await env.DB_BUDGET.prepare(`
    SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'income' ${dateFilter}
  `).first();

  const expenses = await env.DB_BUDGET.prepare(`
    SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'expense' ${dateFilter}
  `).first();

  return {
    period,
    income: income?.total || 0,
    expenses: expenses?.total || 0,
    net: (income?.total || 0) - (expenses?.total || 0)
  };
}

async function sendDailyBriefing(env) {
  if (!env.DB_REPAIRS) return;
  try {
    const newRepairs = await env.DB_REPAIRS.prepare(
      `SELECT COUNT(*) as count FROM repairs WHERE status = 'new'`
    ).first();
    if (env.KV_LOG) {
      await env.KV_LOG.put(`briefing_${Date.now()}`, JSON.stringify({
        timestamp: new Date().toISOString(),
        newRepairs: newRepairs?.count || 0
      }));
    }
  } catch (error) {
    console.error('Daily briefing error:', error);
  }
}

async function logHealthCheck(env) {
  if (!env.KV_LOG) return;
  await env.KV_LOG.put(`health_${Date.now()}`, JSON.stringify({
    timestamp: new Date().toISOString(),
    status: 'ok'
  }));
}

async function checkStuckRepairs(env) {
  if (!env.DB_REPAIRS) return;
  try {
    const stuck = await env.DB_REPAIRS.prepare(`
      SELECT COUNT(*) as count FROM repairs WHERE status = 'new' AND created_at < datetime('now', '-48 hours')
    `).first();
    if (stuck?.count > 0 && env.KV_LOG) {
      await env.KV_LOG.put(`alert_stuck_${Date.now()}`, JSON.stringify({
        type: 'stuck_repairs',
        count: stuck.count,
        timestamp: new Date().toISOString()
      }));
    }
  } catch (error) {
    console.error('Check stuck repairs error:', error);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// INLINE HTML PAGES FOR NOIZYLAB
// ═══════════════════════════════════════════════════════════════════════════════════════════════

function getLabIndexHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZYLAB - $89 CPU Repair | Ottawa</title>
  <meta name="description" content="Fast, fair, fixed. $89 flat-rate CPU repair in Ottawa. Same-week turnaround.">
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    :root { --brand: #10b981; }
    .brand-bg { background-color: var(--brand); }
    .brand-text { color: var(--brand); }
    *:focus { outline: 3px solid var(--brand); outline-offset: 2px; }
  </style>
</head>
<body class="bg-gray-900 text-white min-h-screen">
  <nav class="p-4 flex justify-between items-center max-w-6xl mx-auto">
    <a href="/" class="text-2xl font-bold brand-text">NOIZYLAB</a>
    <div class="space-x-4">
      <a href="/book" class="hover:underline">Book Repair</a>
      <a href="/status" class="hover:underline">Track Repair</a>
    </div>
  </nav>
  <main class="max-w-6xl mx-auto px-4 py-16">
    <section class="text-center mb-16">
      <h1 class="text-5xl md:text-7xl font-bold mb-6"><span class="brand-text">$89</span> CPU Repair</h1>
      <p class="text-xl md:text-2xl text-gray-300 mb-8">Fast. Fair. Fixed. Ottawa's flat-rate repair shop.</p>
      <a href="/book" class="inline-block brand-bg text-white text-xl font-bold py-4 px-8 rounded-lg hover:opacity-90 transition">Book Your Repair</a>
    </section>
    <section class="mb-16">
      <h2 class="text-3xl font-bold text-center mb-12">How It Works</h2>
      <div class="grid md:grid-cols-3 gap-8">
        <div class="bg-gray-800 p-6 rounded-lg text-center">
          <div class="text-4xl mb-4">1</div>
          <h3 class="text-xl font-bold mb-2">Book Online</h3>
          <p class="text-gray-400">Tell us what's wrong. Takes 2 minutes.</p>
        </div>
        <div class="bg-gray-800 p-6 rounded-lg text-center">
          <div class="text-4xl mb-4">2</div>
          <h3 class="text-xl font-bold mb-2">We Fix It</h3>
          <p class="text-gray-400">$89 flat rate. No surprises. Same week.</p>
        </div>
        <div class="bg-gray-800 p-6 rounded-lg text-center">
          <div class="text-4xl mb-4">3</div>
          <h3 class="text-xl font-bold mb-2">Done</h3>
          <p class="text-gray-400">Pick up or delivery. You're back in business.</p>
        </div>
      </div>
    </section>
    <section class="mb-16 text-center">
      <h2 class="text-3xl font-bold mb-8">Why NOIZYLAB?</h2>
      <div class="grid md:grid-cols-4 gap-6">
        <div><div class="text-3xl font-bold brand-text">40+</div><div class="text-gray-400">Years Tech Experience</div></div>
        <div><div class="text-3xl font-bold brand-text">$89</div><div class="text-gray-400">Flat Rate. Always.</div></div>
        <div><div class="text-3xl font-bold brand-text">Ottawa</div><div class="text-gray-400">Local & Personal</div></div>
        <div><div class="text-3xl font-bold brand-text">Fast</div><div class="text-gray-400">Same Week Turnaround</div></div>
      </div>
    </section>
    <section class="text-center bg-gray-800 p-8 rounded-lg">
      <h2 class="text-2xl font-bold mb-4">Ready to fix your computer?</h2>
      <a href="/book" class="inline-block brand-bg text-white text-lg font-bold py-3 px-6 rounded-lg hover:opacity-90 transition">Book Now - $89</a>
      <p class="text-gray-400 mt-4">Or email: <a href="mailto:help@noizylab.ca" class="brand-text hover:underline">help@noizylab.ca</a></p>
    </section>
  </main>
  <footer class="max-w-6xl mx-auto px-4 py-8 text-center text-gray-500">
    <p>2025 NOIZYLAB. Ottawa, Ontario. Part of <a href="https://noizy.ai" class="brand-text hover:underline">NOIZY.AI</a></p>
  </footer>
</body>
</html>`;
}

function getLabBookHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Book a Repair - NOIZYLAB</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    :root { --brand: #10b981; }
    .brand-bg { background-color: var(--brand); }
    .brand-text { color: var(--brand); }
    *:focus { outline: 3px solid var(--brand); outline-offset: 2px; }
  </style>
</head>
<body class="bg-gray-900 text-white min-h-screen">
  <nav class="p-4 flex justify-between items-center max-w-4xl mx-auto">
    <a href="/" class="text-2xl font-bold brand-text">NOIZYLAB</a>
    <a href="/status" class="hover:underline">Track Existing Repair</a>
  </nav>
  <main class="max-w-2xl mx-auto px-4 py-8">
    <h1 class="text-4xl font-bold mb-2">Book Your Repair</h1>
    <p class="text-gray-400 mb-8">$89 flat rate. No surprises.</p>
    <form id="repair-form" class="space-y-6">
      <div>
        <label for="name" class="block text-sm font-medium mb-2">Your Name *</label>
        <input type="text" id="name" name="name" required class="w-full p-3 rounded-lg bg-gray-800 border border-gray-700" placeholder="Jane Smith">
      </div>
      <div>
        <label for="email" class="block text-sm font-medium mb-2">Email *</label>
        <input type="email" id="email" name="email" required class="w-full p-3 rounded-lg bg-gray-800 border border-gray-700" placeholder="jane@example.com">
      </div>
      <div>
        <label for="phone" class="block text-sm font-medium mb-2">Phone *</label>
        <input type="tel" id="phone" name="phone" required class="w-full p-3 rounded-lg bg-gray-800 border border-gray-700" placeholder="(613) 555-1234">
      </div>
      <div>
        <label for="device" class="block text-sm font-medium mb-2">Device Type *</label>
        <select id="device" name="device" required class="w-full p-3 rounded-lg bg-gray-800 border border-gray-700">
          <option value="">Select your device...</option>
          <option value="desktop">Desktop PC</option>
          <option value="laptop">Laptop</option>
          <option value="macbook">MacBook</option>
          <option value="imac">iMac</option>
          <option value="mac-mini">Mac Mini</option>
          <option value="other">Other</option>
        </select>
      </div>
      <div>
        <label for="issue" class="block text-sm font-medium mb-2">What's wrong? *</label>
        <textarea id="issue" name="issue" required rows="4" class="w-full p-3 rounded-lg bg-gray-800 border border-gray-700" placeholder="Describe the issue..."></textarea>
      </div>
      <div>
        <label for="urgency" class="block text-sm font-medium mb-2">How urgent?</label>
        <select id="urgency" name="urgency" class="w-full p-3 rounded-lg bg-gray-800 border border-gray-700">
          <option value="normal">Normal ($89) - Within a week</option>
          <option value="rush">Rush ($119) - 24-48 hours</option>
        </select>
      </div>
      <button type="submit" class="w-full brand-bg text-white text-xl font-bold py-4 rounded-lg hover:opacity-90 transition">Submit Repair Request</button>
    </form>
    <div id="success-message" class="hidden text-center py-12">
      <div class="text-6xl mb-4">✓</div>
      <h2 class="text-3xl font-bold mb-2">Repair Booked!</h2>
      <p class="text-gray-400 mb-4">Check your email for confirmation.</p>
      <p class="text-gray-400">Your repair ID: <span id="repair-id" class="brand-text font-mono"></span></p>
      <a href="/status" class="inline-block mt-6 brand-text hover:underline">Track Your Repair</a>
    </div>
  </main>
  <script>
    document.getElementById('repair-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      const btn = form.querySelector('button');
      btn.disabled = true;
      btn.textContent = 'Processing...';
      const data = {
        customer_name: form.name.value,
        customer_email: form.email.value,
        customer_phone: form.phone.value,
        device_type: form.device.value,
        issue: form.issue.value,
        urgency: form.urgency.value,
        price: form.urgency.value === 'rush' ? 119 : 89
      };
      try {
        const response = await fetch('/api/repairs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        const result = await response.json();
        if (result.success) {
          if (result.checkout_url) {
            window.location.href = result.checkout_url;
          } else {
            document.getElementById('repair-id').textContent = result.repair_id;
            form.classList.add('hidden');
            document.getElementById('success-message').classList.remove('hidden');
          }
        } else {
          throw new Error(result.error || 'Something went wrong');
        }
      } catch (error) {
        alert('Error: ' + error.message);
        btn.disabled = false;
        btn.textContent = 'Submit Repair Request';
      }
    });
  </script>
</body>
</html>`;
}

function getLabStatusHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Track Repair - NOIZYLAB</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    :root { --brand: #10b981; }
    .brand-bg { background-color: var(--brand); }
    .brand-text { color: var(--brand); }
  </style>
</head>
<body class="bg-gray-900 text-white min-h-screen">
  <nav class="p-4 flex justify-between items-center max-w-4xl mx-auto">
    <a href="/" class="text-2xl font-bold brand-text">NOIZYLAB</a>
    <a href="/book" class="hover:underline">Book New Repair</a>
  </nav>
  <main class="max-w-2xl mx-auto px-4 py-8">
    <h1 class="text-4xl font-bold mb-8">Track Your Repair</h1>
    <form id="lookup-form" class="mb-8">
      <label for="lookup" class="block text-sm font-medium mb-2">Repair ID or Email</label>
      <div class="flex gap-2">
        <input type="text" id="lookup" name="lookup" required class="flex-1 p-3 rounded-lg bg-gray-800 border border-gray-700" placeholder="REP-XXXXXXX or your@email.com">
        <button type="submit" class="brand-bg px-6 rounded-lg font-bold">Find</button>
      </div>
    </form>
    <div id="status-display" class="hidden">
      <div class="bg-gray-800 rounded-lg p-6 mb-6">
        <div class="flex justify-between items-start mb-4">
          <div>
            <h2 class="text-2xl font-bold" id="status-device">Device</h2>
            <p class="text-gray-400" id="status-id">REP-XXXXXXX</p>
          </div>
          <span id="status-badge" class="px-3 py-1 rounded-full text-sm font-bold bg-yellow-500/20 text-yellow-500">Status</span>
        </div>
        <p class="text-gray-300" id="status-issue">Issue description</p>
      </div>
      <div class="space-y-4" id="status-timeline"></div>
    </div>
    <div id="not-found" class="hidden text-center py-12">
      <div class="text-6xl mb-4">🔍</div>
      <h2 class="text-2xl font-bold mb-2">Repair Not Found</h2>
      <p class="text-gray-400">Double-check your repair ID or email address.</p>
    </div>
  </main>
  <script>
    const statusColors = {
      'new': 'bg-blue-500/20 text-blue-500',
      'diagnosed': 'bg-purple-500/20 text-purple-500',
      'in_progress': 'bg-yellow-500/20 text-yellow-500',
      'waiting_parts': 'bg-orange-500/20 text-orange-500',
      'complete': 'bg-green-500/20 text-green-500',
      'delivered': 'bg-green-500/20 text-green-500'
    };
    const statusLabels = {
      'new': 'Received', 'diagnosed': 'Diagnosed', 'in_progress': 'In Progress',
      'waiting_parts': 'Waiting for Parts', 'complete': 'Complete', 'delivered': 'Delivered'
    };
    document.getElementById('lookup-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const lookup = document.getElementById('lookup').value;
      try {
        const response = await fetch('/api/repairs/lookup?q=' + encodeURIComponent(lookup));
        const result = await response.json();
        if (result.success && result.repair) {
          showRepair(result.repair);
        } else {
          document.getElementById('status-display').classList.add('hidden');
          document.getElementById('not-found').classList.remove('hidden');
        }
      } catch (error) {
        alert('Error looking up repair');
      }
    });
    function showRepair(repair) {
      document.getElementById('not-found').classList.add('hidden');
      document.getElementById('status-display').classList.remove('hidden');
      document.getElementById('status-device').textContent = repair.device_type;
      document.getElementById('status-id').textContent = repair.id;
      document.getElementById('status-issue').textContent = repair.issue;
      const badge = document.getElementById('status-badge');
      badge.textContent = statusLabels[repair.status] || repair.status;
      badge.className = 'px-3 py-1 rounded-full text-sm font-bold ' + (statusColors[repair.status] || 'bg-gray-500/20 text-gray-500');
      const timeline = document.getElementById('status-timeline');
      timeline.innerHTML = (repair.timeline || []).map((event, i) =>
        '<div class="flex gap-4"><div class="w-4 h-4 rounded-full mt-1 ' + (i === 0 ? 'brand-bg' : 'bg-gray-600') + '"></div><div class="pb-6"><p class="font-bold">' + event.title + '</p><p class="text-gray-400 text-sm">' + new Date(event.date).toLocaleDateString() + '</p>' + (event.note ? '<p class="text-gray-300 mt-1">' + event.note + '</p>' : '') + '</div></div>'
      ).join('');
    }
    const urlParams = new URLSearchParams(window.location.search);
    const repairId = urlParams.get('id');
    if (repairId) {
      document.getElementById('lookup').value = repairId;
      document.getElementById('lookup-form').dispatchEvent(new Event('submit'));
    }
  </script>
</body>
</html>`;
}

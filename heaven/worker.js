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
 *   THE NOIZY.AI GALAXY — MASTER WORKER v2.0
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
 *     admin.noizy.ai       → 🔧 Command Center
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 */

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// SERVICE HANDLERS - Import from apps/
// ═══════════════════════════════════════════════════════════════════════════════════════════════

import { handleVox } from './apps/vox/worker.js';
import { handleLab } from './apps/lab/worker.js';
import { handleAdmin } from './apps/admin/worker.js';

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════════════════════

const SERVICES = {
  portal: { name: 'Galaxy Portal', emoji: '🌟' },
  vox: { name: 'NOIZYVOX', emoji: '🎤', description: 'Voice AI Guild' },
  codemaster: { name: 'CODEMASTER', emoji: '🖥️', description: 'Voice-First Infra' },
  books: { name: 'FISHYBOOKS', emoji: '📚', description: 'Audiobooks for Munchkins' },
  lab: { name: 'NOIZYLAB', emoji: '💻', description: '$89 CPU Repairs' },
  admin: { name: 'Command Center', emoji: '🔧' },
};

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-NOIZY-KEY, X-Request-ID',
  'Access-Control-Max-Age': '86400',
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// MAIN WORKER
// ═══════════════════════════════════════════════════════════════════════════════════════════════

export default {
  async fetch(request, env, ctx) {
    const startTime = Date.now();
    const requestId = generateRequestId();
    const url = new URL(request.url);

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return handleCorsPreFlight(request);
    }

    try {
      // Determine subdomain
      const subdomain = getSubdomain(url.hostname, url.pathname);

      // Universal health check
      if (url.pathname === '/health' || url.pathname === '/_health') {
        return handleHealthCheck(subdomain, requestId);
      }

      // Route to appropriate handler
      const response = await routeRequest(subdomain, request, env, url, requestId);

      // Add standard headers and log
      return addStandardHeaders(response, requestId, startTime, subdomain);
    } catch (error) {
      console.error(`[${requestId}] Error:`, error.message);
      return errorResponse(500, 'Internal server error', requestId);
    }
  },
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// ROUTING
// ═══════════════════════════════════════════════════════════════════════════════════════════════

function getSubdomain(hostname, pathname) {
  const parts = hostname.split('.');

  // Handle *.noizy.ai subdomains
  if (hostname.endsWith('noizy.ai')) {
    if (parts.length >= 3 && parts[0] !== 'www') {
      return parts[0];
    }
    return 'portal';
  }

  // Handle workers.dev for testing
  if (hostname.includes('workers.dev')) {
    const subPath = pathname.split('/')[1];
    if (['vox', 'codemaster', 'books', 'lab', 'admin'].includes(subPath)) {
      return subPath;
    }
  }

  return 'portal';
}

async function routeRequest(subdomain, request, env, url, requestId) {
  const context = { requestId, env, url, request };

  switch (subdomain) {
    case 'vox':
      return handleVox(request, env, url, context);
    case 'codemaster':
      return handleCodemaster(request, env, url, context);
    case 'books':
      return handleBooks(request, env, url, context);
    case 'lab':
      return handleLab(request, env, url, context);
    case 'admin':
      return handleAdmin(request, env, url, context);
    default:
      return handlePortal(request, env, url, context);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// 🌟 PORTAL — Galaxy Hub (noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════

function handlePortal(request, env, url, context) {
  if (url.pathname.startsWith('/api/')) {
    return json({
      service: 'PORTAL',
      status: 'operational',
      galaxy: 'NOIZY.AI',
      services: Object.entries(SERVICES).map(([key, val]) => ({
        id: key,
        ...val,
        url: key === 'portal' ? 'https://noizy.ai' : `https://${key}.noizy.ai`,
      })),
    }, context.requestId);
  }

  return html(getPortalHTML());
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// 🖥️ CODEMASTER — Voice-First Infrastructure (codemaster.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════

function handleCodemaster(request, env, url, context) {
  const path = url.pathname;

  // API endpoints
  if (path.startsWith('/api/')) {
    const route = path.replace('/api/', '');

    if (route === 'commands') {
      return json({
        service: 'CODEMASTER',
        commands: [
          { voice: 'speed boost', action: 'Enable all Cloudflare optimizations' },
          { voice: 'purge cache', action: 'Clear entire CDN cache' },
          { voice: 'show DNS', action: 'List all DNS records' },
          { voice: 'deploy', action: 'Deploy latest changes' },
          { voice: 'status', action: 'Show service health' },
        ],
      }, context.requestId);
    }

    if (route === 'execute' && request.method === 'POST') {
      return json({
        success: true,
        message: 'Command received',
        note: 'Connect CF_API_TOKEN for live execution',
      }, context.requestId);
    }

    return json({
      service: 'CODEMASTER',
      status: 'operational',
      tagline: 'One Command. Total Control.',
    }, context.requestId);
  }

  return html(getCodemasterHTML());
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// 📚 FISHYBOOKS — Audiobooks (books.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════

function handleBooks(request, env, url, context) {
  const path = url.pathname;

  // API endpoints
  if (path.startsWith('/api/')) {
    const route = path.replace('/api/', '');

    if (route === 'catalog' || route === 'books') {
      return json({
        service: 'FISHYBOOKS',
        books: [
          { id: 'finley', title: "Finley's First Day", ages: '3-5', emoji: '🐠', description: 'A fish finds courage on their first day of school' },
          { id: 'space-puppy', title: 'Space Puppy Quest', ages: '4-7', emoji: '🚀🐕', description: 'An adventurous puppy explores the stars' },
          { id: 'sparkle-dreams', title: 'Sparkle Dreams', ages: '2-4', emoji: '🦄✨', description: 'Magical bedtime stories for little dreamers' },
          { id: 'bears-journey', title: "Bear's Journey", ages: '3-6', emoji: '🐻🌲', description: 'A gentle bear finds their way home' },
        ],
        powered_by: 'NOIZYVOX',
      }, context.requestId);
    }

    return json({
      service: 'FISHYBOOKS',
      status: 'operational',
      tagline: 'Stories for Munchkins',
    }, context.requestId);
  }

  return html(getBooksHTML());
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// HEALTH CHECK
// ═══════════════════════════════════════════════════════════════════════════════════════════════

function handleHealthCheck(subdomain, requestId) {
  return json({
    galaxy: 'NOIZY.AI',
    service: SERVICES[subdomain]?.name || 'UNKNOWN',
    status: 'operational',
    timestamp: new Date().toISOString(),
    requestId,
    routes: Object.entries(SERVICES).reduce((acc, [key, val]) => {
      acc[key === 'portal' ? 'noizy.ai' : `${key}.noizy.ai`] = val.name;
      return acc;
    }, {}),
    gorunfree: true,
  }, requestId);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// CORS HANDLING
// ═══════════════════════════════════════════════════════════════════════════════════════════════

function handleCorsPreFlight(request) {
  const origin = request.headers.get('Origin') || '*';
  return new Response(null, {
    status: 204,
    headers: {
      ...CORS_HEADERS,
      'Access-Control-Allow-Origin': origin,
    },
  });
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// RESPONSE HELPERS
// ═══════════════════════════════════════════════════════════════════════════════════════════════

function json(data, requestId, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Request-ID': requestId,
    },
  });
}

function html(content, status = 200) {
  return new Response(content, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
    },
  });
}

function errorResponse(status, message, requestId) {
  return json({
    success: false,
    error: { code: status, message },
    requestId,
    timestamp: new Date().toISOString(),
  }, requestId, status);
}

function addStandardHeaders(response, requestId, startTime, subdomain) {
  const newHeaders = new Headers(response.headers);

  // Add standard headers
  newHeaders.set('X-Request-ID', requestId);
  newHeaders.set('X-Response-Time', `${Date.now() - startTime}ms`);
  newHeaders.set('X-Powered-By', 'HEAVEN by NOIZY.AI');
  newHeaders.set('X-Service', subdomain.toUpperCase());
  newHeaders.set('X-GORUNFREE', 'true');

  // Add security headers
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    newHeaders.set(key, value);
  }

  // Add CORS headers
  for (const [key, value] of Object.entries(CORS_HEADERS)) {
    if (!newHeaders.has(key)) {
      newHeaders.set(key, value);
    }
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders,
  });
}

function generateRequestId() {
  return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// HTML TEMPLATES
// ═══════════════════════════════════════════════════════════════════════════════════════════════

function getPortalHTML() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZY.AI — Where Sound is the Soul of Everything</title>
  <meta name="description" content="The voice-first galaxy of interconnected products. NOIZYVOX, CODEMASTER, FISHYBOOKS, NOIZYLAB - powered by 40 years of Fish Music Inc.">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    :root { --bg: #050510; --text: #fff; --vox: #ff3366; --code: #00ff88; --books: #ff9500; --lab: #00aaff; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: var(--bg); color: var(--text); min-height: 100vh; overflow-x: hidden; }
    .stars { position: fixed; inset: 0; background-image: radial-gradient(2px 2px at 20px 30px, #fff3, transparent), radial-gradient(2px 2px at 40px 70px, #fff2, transparent), radial-gradient(1px 1px at 90px 40px, #fff3, transparent), radial-gradient(1px 1px at 130px 80px, #fff2, transparent), radial-gradient(2px 2px at 160px 120px, #fff3, transparent); background-size: 200px 200px; animation: twinkle 4s ease-in-out infinite; pointer-events: none; z-index: 0; }
    @keyframes twinkle { 0%, 100% { opacity: 0.5; } 50% { opacity: 1; } }
    @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-20px); } }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.7; } }
    header { position: relative; z-index: 1; text-align: center; padding: 4rem 2rem 2rem; }
    .logo { font-size: clamp(3rem, 10vw, 5rem); font-weight: 900; background: linear-gradient(135deg, var(--vox), #8855ff, var(--code)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; animation: float 6s ease-in-out infinite; display: inline-block; }
    .tagline { font-size: clamp(1rem, 3vw, 1.5rem); opacity: 0.8; margin-top: 1rem; }
    .galaxy { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 2rem; padding: 2rem; max-width: 1200px; margin: 0 auto; position: relative; z-index: 1; }
    .planet { background: rgba(255,255,255,0.03); border-radius: 30px; padding: 2.5rem; text-align: center; text-decoration: none; color: var(--text); transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); border: 2px solid transparent; position: relative; overflow: hidden; }
    .planet::before { content: ''; position: absolute; inset: 0; background: radial-gradient(circle at 50% 0%, var(--glow), transparent 70%); opacity: 0; transition: opacity 0.4s; }
    .planet:hover { transform: translateY(-10px) scale(1.02); border-color: var(--glow); box-shadow: 0 20px 60px -20px var(--glow); }
    .planet:hover::before { opacity: 0.15; }
    .planet.vox { --glow: var(--vox); } .planet.vox h2 { color: var(--vox); }
    .planet.code { --glow: var(--code); } .planet.code h2 { color: var(--code); }
    .planet.books { --glow: var(--books); } .planet.books h2 { color: var(--books); }
    .planet.lab { --glow: var(--lab); } .planet.lab h2 { color: var(--lab); }
    .planet-icon { font-size: 4rem; margin-bottom: 1rem; display: block; transition: transform 0.4s; }
    .planet:hover .planet-icon { transform: scale(1.1) rotate(-5deg); }
    .planet h2 { font-size: 1.8rem; margin-bottom: 0.5rem; position: relative; z-index: 1; }
    .planet p { opacity: 0.7; position: relative; z-index: 1; }
    .vault { text-align: center; padding: 4rem 2rem; position: relative; z-index: 1; }
    .vault h2 { font-size: 2rem; margin-bottom: 1rem; }
    .credits { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.5rem; max-width: 800px; margin: 1rem auto; }
    .credit { padding: 0.4rem 0.8rem; background: rgba(255,255,255,0.05); border-radius: 20px; font-size: 0.85rem; opacity: 0.6; transition: all 0.3s; }
    .credit:hover { opacity: 1; background: rgba(255,255,255,0.1); }
    footer { text-align: center; padding: 3rem 2rem; border-top: 1px solid rgba(255,255,255,0.1); position: relative; z-index: 1; }
    footer p { opacity: 0.5; margin: 0.5rem 0; }
    footer a { color: var(--code); text-decoration: none; }
    .gorunfree { font-size: 2rem; font-weight: 900; background: linear-gradient(135deg, var(--code), var(--vox)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; margin-top: 1rem; animation: pulse 3s ease-in-out infinite; }
    .status { display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.5rem 1rem; background: rgba(0,255,136,0.1); border-radius: 50px; margin-top: 1rem; font-size: 0.9rem; }
    .status-dot { width: 8px; height: 8px; background: var(--code); border-radius: 50%; animation: pulse 2s ease-in-out infinite; }
  </style>
</head>
<body>
  <div class="stars"></div>
  <header>
    <h1 class="logo">NOIZY.AI</h1>
    <p class="tagline">Where Sound is the Soul of Everything</p>
    <div class="status"><span class="status-dot"></span> All Systems Operational</div>
  </header>
  <section class="galaxy">
    <a href="https://vox.noizy.ai" class="planet vox">
      <span class="planet-icon">🎤</span>
      <h2>NOIZYVOX</h2>
      <p>Voice AI Guild • 75/25 Artist Split</p>
    </a>
    <a href="https://codemaster.noizy.ai" class="planet code">
      <span class="planet-icon">🖥️</span>
      <h2>CODEMASTER</h2>
      <p>Voice-First Infrastructure Control</p>
    </a>
    <a href="https://books.noizy.ai" class="planet books">
      <span class="planet-icon">📚</span>
      <h2>FISHYBOOKS</h2>
      <p>Audiobooks for Munchkins</p>
    </a>
    <a href="https://lab.noizy.ai" class="planet lab">
      <span class="planet-icon">💻</span>
      <h2>NOIZYLAB</h2>
      <p>$89 Flat Rate CPU Repairs</p>
    </a>
  </section>
  <section class="vault">
    <h2>🐟 Powered by Fish Music Inc.</h2>
    <p style="opacity:0.7;">40 years of professional audio for film, animation & gaming</p>
    <div class="credits">
      <span class="credit">Ed Edd n Eddy</span>
      <span class="credit">Dragon Tales</span>
      <span class="credit">Johnny Test</span>
      <span class="credit">Transformers</span>
      <span class="credit">Barbie Films</span>
      <span class="credit">Bratz</span>
      <span class="credit">Krypto</span>
      <span class="credit">Madeline</span>
      <span class="credit">+ Hundreds More</span>
    </div>
  </section>
  <footer>
    <p>Built by Rob Plowman • C3 injury • Still creating</p>
    <p>Voice-first. Accessibility-native. No excuses.</p>
    <div class="gorunfree">GORUNFREE</div>
  </footer>
</body>
</html>`;
}

function getCodemasterHTML() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CODEMASTER — Voice-First Infrastructure Control</title>
  <meta name="description" content="Control your entire infrastructure with voice commands. One command. Total control. Zero friction.">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    :root { --bg: #0a0a0a; --text: #fff; --accent: #00ff88; --accent2: #ff3366; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: var(--bg); color: var(--text); min-height: 100vh; }
    .bg { position: fixed; inset: 0; background: radial-gradient(circle at 20% 50%, rgba(0,255,136,0.1) 0%, transparent 50%), radial-gradient(circle at 80% 50%, rgba(255,51,102,0.1) 0%, transparent 50%); pointer-events: none; }
    .container { position: relative; z-index: 1; max-width: 900px; margin: 0 auto; padding: 2rem; }
    .hero { min-height: 90vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
    .logo { font-size: clamp(2.5rem, 8vw, 4rem); font-weight: 900; background: linear-gradient(135deg, var(--accent), var(--accent2)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
    .tagline { font-size: 1.3rem; opacity: 0.8; margin: 1rem 0 2rem; }
    .demo { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); border-radius: 20px; padding: 2rem; width: 100%; max-width: 500px; }
    .demo-label { font-size: 0.9rem; opacity: 0.6; margin-bottom: 0.5rem; text-align: left; }
    .demo input { width: 100%; padding: 1rem 1.5rem; border-radius: 50px; border: 2px solid rgba(255,255,255,0.1); background: rgba(0,0,0,0.5); color: #fff; font-size: 1rem; transition: all 0.3s; }
    .demo input:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 20px rgba(0,255,136,0.2); }
    .demo input::placeholder { color: rgba(255,255,255,0.4); }
    .output { margin-top: 1rem; padding: 1rem; background: rgba(0,0,0,0.3); border-radius: 10px; color: var(--accent); font-family: 'SF Mono', Monaco, monospace; min-height: 60px; font-size: 0.9rem; line-height: 1.6; }
    .commands { display: grid; gap: 0.5rem; margin-top: 1.5rem; text-align: left; }
    .cmd { padding: 0.75rem 1rem; background: rgba(255,255,255,0.03); border-radius: 8px; font-size: 0.85rem; display: flex; justify-content: space-between; align-items: center; transition: all 0.3s; cursor: pointer; }
    .cmd:hover { background: rgba(0,255,136,0.1); }
    .cmd-voice { color: var(--accent); font-family: monospace; }
    .cmd-action { opacity: 0.6; font-size: 0.8rem; }
    .features { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin: 3rem 0; text-align: center; }
    .feat { padding: 1.5rem 1rem; background: rgba(255,255,255,0.02); border-radius: 15px; transition: all 0.3s; }
    .feat:hover { background: rgba(255,255,255,0.05); transform: translateY(-5px); }
    .feat-icon { font-size: 2.5rem; margin-bottom: 0.5rem; }
    .feat p { font-size: 0.9rem; opacity: 0.7; margin-top: 0.3rem; }
    footer { text-align: center; padding: 2rem; border-top: 1px solid rgba(255,255,255,0.1); margin-top: 2rem; }
    footer a { color: var(--accent); text-decoration: none; }
    @media (max-width: 600px) { .features { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <div class="bg"></div>
  <div class="container">
    <section class="hero">
      <h1 class="logo">🖥️ CODEMASTER</h1>
      <p class="tagline">One command. Total control. Zero friction.</p>
      <div class="demo">
        <div class="demo-label">Try a voice command:</div>
        <input type="text" placeholder="speed boost my site" id="cmd" autocomplete="off">
        <div class="output" id="out">Waiting for command...</div>
        <div class="commands">
          <div class="cmd" onclick="runCommand('speed boost')"><span class="cmd-voice">"speed boost"</span><span class="cmd-action">Enable optimizations</span></div>
          <div class="cmd" onclick="runCommand('purge cache')"><span class="cmd-voice">"purge cache"</span><span class="cmd-action">Clear CDN cache</span></div>
          <div class="cmd" onclick="runCommand('show status')"><span class="cmd-voice">"show status"</span><span class="cmd-action">Service health</span></div>
        </div>
      </div>
    </section>
    <div class="features">
      <div class="feat"><div class="feat-icon">🎤</div><p>Voice-First</p></div>
      <div class="feat"><div class="feat-icon">⚡</div><p>Instant Execute</p></div>
      <div class="feat"><div class="feat-icon">♿</div><p>Fully Accessible</p></div>
    </div>
    <footer><p>Part of <a href="https://noizy.ai">NOIZY.AI</a> Galaxy</p></footer>
  </div>
  <script>
    const responses = {
      'speed boost': '🚀 Speed boost activated!\\n\\n✓ Brotli compression enabled\\n✓ HTTP/3 enabled\\n✓ Edge caching optimized\\n✓ Image optimization on\\n✓ Minification enabled\\n\\n16 optimizations applied.',
      'purge cache': '🧹 Cache purged!\\n\\nAll cached assets cleared.\\nFresh content will be served.',
      'show status': '✅ All systems operational\\n\\n• Portal: healthy\\n• NOIZYVOX: healthy\\n• CODEMASTER: healthy\\n• FISHYBOOKS: healthy\\n• NOIZYLAB: healthy',
      'deploy': '🚀 Deploying...\\n\\n✓ Build successful\\n✓ Tests passed\\n✓ Deployed to edge\\n\\nLive in 47 locations.'
    };
    function runCommand(cmd) {
      document.getElementById('cmd').value = cmd;
      const out = document.getElementById('out');
      out.textContent = 'Processing...';
      setTimeout(() => {
        const key = Object.keys(responses).find(k => cmd.toLowerCase().includes(k));
        out.textContent = responses[key] || '❓ Unknown command. Try "speed boost", "purge cache", or "show status".';
      }, 500);
    }
    document.getElementById('cmd').addEventListener('keypress', e => {
      if (e.key === 'Enter') runCommand(e.target.value);
    });
  </script>
</body>
</html>`;
}

function getBooksHTML() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>FISHYBOOKS — Stories for Munchkins</title>
  <meta name="description" content="Magical audiobooks for children ages 2-7. Voiced by NOIZYVOX AI artists. Bedtime stories, adventures, and dreams.">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    :root { --bg: #0f1629; --bg2: #1e1b4b; --text: #fff; --accent: #ff9500; --accent2: #ffcc00; }
    body { font-family: 'Comic Sans MS', 'Chalkboard SE', cursive, sans-serif; background: linear-gradient(180deg, var(--bg), var(--bg2)); color: var(--text); min-height: 100vh; }
    .stars { position: fixed; inset: 0; background-image: radial-gradient(2px 2px at 20px 30px, white, transparent), radial-gradient(2px 2px at 80px 50px, white, transparent), radial-gradient(1px 1px at 90px 40px, white, transparent), radial-gradient(2px 2px at 150px 90px, white, transparent); background-size: 200px 200px; animation: twinkle 5s ease-in-out infinite; pointer-events: none; }
    @keyframes twinkle { 0%, 100% { opacity: 0.4; } 50% { opacity: 0.9; } }
    @keyframes bounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
    .container { position: relative; z-index: 1; max-width: 1000px; margin: 0 auto; padding: 2rem; }
    header { text-align: center; padding: 3rem 0 2rem; }
    .logo { font-size: clamp(2.5rem, 8vw, 3.5rem); display: inline-flex; align-items: center; gap: 0.5rem; }
    .logo span { background: linear-gradient(135deg, var(--accent), var(--accent2)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
    .logo-emoji { animation: bounce 2s ease-in-out infinite; }
    header p { font-size: 1.2rem; opacity: 0.8; margin-top: 0.5rem; }
    .books { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1.5rem; margin: 2rem 0; }
    .book { background: linear-gradient(135deg, rgba(139,92,246,0.2), rgba(236,72,153,0.2)); border-radius: 25px; padding: 2rem 1.5rem; text-align: center; transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); cursor: pointer; border: 2px solid transparent; }
    .book:hover { transform: translateY(-15px) rotate(-3deg); border-color: var(--accent); box-shadow: 0 20px 40px -15px rgba(255,149,0,0.3); }
    .book-icon { font-size: 4rem; margin-bottom: 1rem; display: block; }
    .book h3 { font-size: 1.1rem; margin: 0.5rem 0; color: var(--accent2); }
    .book p { font-size: 0.9rem; opacity: 0.7; margin-bottom: 0.75rem; }
    .age { display: inline-block; background: var(--accent); color: #000; padding: 0.3rem 0.8rem; border-radius: 20px; font-size: 0.75rem; font-weight: bold; }
    .play-btn { margin-top: 1rem; padding: 0.6rem 1.2rem; background: rgba(255,255,255,0.1); border: none; border-radius: 20px; color: #fff; font-size: 0.85rem; cursor: pointer; transition: all 0.3s; }
    .play-btn:hover { background: var(--accent); color: #000; }
    .coming-soon { text-align: center; padding: 3rem 2rem; background: rgba(255,255,255,0.03); border-radius: 20px; margin: 2rem 0; }
    .coming-soon h3 { color: var(--accent); margin-bottom: 0.5rem; }
    footer { text-align: center; padding: 2rem; }
    footer a { color: var(--accent); text-decoration: none; }
    footer p { opacity: 0.7; margin: 0.3rem 0; }
  </style>
</head>
<body>
  <div class="stars"></div>
  <div class="container">
    <header>
      <h1 class="logo"><span class="logo-emoji">📚</span> <span>FISHYBOOKS</span></h1>
      <p>Stories for Munchkins ✨</p>
    </header>
    <div class="books">
      <div class="book">
        <span class="book-icon">🐠</span>
        <h3>Finley's First Day</h3>
        <p>A little fish finds courage</p>
        <span class="age">Ages 3-5</span>
        <button class="play-btn">▶ Listen</button>
      </div>
      <div class="book">
        <span class="book-icon">🚀🐕</span>
        <h3>Space Puppy Quest</h3>
        <p>Stars & adventure await</p>
        <span class="age">Ages 4-7</span>
        <button class="play-btn">▶ Listen</button>
      </div>
      <div class="book">
        <span class="book-icon">🦄✨</span>
        <h3>Sparkle Dreams</h3>
        <p>Magical bedtime tales</p>
        <span class="age">Ages 2-4</span>
        <button class="play-btn">▶ Listen</button>
      </div>
      <div class="book">
        <span class="book-icon">🐻🌲</span>
        <h3>Bear's Journey</h3>
        <p>Finding the way home</p>
        <span class="age">Ages 3-6</span>
        <button class="play-btn">▶ Listen</button>
      </div>
    </div>
    <div class="coming-soon">
      <h3>🎉 More Stories Coming!</h3>
      <p>New adventures every month, voiced by NOIZYVOX artists</p>
    </div>
    <footer>
      <p>Voices by <a href="https://vox.noizy.ai">NOIZYVOX</a></p>
      <p>Part of the <a href="https://noizy.ai">NOIZY.AI</a> Galaxy</p>
    </footer>
  </div>
</body>
</html>`;
}

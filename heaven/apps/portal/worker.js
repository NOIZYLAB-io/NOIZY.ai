/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   N O I Z Y . A I   G A L A X Y   P O R T A L  v2.0
 *
 *   "Where Sound is the Soul of Everything"
 *
 *   The MASTER WORKER that routes all NOIZY.AI traffic.
 *   Handles all subdomains with shared utilities for:
 *   - Rate limiting
 *   - CORS
 *   - Input validation
 *   - Database integration
 *   - Structured logging
 *
 *   Routes:
 *     noizy.ai             → Galaxy Portal
 *     vox.noizy.ai         → NOIZYVOX (Voice AI Guild)
 *     codemaster.noizy.ai  → CODEMASTER (Voice Infrastructure)
 *     books.noizy.ai       → FISHYBOOKS (Audiobooks)
 *     lab.noizy.ai         → NOIZYLAB (CPU Repairs)
 *     admin.noizy.ai       → Command Center
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import {
  // Response helpers
  jsonResponse,
  htmlResponse,
  errorResponse,
  successResponse,
  healthResponse,

  // Security
  handleCors,
  applyRateLimit,
  verifyAuth,

  // Validation
  validateEmail,
  validateCommand,
  sanitizeString,
  parseJsonBody,

  // Commands
  parseCommand,
  getAvailableCommands,

  // Routing
  getSubdomain,

  // Logging
  logInfo,
  logError,
  createRequestLogger,

  // Constants
  VERSION,
  GALAXY,
  SERVICES,
} from '../../packages/core/index.js';

import {
  createRepair,
  upsertArtist,
  addSignup,
  logApiRequest,
} from '../../packages/core/database.js';

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN WORKER
// ═══════════════════════════════════════════════════════════════════════════════

export default {
  async fetch(request, env, ctx) {
    const startTime = Date.now();
    const url = new URL(request.url);
    const path = url.pathname;
    const subdomain = getSubdomain(url.hostname);

    // Handle CORS preflight
    const corsResponse = handleCors(request);
    if (corsResponse) return corsResponse;

    // Apply rate limiting (skip for health checks)
    if (!path.includes('/health')) {
      const rateLimitResponse = applyRateLimit(request, {
        maxRequests: parseInt(env.RATE_LIMIT_REQUESTS || '100'),
        windowMs: parseInt(env.RATE_LIMIT_WINDOW_MS || '60000'),
      });
      if (rateLimitResponse) return rateLimitResponse;
    }

    try {
      // Universal health check
      if (path === '/health' || path === '/_health') {
        return healthResponse(subdomain.toUpperCase(), {
          routes: {
            'noizy.ai': 'Galaxy Portal',
            'vox.noizy.ai': 'NOIZYVOX - Voice AI Guild',
            'codemaster.noizy.ai': 'CODEMASTER - Voice Infrastructure',
            'books.noizy.ai': 'FISHYBOOKS - Audiobooks',
            'lab.noizy.ai': 'NOIZYLAB - CPU Repairs',
            'admin.noizy.ai': 'Command Center',
          },
        });
      }

      // Route to handler
      let response;
      switch (subdomain) {
        case 'vox':
          response = await handleVox(request, env, url);
          break;
        case 'codemaster':
          response = await handleCodemaster(request, env, url);
          break;
        case 'books':
          response = await handleBooks(request, env, url);
          break;
        case 'lab':
          response = await handleLab(request, env, url);
          break;
        case 'admin':
          response = await handleAdmin(request, env, url);
          break;
        default:
          response = await handlePortal(request, env, url);
      }

      // Log request (async, don't await)
      if (env.DB_MEMORY) {
        ctx.waitUntil(
          logApiRequest(env.DB_MEMORY, {
            service: subdomain,
            method: request.method,
            path: url.pathname,
            clientIp: request.headers.get('CF-Connecting-IP'),
            userAgent: request.headers.get('User-Agent'),
            statusCode: response.status,
            responseTimeMs: Date.now() - startTime,
          })
        );
      }

      return response;
    } catch (error) {
      logError('Request handler failed', error, { path, subdomain });
      return errorResponse('Internal server error', 500, {
        requestId: crypto.randomUUID(),
      });
    }
  },
};

// ═══════════════════════════════════════════════════════════════════════════════
// PORTAL HANDLER (noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════

async function handlePortal(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    const route = url.pathname.replace('/api/', '');

    switch (route) {
      case 'status':
        return jsonResponse({
          service: 'PORTAL',
          galaxy: GALAXY,
          version: VERSION,
          status: 'operational',
          services: Object.keys(SERVICES),
        });

      case 'signup':
        if (request.method !== 'POST') {
          return errorResponse('POST required', 405);
        }
        const { success: parseSuccess, data: body } = await parseJsonBody(request);
        if (!parseSuccess) {
          return errorResponse('Invalid JSON body', 400);
        }
        const emailResult = validateEmail(body.email);
        if (!emailResult.valid) {
          return errorResponse(emailResult.error, 400);
        }
        if (env.DB_MEMORY) {
          const result = await addSignup(env.DB_MEMORY, {
            email: emailResult.email,
            name: body.name,
            source: 'portal',
            referrer: request.headers.get('Referer'),
          });
          return result.success
            ? successResponse('Welcome to the NOIZY.AI galaxy!')
            : errorResponse('Failed to save signup', 500);
        }
        return successResponse('Welcome to NOIZY.AI!');

      default:
        return errorResponse('Not found', 404);
    }
  }

  return htmlResponse(renderPortalPage());
}

// ═══════════════════════════════════════════════════════════════════════════════
// NOIZYVOX HANDLER (vox.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════

async function handleVox(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    const route = url.pathname.replace('/api/', '');

    switch (route) {
      case 'join':
        if (request.method !== 'POST') {
          return errorResponse('POST required', 405);
        }
        const { success: parseSuccess, data: body } = await parseJsonBody(request);
        if (!parseSuccess) {
          return errorResponse('Invalid JSON body', 400);
        }
        const emailResult = validateEmail(body.email);
        if (!emailResult.valid) {
          return errorResponse(emailResult.error, 400);
        }
        if (env.DB_MEMORY) {
          const result = await upsertArtist(env.DB_MEMORY, {
            email: emailResult.email,
            displayName: sanitizeString(body.name || 'New Artist'),
            voiceStyle: body.voiceStyle,
          });
          if (result.success) {
            await addSignup(env.DB_MEMORY, {
              email: emailResult.email,
              source: 'vox',
              interestType: 'artist',
            });
          }
          return result.success
            ? successResponse('Welcome to the Voice AI Guild!', { artistId: result.artistId })
            : errorResponse('Failed to join guild', 500);
        }
        return successResponse('Welcome to the Voice AI Guild!');

      case 'artists':
        return jsonResponse({
          artists: [],
          note: 'Artist catalog - connect D1 for live data',
          split: '75/25 - Artists First',
        });

      case 'voices':
        return jsonResponse({
          voices: [],
          categories: ['narration', 'character', 'commercial', 'audiobook'],
          note: 'Voice catalog coming soon',
        });

      case 'status':
        return jsonResponse({
          service: 'NOIZYVOX',
          status: 'operational',
          tagline: 'Your Voice. Your Rules. Your Future.',
          split: '75/25',
        });

      default:
        return errorResponse('Not found', 404);
    }
  }

  return htmlResponse(renderVoxPage());
}

// ═══════════════════════════════════════════════════════════════════════════════
// CODEMASTER HANDLER (codemaster.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════

async function handleCodemaster(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    const route = url.pathname.replace('/api/', '');

    switch (route) {
      case 'command':
        if (request.method !== 'POST') {
          return errorResponse('POST required', 405);
        }
        const { success: parseSuccess, data: body } = await parseJsonBody(request);
        if (!parseSuccess) {
          return errorResponse('Invalid JSON body', 400);
        }
        const input = body.command || body.text || body.input || '';
        const validation = validateCommand(input);
        if (!validation.valid) {
          return errorResponse(validation.error, 400);
        }
        const parsed = parseCommand(input);
        if (!parsed) {
          return jsonResponse({
            understood: false,
            input,
            message: "I didn't understand that. Try: 'speed boost', 'purge cache', or 'help'",
            suggestions: getAvailableCommands().map(c => c.examples[0]),
          });
        }
        return jsonResponse({
          understood: true,
          input,
          command: parsed.name,
          action: parsed.action,
          message: parsed.response,
          executed: false,
          note: 'Demo mode - configure ADMIN_SECRET and CF_API_TOKEN to execute',
        });

      case 'commands':
        return jsonResponse({
          commands: getAvailableCommands(),
        });

      case 'waitlist':
        if (request.method !== 'POST') {
          return errorResponse('POST required', 405);
        }
        const { data: waitlistBody } = await parseJsonBody(request);
        const emailResult = validateEmail(waitlistBody?.email);
        if (!emailResult.valid) {
          return errorResponse(emailResult.error, 400);
        }
        if (env.DB_MEMORY) {
          await addSignup(env.DB_MEMORY, {
            email: emailResult.email,
            source: 'codemaster',
            interestType: 'developer',
          });
        }
        return successResponse("You're on the list! We'll notify you when CODEMASTER launches.");

      case 'status':
        return jsonResponse({
          service: 'CODEMASTER',
          version: VERSION,
          status: 'operational',
          tagline: 'One Command. Total Control.',
        });

      default:
        return errorResponse('Not found', 404);
    }
  }

  if (url.pathname === '/console' || url.pathname === '/demo') {
    return htmlResponse(renderConsolePage());
  }

  return htmlResponse(renderCodemasterPage());
}

// ═══════════════════════════════════════════════════════════════════════════════
// FISHYBOOKS HANDLER (books.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════

async function handleBooks(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    const route = url.pathname.replace('/api/', '');

    switch (route) {
      case 'books':
        return jsonResponse({
          books: [
            { id: 1, title: "Finley's First Day", category: 'adventure', age: '3-5', duration: '8:00' },
            { id: 2, title: 'Space Puppy Quest', category: 'science', age: '4-7', duration: '12:00' },
            { id: 3, title: 'Sparkle Dreams', category: 'bedtime', age: '2-4', duration: '6:00' },
            { id: 4, title: "Bear's Big Journey", category: 'adventure', age: '3-6', duration: '10:00' },
          ],
          note: 'Demo catalog - more coming!',
        });

      case 'narrators':
        return jsonResponse({
          narrators: [
            { id: 1, name: 'Grandma Rose', style: 'warm', voiceId: 'vox_warm_01' },
            { id: 2, name: 'Captain Dan', style: 'adventure', voiceId: 'vox_adventure_01' },
            { id: 3, name: 'Sleepy Sarah', style: 'bedtime', voiceId: 'vox_calm_01' },
          ],
          poweredBy: 'NOIZYVOX',
        });

      case 'status':
        return jsonResponse({
          service: 'FISHYBOOKS',
          status: 'operational',
          tagline: 'Stories for Munchkins',
          poweredBy: ['NOIZYVOX', 'THE AQUARIUM'],
        });

      default:
        return errorResponse('Not found', 404);
    }
  }

  return htmlResponse(renderBooksPage());
}

// ═══════════════════════════════════════════════════════════════════════════════
// NOIZYLAB HANDLER (lab.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════

async function handleLab(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    const route = url.pathname.replace('/api/', '');

    switch (route) {
      case 'book':
        if (request.method !== 'POST') {
          return errorResponse('POST required', 405);
        }
        const { success: parseSuccess, data: body } = await parseJsonBody(request);
        if (!parseSuccess) {
          return errorResponse('Invalid JSON body', 400);
        }
        const emailResult = validateEmail(body.email);
        if (!emailResult.valid) {
          return errorResponse(emailResult.error, 400);
        }
        if (!body.deviceType || !body.issue) {
          return errorResponse('deviceType and issue are required', 400);
        }
        if (env.DB_REPAIRS) {
          const result = await createRepair(env.DB_REPAIRS, {
            customerName: sanitizeString(body.name || 'Customer'),
            customerEmail: emailResult.email,
            customerPhone: body.phone,
            deviceType: body.deviceType,
            deviceBrand: body.brand,
            issueDescription: sanitizeString(body.issue),
            issueCategory: body.category,
            serviceType: body.serviceType || 'standard',
            preferredDate: body.preferredDate,
            preferredTime: body.preferredTime,
          });
          if (result.success) {
            return successResponse('Repair booked successfully!', {
              repairId: result.repairId,
              price: result.price,
              serviceType: body.serviceType || 'standard',
            });
          }
          return errorResponse(result.error || 'Failed to book repair', 500);
        }
        return successResponse('Repair request received!', { price: 89 });

      case 'repairs':
        return jsonResponse({
          message: 'Repair queue',
          queue: [],
          note: 'Connect D1 for live data',
        });

      case 'pricing':
        return jsonResponse({
          services: [
            { type: 'standard', price: 89, description: 'Standard in-person repair' },
            { type: 'remote', price: 49, description: 'Remote diagnosis & fix' },
            { type: 'priority', price: 149, description: 'Same-day priority service' },
          ],
          currency: 'CAD',
          location: 'Montreal, QC',
        });

      case 'status':
        return jsonResponse({
          service: 'NOIZYLAB',
          status: 'operational',
          price: '$89 flat rate',
        });

      default:
        return errorResponse('Not found', 404);
    }
  }

  return htmlResponse(renderLabPage());
}

// ═══════════════════════════════════════════════════════════════════════════════
// ADMIN HANDLER (admin.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════

async function handleAdmin(request, env, url) {
  const path = url.pathname;

  // Health check without auth
  if (path === '/' || path === '/health') {
    return jsonResponse({
      service: 'ADMIN COMMAND CENTER',
      status: 'operational',
      endpoints: ['/speed-boost', '/purge-cache', '/dns-list', '/status'],
      note: 'Authenticate with X-NOIZY-KEY header',
      gorunfree: true,
    });
  }

  // Verify authentication for all other endpoints
  const auth = verifyAuth(request, url, env);
  if (!auth.authenticated) {
    return auth.error;
  }

  // Get API token from secrets
  const API_TOKEN = env.CF_API_TOKEN;
  const ZONE_ID = env.ZONE_ID;

  if (!API_TOKEN || !ZONE_ID) {
    return errorResponse('Admin API not configured. Set CF_API_TOKEN and ZONE_ID secrets.', 500);
  }

  switch (path) {
    case '/speed-boost':
      return await executeSpeedBoost(API_TOKEN, ZONE_ID);

    case '/purge-cache':
      return await executePurgeCache(API_TOKEN, ZONE_ID);

    case '/dns-list':
      return await executeDnsList(API_TOKEN, ZONE_ID);

    case '/status':
      return await executeGetStatus(API_TOKEN, ZONE_ID);

    case '/dns-add':
      const name = url.searchParams.get('name');
      if (!name) {
        return errorResponse('Missing ?name= parameter', 400);
      }
      return await executeDnsAdd(API_TOKEN, ZONE_ID, {
        name,
        type: url.searchParams.get('type') || 'CNAME',
        content: url.searchParams.get('content') || 'noizy.ai',
        proxied: url.searchParams.get('proxied') !== 'false',
      });

    default:
      return errorResponse('Unknown command', 404, {
        available: ['/speed-boost', '/purge-cache', '/dns-list', '/status', '/dns-add'],
      });
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// ADMIN CLOUDFLARE API FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

async function executeSpeedBoost(API_TOKEN, ZONE_ID) {
  const results = {};
  const settings = [
    { id: 'minify', value: { css: 'on', html: 'on', js: 'on' }, name: 'Auto Minify' },
    { id: 'rocket_loader', value: 'on', name: 'Rocket Loader' },
    { id: 'early_hints', value: 'on', name: 'Early Hints' },
    { id: 'brotli', value: 'on', name: 'Brotli' },
    { id: 'http2', value: 'on', name: 'HTTP/2' },
    { id: 'http3', value: 'on', name: 'HTTP/3 (QUIC)' },
    { id: '0rtt', value: 'on', name: '0-RTT' },
    { id: 'always_use_https', value: 'on', name: 'Always HTTPS' },
    { id: 'min_tls_version', value: '1.2', name: 'Min TLS 1.2' },
    { id: 'tls_1_3', value: 'on', name: 'TLS 1.3' },
    { id: 'automatic_https_rewrites', value: 'on', name: 'Auto HTTPS Rewrites' },
    { id: 'browser_cache_ttl', value: 14400, name: 'Browser Cache 4hr' },
    { id: 'always_online', value: 'on', name: 'Always Online' },
    { id: 'websockets', value: 'on', name: 'WebSockets' },
    { id: 'ip_geolocation', value: 'on', name: 'IP Geolocation' },
  ];

  for (const setting of settings) {
    try {
      const response = await fetch(
        `https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/settings/${setting.id}`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ value: setting.value }),
        }
      );
      const data = await response.json();
      results[setting.name] = data.success ? '✅' : '❌ ' + (data.errors?.[0]?.message || 'Failed');
    } catch (e) {
      results[setting.name] = '❌ ' + e.message;
    }
  }

  return jsonResponse({
    action: 'SPEED BOOST',
    zone: 'noizy.ai',
    results,
    message: '🚀 GORUNFREE SPEED BOOST COMPLETE!',
  });
}

async function executePurgeCache(API_TOKEN, ZONE_ID) {
  try {
    const response = await fetch(`https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/purge_cache`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ purge_everything: true }),
    });
    const data = await response.json();

    return jsonResponse({
      action: 'PURGE CACHE',
      success: data.success,
      message: data.success ? '🧹 Cache purged! Fresh start.' : 'Failed to purge',
      details: data.errors || [],
    });
  } catch (e) {
    return errorResponse('Failed to purge cache: ' + e.message, 500);
  }
}

async function executeDnsList(API_TOKEN, ZONE_ID) {
  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/dns_records?per_page=100`,
      {
        headers: {
          Authorization: `Bearer ${API_TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    );
    const data = await response.json();

    if (!data.success) {
      return errorResponse('Failed to fetch DNS', 500, { details: data.errors });
    }

    const records = data.result.map(r => ({
      type: r.type,
      name: r.name,
      content: r.content,
      proxied: r.proxied,
      ttl: r.ttl,
    }));

    return jsonResponse({
      action: 'DNS LIST',
      zone: 'noizy.ai',
      count: records.length,
      records,
    });
  } catch (e) {
    return errorResponse('Failed to list DNS: ' + e.message, 500);
  }
}

async function executeGetStatus(API_TOKEN, ZONE_ID) {
  try {
    const response = await fetch(`https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/settings`, {
      headers: {
        Authorization: `Bearer ${API_TOKEN}`,
        'Content-Type': 'application/json',
      },
    });
    const data = await response.json();

    if (!data.success) {
      return errorResponse('Failed to fetch settings', 500, { details: data.errors });
    }

    const importantSettings = [
      'minify',
      'rocket_loader',
      'early_hints',
      'brotli',
      'http2',
      'http3',
      '0rtt',
      'always_use_https',
      'tls_1_3',
      'browser_cache_ttl',
      'websockets',
    ];

    const settings = {};
    for (const s of data.result) {
      if (importantSettings.includes(s.id)) {
        settings[s.id] = s.value;
      }
    }

    return jsonResponse({
      action: 'STATUS',
      zone: 'noizy.ai',
      settings,
      message: 'Current NOIZY.AI configuration',
    });
  } catch (e) {
    return errorResponse('Failed to get status: ' + e.message, 500);
  }
}

async function executeDnsAdd(API_TOKEN, ZONE_ID, { name, type, content, proxied }) {
  try {
    const response = await fetch(`https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/dns_records`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ type, name, content, proxied, ttl: 1 }),
    });
    const data = await response.json();

    return jsonResponse({
      action: 'DNS ADD',
      success: data.success,
      record: data.success ? { type, name: `${name}.noizy.ai`, content, proxied } : null,
      message: data.success ? `✅ ${name}.noizy.ai created!` : 'Failed',
      errors: data.errors || [],
    });
  } catch (e) {
    return errorResponse('Failed to add DNS: ' + e.message, 500);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// HTML RENDERING FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

function renderPortalPage() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZY.AI — Where Sound is the Soul of Everything</title>
  <meta name="description" content="The NOIZY.AI Galaxy - Voice AI, Infrastructure Control, Children's Audiobooks, and more. Powered by 40 years of Fish Music.">
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    :root{--bg:#050510;--text:#fff;--vox:#ff3366;--code:#00ff88;--books:#ff9500;--lab:#00aaff;--portal:#8855ff}
    @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-20px)}}
    @keyframes twinkle{0%,100%{opacity:.5}50%{opacity:1}}
    body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:var(--bg);color:var(--text);min-height:100vh}
    .stars{position:fixed;inset:0;background-image:radial-gradient(2px 2px at 20px 30px,#fff3,transparent),radial-gradient(2px 2px at 40px 70px,#fff2,transparent),radial-gradient(1px 1px at 90px 40px,#fff3,transparent);background-size:200px 200px;animation:twinkle 4s ease-in-out infinite;pointer-events:none}
    header{position:relative;z-index:1;text-align:center;padding:4rem 2rem}
    .logo{font-size:5rem;font-weight:900;background:linear-gradient(135deg,var(--vox),var(--portal),var(--code));-webkit-background-clip:text;-webkit-text-fill-color:transparent;animation:float 6s ease-in-out infinite}
    .tagline{font-size:1.5rem;opacity:.8;margin-top:1rem}
    .galaxy{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:2rem;padding:2rem;max-width:1200px;margin:0 auto;position:relative;z-index:1}
    .planet{background:rgba(255,255,255,.03);border-radius:30px;padding:2.5rem;text-align:center;text-decoration:none;color:var(--text);transition:all .4s;border:2px solid transparent}
    .planet:hover{transform:translateY(-10px);border-color:var(--glow);box-shadow:0 20px 60px -20px var(--glow)}
    .planet.vox{--glow:var(--vox)}.planet.vox h2{color:var(--vox)}
    .planet.code{--glow:var(--code)}.planet.code h2{color:var(--code)}
    .planet.books{--glow:var(--books)}.planet.books h2{color:var(--books)}
    .planet.lab{--glow:var(--lab)}.planet.lab h2{color:var(--lab)}
    .planet-icon{font-size:4rem;margin-bottom:1rem;display:block}
    .planet h2{font-size:1.8rem;margin-bottom:.5rem}
    .planet p{opacity:.7}
    .vault{text-align:center;padding:4rem 2rem;position:relative;z-index:1}
    .vault h2{font-size:2rem;margin-bottom:1rem}
    .credits{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;max-width:800px;margin:1rem auto}
    .credit{padding:.4rem .8rem;background:rgba(255,255,255,.05);border-radius:20px;font-size:.85rem;opacity:.6}
    footer{text-align:center;padding:3rem;border-top:1px solid rgba(255,255,255,.1);position:relative;z-index:1}
    footer p{opacity:.5;margin:.5rem 0}
    footer a{color:var(--code);text-decoration:none}
    .gorunfree{font-size:2rem;font-weight:900;background:linear-gradient(135deg,var(--code),var(--vox));-webkit-background-clip:text;-webkit-text-fill-color:transparent;margin-top:1rem}
    @media(max-width:600px){.logo{font-size:3rem}.tagline{font-size:1.2rem}}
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
    <h2>🐟 Powered by Fish Music Inc.</h2>
    <p style="opacity:.7">40 years of professional audio for film, animation & gaming</p>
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
</html>`;
}

function renderVoxPage() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZYVOX — The Voice AI Guild</title>
  <meta name="description" content="The world's first artist-owned voice AI guild. 75/25 revenue split. Your voice, your rules.">
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:-apple-system,sans-serif;background:#0a0a12;color:#fff;min-height:100vh}
    .bg{position:fixed;inset:0;background:radial-gradient(circle at 20% 30%,rgba(255,51,102,.15) 0%,transparent 50%),radial-gradient(circle at 80% 70%,rgba(255,107,107,.1) 0%,transparent 50%);pointer-events:none}
    .container{position:relative;z-index:1;max-width:900px;margin:0 auto;padding:2rem}
    .hero{min-height:90vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
    .logo{font-size:4rem;font-weight:900;background:linear-gradient(135deg,#ff3366,#ff6b6b);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
    .tagline{font-size:1.5rem;margin:1rem 0}
    .badge{background:linear-gradient(135deg,#ffd700,#ffaa00);color:#000;padding:1rem 2rem;border-radius:50px;font-size:1.5rem;font-weight:900;margin:1rem 0 2rem}
    .desc{opacity:.8;max-width:500px;margin-bottom:2rem}
    .btn{display:inline-block;padding:1rem 2.5rem;background:#ff3366;color:#fff;border-radius:50px;text-decoration:none;font-weight:600;border:none;cursor:pointer;font-size:1rem;transition:transform .3s}
    .btn:hover{transform:translateY(-3px)}
    .features{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:1.5rem;margin:3rem 0}
    .feature{background:rgba(255,255,255,.03);padding:1.5rem;border-radius:15px;text-align:center}
    .feature-icon{font-size:2rem;margin-bottom:.5rem}
    .feature h3{color:#ff3366;margin-bottom:.25rem}
    .join-form{display:flex;gap:1rem;flex-wrap:wrap;justify-content:center;margin-top:2rem}
    .join-form input{padding:1rem 1.5rem;border-radius:50px;border:2px solid rgba(255,255,255,.1);background:rgba(0,0,0,.3);color:#fff;min-width:250px}
    .join-form input:focus{outline:none;border-color:#ff3366}
    #joinMsg{margin-top:1rem}
    footer{text-align:center;padding:2rem;border-top:1px solid rgba(255,255,255,.1)}
    footer a{color:#00ff88;text-decoration:none}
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
      <form class="join-form" id="joinForm">
        <input type="email" placeholder="your@email.com" required id="emailInput">
        <button type="submit" class="btn">Join the Guild</button>
      </form>
      <p id="joinMsg"></p>
    </section>
    <div class="features">
      <div class="feature"><div class="feature-icon">💰</div><h3>75% to Artists</h3><p>Industry-leading split</p></div>
      <div class="feature"><div class="feature-icon">🔐</div><h3>You Own It</h3><p>Full control, opt out anytime</p></div>
      <div class="feature"><div class="feature-icon">🌍</div><h3>Global Reach</h3><p>Apps, games, audiobooks</p></div>
      <div class="feature"><div class="feature-icon">🐟</div><h3>Pro Backed</h3><p>40 years Fish Music</p></div>
    </div>
    <footer><p>Part of <a href="https://noizy.ai">NOIZY.AI</a></p></footer>
  </div>
  <script>
    document.getElementById('joinForm').addEventListener('submit',async e=>{
      e.preventDefault();
      const email=document.getElementById('emailInput').value;
      const msg=document.getElementById('joinMsg');
      try{
        const res=await fetch('/api/join',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})});
        const data=await res.json();
        msg.textContent=data.message||'Welcome!';
        msg.style.color=data.success?'#00ff88':'#ff3366';
      }catch(err){msg.textContent='Error: '+err.message;msg.style.color='#ff3366';}
    });
  </script>
</body>
</html>`;
}

function renderCodemasterPage() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CODEMASTER — Voice-First Infrastructure Control</title>
  <meta name="description" content="One command. Total control. Zero friction. Voice-first infrastructure control.">
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:-apple-system,sans-serif;background:#0a0a0a;color:#fff;min-height:100vh}
    .bg{position:fixed;inset:0;background:radial-gradient(circle at 20% 50%,rgba(0,255,136,.1) 0%,transparent 50%),radial-gradient(circle at 80% 50%,rgba(255,51,102,.1) 0%,transparent 50%);pointer-events:none}
    .container{position:relative;z-index:1;max-width:800px;margin:0 auto;padding:2rem}
    .hero{min-height:90vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
    .logo{font-size:3.5rem;font-weight:900;background:linear-gradient(135deg,#00ff88,#ff3366);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
    .tagline{font-size:1.3rem;opacity:.8;margin:1rem 0 2rem}
    .demo{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:20px;padding:2rem;width:100%;max-width:500px}
    .demo input{width:100%;padding:1rem;border-radius:50px;border:2px solid rgba(255,255,255,.1);background:rgba(0,0,0,.5);color:#fff;font-size:1rem}
    .demo input:focus{outline:none;border-color:#00ff88}
    .output{margin-top:1rem;padding:1rem;background:rgba(0,0,0,.3);border-radius:10px;color:#00ff88;font-family:monospace;min-height:50px}
    .features{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem;margin:3rem 0;text-align:center}
    .feat{padding:1rem}
    .feat-icon{font-size:2rem}
    .feat p{font-size:.9rem;opacity:.7;margin-top:.5rem}
    .btn{display:inline-block;padding:1rem 2rem;background:#00ff88;color:#000;font-weight:700;border-radius:50px;text-decoration:none;margin-top:2rem;transition:transform .3s}
    .btn:hover{transform:scale(1.05)}
    footer{text-align:center;padding:2rem;border-top:1px solid rgba(255,255,255,.1)}
    footer a{color:#00ff88;text-decoration:none}
    @media(max-width:600px){.features{grid-template-columns:1fr}.logo{font-size:2.5rem}}
  </style>
</head>
<body>
  <div class="bg"></div>
  <div class="container">
    <section class="hero">
      <h1 class="logo">🖥️ CODEMASTER</h1>
      <p class="tagline">One command. Total control. Zero friction.</p>
      <div class="demo">
        <input type="text" placeholder="Try: speed boost my site" id="cmd">
        <div class="output" id="out">Waiting for command...</div>
      </div>
      <a href="/console" class="btn">Open Console</a>
    </section>
    <div class="features">
      <div class="feat"><div class="feat-icon">🎤</div><p>Voice-First</p></div>
      <div class="feat"><div class="feat-icon">⚡</div><p>One Command</p></div>
      <div class="feat"><div class="feat-icon">♿</div><p>Accessible</p></div>
    </div>
    <footer><p>Part of <a href="https://noizy.ai">NOIZY.AI</a></p></footer>
  </div>
  <script>
    document.getElementById('cmd').addEventListener('keypress',async e=>{
      if(e.key==='Enter'){
        const cmd=e.target.value.trim();
        if(!cmd)return;
        document.getElementById('out').textContent='⏳ Processing...';
        try{
          const res=await fetch('/api/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({command:cmd})});
          const data=await res.json();
          document.getElementById('out').textContent=data.message||JSON.stringify(data);
        }catch(err){document.getElementById('out').textContent='❌ '+err.message;}
      }
    });
  </script>
</body>
</html>`;
}

function renderConsolePage() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CODEMASTER Console</title>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:'Monaco','Menlo',monospace;background:#0a0a0a;color:#00ff88;min-height:100vh;padding:2rem}
    .console{max-width:900px;margin:0 auto}
    .header{text-align:center;margin-bottom:2rem;padding-bottom:1rem;border-bottom:1px solid #333}
    .header h1{font-size:2rem;margin-bottom:.5rem}
    .terminal{background:#111;border-radius:10px;padding:1.5rem;min-height:400px;border:1px solid #333}
    .history{margin-bottom:1rem;max-height:300px;overflow-y:auto}
    .history-item{margin-bottom:1rem}
    .history-item .cmd{color:#888}
    .history-item .cmd::before{content:'> ';color:#00ff88}
    .history-item .result{color:#fff;white-space:pre-wrap;margin-top:.25rem}
    .input-line{display:flex;align-items:center;gap:.5rem}
    .prompt{color:#00ff88}
    #cmdInput{flex:1;background:transparent;border:none;color:#fff;font-family:inherit;font-size:1rem;outline:none}
    .commands-list{margin-top:2rem;padding:1rem;background:#111;border-radius:10px;border:1px solid #333}
    .commands-list h3{color:#00ff88;margin-bottom:1rem}
    .commands-list ul{list-style:none}
    .commands-list li{padding:.5rem 0;color:#888}
    .commands-list li code{color:#fff;background:#222;padding:.2rem .5rem;border-radius:4px}
  </style>
</head>
<body>
  <div class="console">
    <div class="header">
      <h1>CODEMASTER CONSOLE</h1>
      <p style="color:#888">Voice-First Infrastructure Control</p>
    </div>
    <div class="terminal">
      <div class="history" id="history">
        <div class="history-item"><div class="result">Welcome to CODEMASTER. Type a command or press Enter.</div></div>
      </div>
      <div class="input-line">
        <span class="prompt">></span>
        <input type="text" id="cmdInput" placeholder="speed boost my site" autofocus>
      </div>
    </div>
    <div class="commands-list">
      <h3>Available Commands</h3>
      <ul>
        <li><code>speed boost</code> — Enable all speed optimizations</li>
        <li><code>purge cache</code> — Clear entire cache</li>
        <li><code>show dns</code> — List DNS records</li>
        <li><code>status</code> — Check system health</li>
        <li><code>help</code> — Show all commands</li>
      </ul>
    </div>
  </div>
  <script>
    const input=document.getElementById('cmdInput');
    const history=document.getElementById('history');
    async function runCommand(cmd){
      const cmdEl=document.createElement('div');
      cmdEl.className='history-item';
      cmdEl.innerHTML='<div class="cmd">'+cmd+'</div><div class="result">⏳ Processing...</div>';
      history.appendChild(cmdEl);
      history.scrollTop=history.scrollHeight;
      try{
        const res=await fetch('/api/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({command:cmd})});
        const data=await res.json();
        cmdEl.querySelector('.result').textContent=data.message||JSON.stringify(data,null,2);
      }catch(err){cmdEl.querySelector('.result').textContent='❌ '+err.message;}
      history.scrollTop=history.scrollHeight;
    }
    input.addEventListener('keypress',e=>{if(e.key==='Enter'&&input.value.trim()){runCommand(input.value.trim());input.value='';}});
  </script>
</body>
</html>`;
}

function renderBooksPage() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>FISHYBOOKS — Stories for Munchkins</title>
  <meta name="description" content="Magical audiobooks for children, narrated by real artists.">
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:'Comic Sans MS',cursive,sans-serif;background:linear-gradient(180deg,#0f1629,#1e1b4b);color:#fff;min-height:100vh}
    .stars{position:fixed;inset:0;background-image:radial-gradient(2px 2px at 20px 30px,white,transparent),radial-gradient(1px 1px at 90px 40px,white,transparent);background-size:200px 200px;animation:twinkle 5s ease-in-out infinite;pointer-events:none}
    @keyframes twinkle{0%,100%{opacity:.5}50%{opacity:1}}
    .container{position:relative;z-index:1;max-width:900px;margin:0 auto;padding:2rem}
    header{text-align:center;padding:3rem 0}
    .logo{font-size:3rem}.logo span{background:linear-gradient(135deg,#ff9500,#ffcc00);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
    .books{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:1.5rem;margin:2rem 0}
    .book{background:linear-gradient(135deg,rgba(139,92,246,.2),rgba(236,72,153,.2));border-radius:20px;padding:1.5rem;text-align:center;transition:transform .3s;cursor:pointer}
    .book:hover{transform:translateY(-10px) rotate(-2deg)}
    .book-icon{font-size:3rem}
    .book h3{font-size:1rem;margin:.5rem 0}
    .book p{font-size:.8rem;opacity:.7}
    .age{display:inline-block;background:#ff9500;color:#000;padding:.2rem .6rem;border-radius:20px;font-size:.7rem;margin-top:.5rem}
    .cta{text-align:center;margin:3rem 0}
    .btn{display:inline-block;padding:1rem 2.5rem;background:linear-gradient(135deg,#ff9500,#ffcc00);color:#000;font-weight:bold;border-radius:50px;text-decoration:none;font-size:1.1rem;transition:transform .3s}
    .btn:hover{transform:scale(1.05)}
    footer{text-align:center;padding:2rem}
    footer a{color:#ff9500;text-decoration:none}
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
    <div class="cta"><a href="#" class="btn">Start Listening — Free!</a></div>
    <footer><p>Voices by <a href="https://vox.noizy.ai">NOIZYVOX</a> • Part of <a href="https://noizy.ai">NOIZY.AI</a></p></footer>
  </div>
</body>
</html>`;
}

function renderLabPage() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZYLAB — $89 CPU Repairs</title>
  <meta name="description" content="Fast, fair, fixed. $89 flat rate CPU repairs in Montreal.">
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:-apple-system,sans-serif;background:#0a0a14;color:#fff;min-height:100vh}
    .bg{position:fixed;inset:0;background:radial-gradient(circle at 50% 50%,rgba(0,170,255,.1) 0%,transparent 50%);pointer-events:none}
    .container{position:relative;z-index:1;max-width:800px;margin:0 auto;padding:2rem}
    .hero{min-height:80vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
    .logo{font-size:3rem;font-weight:900;color:#00aaff}
    .price{font-size:4rem;font-weight:900;background:linear-gradient(135deg,#00aaff,#00ff88);-webkit-background-clip:text;-webkit-text-fill-color:transparent;margin:1rem 0}
    .tagline{font-size:1.2rem;opacity:.8;margin-bottom:2rem}
    .btn{display:inline-block;padding:1rem 3rem;background:#00aaff;color:#000;font-weight:700;border-radius:50px;text-decoration:none;font-size:1.2rem;border:none;cursor:pointer;transition:transform .3s}
    .btn:hover{transform:scale(1.05)}
    .features{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem;margin:3rem 0;text-align:center}
    .feat{padding:1.5rem;background:rgba(255,255,255,.03);border-radius:15px}
    .feat-icon{font-size:2rem;margin-bottom:.5rem}
    .book-form{background:rgba(255,255,255,.05);border-radius:20px;padding:2rem;margin:2rem 0;text-align:left}
    .book-form h3{margin-bottom:1rem;color:#00aaff}
    .form-group{margin-bottom:1rem}
    .form-group label{display:block;margin-bottom:.5rem;opacity:.8}
    .form-group input,.form-group select,.form-group textarea{width:100%;padding:.75rem;border-radius:10px;border:1px solid rgba(255,255,255,.1);background:rgba(0,0,0,.3);color:#fff}
    .form-group input:focus,.form-group select:focus,.form-group textarea:focus{outline:none;border-color:#00aaff}
    #bookMsg{margin-top:1rem}
    footer{text-align:center;padding:2rem;border-top:1px solid rgba(255,255,255,.1)}
    footer a{color:#00aaff;text-decoration:none}
    @media(max-width:600px){.features{grid-template-columns:1fr}.price{font-size:3rem}}
  </style>
</head>
<body>
  <div class="bg"></div>
  <div class="container">
    <section class="hero">
      <h1 class="logo">💻 NOIZYLAB</h1>
      <div class="price">$89</div>
      <p class="tagline">Flat rate. Any repair. Done right.</p>
    </section>
    <div class="features">
      <div class="feat"><div class="feat-icon">🔧</div><p>Mac & PC</p></div>
      <div class="feat"><div class="feat-icon">🌐</div><p>Remote Fix</p></div>
      <div class="feat"><div class="feat-icon">✅</div><p>Guaranteed</p></div>
    </div>
    <form class="book-form" id="bookForm">
      <h3>Book a Repair</h3>
      <div class="form-group">
        <label>Email *</label>
        <input type="email" id="email" required placeholder="your@email.com">
      </div>
      <div class="form-group">
        <label>Device Type *</label>
        <select id="deviceType" required>
          <option value="">Select...</option>
          <option value="mac">Mac</option>
          <option value="pc">PC</option>
          <option value="laptop">Laptop</option>
          <option value="desktop">Desktop</option>
        </select>
      </div>
      <div class="form-group">
        <label>What's the issue? *</label>
        <textarea id="issue" rows="3" required placeholder="Describe the problem..."></textarea>
      </div>
      <button type="submit" class="btn">Book Repair — $89</button>
      <p id="bookMsg"></p>
    </form>
    <footer><p>Part of <a href="https://noizy.ai">NOIZY.AI</a> • Montreal, QC</p></footer>
  </div>
  <script>
    document.getElementById('bookForm').addEventListener('submit',async e=>{
      e.preventDefault();
      const msg=document.getElementById('bookMsg');
      try{
        const res=await fetch('/api/book',{
          method:'POST',
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify({
            email:document.getElementById('email').value,
            deviceType:document.getElementById('deviceType').value,
            issue:document.getElementById('issue').value
          })
        });
        const data=await res.json();
        msg.textContent=data.message||'Booked!';
        msg.style.color=data.success?'#00ff88':'#ff3366';
        if(data.success)e.target.reset();
      }catch(err){msg.textContent='Error: '+err.message;msg.style.color='#ff3366';}
    });
  </script>
</body>
</html>`;
}

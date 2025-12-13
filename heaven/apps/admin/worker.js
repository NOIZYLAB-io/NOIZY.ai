/**
 * ═══════════════════════════════════════════════════════════════════
 *
 *   🔧 NOIZY.AI COMMAND CENTER v2.0
 *   "Total Control. Zero Friction."
 *
 *   Admin API for Cloudflare infrastructure control.
 *   Voice-ready endpoints. Full automation.
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════
 */

// ═══════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════

const ZONE_ID = 'd801959518bee8d71333263a16b32afd';

const SPEED_SETTINGS = [
  { id: 'minify', value: { css: 'on', html: 'on', js: 'on' }, name: 'Auto Minify' },
  { id: 'rocket_loader', value: 'on', name: 'Rocket Loader' },
  { id: 'early_hints', value: 'on', name: 'Early Hints' },
  { id: 'brotli', value: 'on', name: 'Brotli Compression' },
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
  { id: 'opportunistic_encryption', value: 'on', name: 'Opportunistic Encryption' },
];

// ═══════════════════════════════════════════════════════════════════
// MAIN HANDLER (Exported for main router)
// ═══════════════════════════════════════════════════════════════════

export async function handleAdmin(request, env, url, context = {}) {
  const path = url.pathname;
  const method = request.method;

  // Health check - no auth needed
  if (path === '/health' || path === '/') {
    return json({
      service: 'NOIZY COMMAND CENTER',
      status: 'operational',
      timestamp: new Date().toISOString(),
      endpoints: ['/speed-boost', '/purge-cache', '/dns-list', '/dns-add', '/status'],
      galaxy: 'NOIZY.AI',
      gorunfree: true,
    }, context.requestId);
  }

  // API documentation
  if (path === '/api' || path === '/api/') {
    return json({
      service: 'NOIZY COMMAND CENTER',
      version: '2.0',
      endpoints: [
        { path: '/speed-boost', method: 'GET', auth: true, description: 'Enable all Cloudflare optimizations' },
        { path: '/purge-cache', method: 'POST', auth: true, description: 'Purge entire CDN cache' },
        { path: '/dns-list', method: 'GET', auth: true, description: 'List all DNS records' },
        { path: '/dns-add', method: 'POST', auth: true, description: 'Add DNS record', params: ['type', 'name', 'content', 'proxied'] },
        { path: '/status', method: 'GET', auth: true, description: 'Get current zone settings' },
        { path: '/health', method: 'GET', auth: false, description: 'Health check' },
      ],
      authentication: 'X-NOIZY-KEY header or ?key= query param',
    }, context.requestId);
  }

  // ═══════════════════════════════════════════════════════════════════
  // AUTHENTICATION - All other endpoints need the secret key
  // ═══════════════════════════════════════════════════════════════════
  const authKey = request.headers.get('X-NOIZY-KEY') || url.searchParams.get('key');

  if (!authKey || authKey !== env.ADMIN_SECRET) {
    return json({
      success: false,
      error: 'Unauthorized',
      message: 'GORUNFREE requires the key. Add X-NOIZY-KEY header or ?key= param.',
    }, context.requestId, 403);
  }

  // Check API token
  const API_TOKEN = env.CF_API_TOKEN;
  if (!API_TOKEN) {
    return json({
      success: false,
      error: 'Configuration error',
      message: 'CF_API_TOKEN not configured in environment secrets',
    }, context.requestId, 500);
  }

  // ═══════════════════════════════════════════════════════════════════
  // ROUTE HANDLERS
  // ═══════════════════════════════════════════════════════════════════

  switch (path) {
    case '/speed-boost':
      return speedBoost(API_TOKEN, context);

    case '/purge-cache':
      return purgeCache(API_TOKEN, context);

    case '/dns-list':
      return dnsList(API_TOKEN, context);

    case '/dns-add':
      if (method !== 'POST' && method !== 'GET') {
        return methodNotAllowed(['GET', 'POST']);
      }
      return dnsAdd(API_TOKEN, url, request, context);

    case '/status':
      return getStatus(API_TOKEN, context);

    case '/analytics':
      return getAnalytics(API_TOKEN, context);

    default:
      return json({
        success: false,
        error: 'Unknown command',
        available: ['/speed-boost', '/purge-cache', '/dns-list', '/dns-add', '/status', '/analytics'],
      }, context.requestId, 404);
  }
}

// ═══════════════════════════════════════════════════════════════════
// SPEED BOOST
// ═══════════════════════════════════════════════════════════════════

async function speedBoost(API_TOKEN, context) {
  const results = {};
  let successCount = 0;

  for (const setting of SPEED_SETTINGS) {
    try {
      const response = await fetch(
        `https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/settings/${setting.id}`,
        {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ value: setting.value }),
        }
      );
      const data = await response.json();

      if (data.success) {
        results[setting.name] = '✅';
        successCount++;
      } else {
        results[setting.name] = '❌ ' + (data.errors?.[0]?.message || 'Failed');
      }
    } catch (e) {
      results[setting.name] = '❌ ' + e.message;
    }
  }

  // Try tiered cache separately
  try {
    const tcResponse = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/cache/tiered_cache_smart_topology_enable`,
      {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${API_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ value: 'on' }),
      }
    );
    const tcData = await tcResponse.json();
    results['Smart Tiered Cache'] = tcData.success ? '✅' : '⚠️ May require Pro plan';
    if (tcData.success) successCount++;
  } catch (e) {
    results['Smart Tiered Cache'] = '⚠️ ' + e.message;
  }

  return json({
    success: true,
    action: 'SPEED BOOST',
    zone: 'noizy.ai',
    optimizations: {
      total: SPEED_SETTINGS.length + 1,
      successful: successCount,
    },
    results,
    message: `🚀 SPEED BOOST COMPLETE! ${successCount}/${SPEED_SETTINGS.length + 1} optimizations enabled.`,
  }, context.requestId);
}

// ═══════════════════════════════════════════════════════════════════
// PURGE CACHE
// ═══════════════════════════════════════════════════════════════════

async function purgeCache(API_TOKEN, context) {
  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/purge_cache`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${API_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ purge_everything: true }),
      }
    );
    const data = await response.json();

    return json({
      success: data.success,
      action: 'PURGE CACHE',
      zone: 'noizy.ai',
      message: data.success ? '🧹 Cache purged! All assets will be fresh.' : 'Failed to purge cache',
      purgeId: data.result?.id || null,
      errors: data.errors || [],
    }, context.requestId);
  } catch (e) {
    return json({
      success: false,
      action: 'PURGE CACHE',
      error: e.message,
    }, context.requestId, 500);
  }
}

// ═══════════════════════════════════════════════════════════════════
// DNS LIST
// ═══════════════════════════════════════════════════════════════════

async function dnsList(API_TOKEN, context) {
  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/dns_records?per_page=100`,
      {
        headers: {
          'Authorization': `Bearer ${API_TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    );
    const data = await response.json();

    if (!data.success) {
      return json({
        success: false,
        error: 'Failed to fetch DNS records',
        details: data.errors,
      }, context.requestId, 500);
    }

    const records = data.result.map(r => ({
      type: r.type,
      name: r.name,
      content: r.content,
      proxied: r.proxied,
      ttl: r.ttl === 1 ? 'Auto' : r.ttl,
    }));

    return json({
      success: true,
      action: 'DNS LIST',
      zone: 'noizy.ai',
      count: records.length,
      records,
    }, context.requestId);
  } catch (e) {
    return json({
      success: false,
      action: 'DNS LIST',
      error: e.message,
    }, context.requestId, 500);
  }
}

// ═══════════════════════════════════════════════════════════════════
// DNS ADD
// ═══════════════════════════════════════════════════════════════════

async function dnsAdd(API_TOKEN, url, request, context) {
  let type, name, content, proxied;

  // Accept both query params and POST body
  if (request.method === 'POST') {
    try {
      const body = await request.json();
      type = body.type || 'CNAME';
      name = body.name;
      content = body.content || 'noizy.ai';
      proxied = body.proxied !== false;
    } catch {
      return json({ success: false, error: 'Invalid JSON body' }, context.requestId, 400);
    }
  } else {
    type = url.searchParams.get('type') || 'CNAME';
    name = url.searchParams.get('name');
    content = url.searchParams.get('content') || 'noizy.ai';
    proxied = url.searchParams.get('proxied') !== 'false';
  }

  if (!name) {
    return json({
      success: false,
      error: 'Missing required parameter: name',
      usage: '/dns-add?name=subdomain&type=CNAME&content=target.com&proxied=true',
    }, context.requestId, 400);
  }

  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/dns_records`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${API_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ type, name, content, proxied, ttl: 1 }),
      }
    );
    const data = await response.json();

    return json({
      success: data.success,
      action: 'DNS ADD',
      record: data.success ? {
        type,
        name: `${name}.noizy.ai`,
        content,
        proxied,
      } : null,
      message: data.success ? `✅ ${name}.noizy.ai created!` : 'Failed to create record',
      errors: data.errors || [],
    }, context.requestId);
  } catch (e) {
    return json({
      success: false,
      action: 'DNS ADD',
      error: e.message,
    }, context.requestId, 500);
  }
}

// ═══════════════════════════════════════════════════════════════════
// GET STATUS
// ═══════════════════════════════════════════════════════════════════

async function getStatus(API_TOKEN, context) {
  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/settings`,
      {
        headers: {
          'Authorization': `Bearer ${API_TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    );
    const data = await response.json();

    if (!data.success) {
      return json({
        success: false,
        error: 'Failed to fetch settings',
        details: data.errors,
      }, context.requestId, 500);
    }

    const importantSettings = [
      'minify', 'rocket_loader', 'early_hints', 'brotli',
      'http2', 'http3', '0rtt', 'always_use_https',
      'tls_1_3', 'browser_cache_ttl', 'websockets', 'always_online',
    ];

    const settings = {};
    for (const s of data.result) {
      if (importantSettings.includes(s.id)) {
        settings[s.id] = s.value;
      }
    }

    return json({
      success: true,
      action: 'STATUS',
      zone: 'noizy.ai',
      settings,
      message: 'Current NOIZY.AI configuration',
    }, context.requestId);
  } catch (e) {
    return json({
      success: false,
      action: 'STATUS',
      error: e.message,
    }, context.requestId, 500);
  }
}

// ═══════════════════════════════════════════════════════════════════
// GET ANALYTICS
// ═══════════════════════════════════════════════════════════════════

async function getAnalytics(API_TOKEN, context) {
  try {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const until = new Date().toISOString();

    const response = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/analytics/dashboard?since=${since}&until=${until}`,
      {
        headers: {
          'Authorization': `Bearer ${API_TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    );
    const data = await response.json();

    if (!data.success) {
      return json({
        success: false,
        error: 'Failed to fetch analytics',
        note: 'Analytics API may require specific permissions or plan level',
      }, context.requestId, 500);
    }

    return json({
      success: true,
      action: 'ANALYTICS',
      zone: 'noizy.ai',
      period: { since, until },
      data: data.result,
    }, context.requestId);
  } catch (e) {
    return json({
      success: false,
      action: 'ANALYTICS',
      error: e.message,
    }, context.requestId, 500);
  }
}

// ═══════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════

function json(data, requestId, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Powered-By': 'NOIZY.AI COMMAND CENTER',
      'X-GORUNFREE': 'true',
      'X-Request-ID': requestId || 'none',
    },
  });
}

function methodNotAllowed(allowed) {
  return new Response(JSON.stringify({ success: false, error: 'Method not allowed', allowed }), {
    status: 405,
    headers: { 'Content-Type': 'application/json', 'Allow': allowed.join(', ') },
  });
}

// ═══════════════════════════════════════════════════════════════════
// DEFAULT EXPORT (For standalone use)
// ═══════════════════════════════════════════════════════════════════

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    return handleAdmin(request, env, url, { requestId: `admin_${Date.now()}` });
  },
};

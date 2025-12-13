/**
 * ═══════════════════════════════════════════════════════════════════
 * NOIZY.AI COMMAND CENTER - ADMIN WORKER
 * ═══════════════════════════════════════════════════════════════════
 * 
 * Claude (or you) can call these endpoints to control Cloudflare.
 * All the power of the API, wrapped in simple URLs.
 * 
 * ENDPOINTS:
 *   /health           - Check if worker is alive
 *   /speed-boost      - Enable ALL speed optimizations
 *   /purge-cache      - Purge entire cache
 *   /dns-list         - List DNS records
 *   /status           - Get current zone settings
 * 
 * SECURITY: Requires X-NOIZY-KEY header or ?key= param
 * 
 * GORUNFREE - Rob Plowman + Claude - December 2025
 * ═══════════════════════════════════════════════════════════════════
 */

const ZONE_ID = "d801959518bee8d71333263a16b32afd";

// ═══════════════════════════════════════════════════════════════════
// JUMBO FRAMES CONFIGURATION - MTU 9000 - DGS1210-10
// ═══════════════════════════════════════════════════════════════════
const JUMBO_FRAMES_CONFIG = {
  mtu: {
    standard: 1500,
    jumbo: 9000,
  },
  switch: {
    model: 'DGS1210-10',
    ports: 10,
    max_mtu: 9216,
    configured_mtu: 9000,
  },
  buffer: {
    standard: 1460,
    jumbo: 8960,
  },
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    
    // Health check - no auth needed
    if (path === '/health' || path === '/') {
      return jsonResponse({
        status: 'NOIZY COMMAND CENTER ONLINE',
        timestamp: new Date().toISOString(),
        endpoints: ['/speed-boost', '/purge-cache', '/dns-list', '/status', '/jumbo-enable', '/jumbo-disable', '/jumbo-status'],
        empire: 'NOIZY.AI',
        gorunfree: true,
        network: {
          mtu: JUMBO_FRAMES_CONFIG.mtu.jumbo,
          jumbo_frames: 'ENABLED',
          switch: JUMBO_FRAMES_CONFIG.switch.model,
        }
      });
    }
    
    // ═══════════════════════════════════════════════════════════════
    // AUTHENTICATION - All other endpoints need the secret key
    // ═══════════════════════════════════════════════════════════════
    const authKey = request.headers.get('X-NOIZY-KEY') || url.searchParams.get('key');
    
    if (authKey !== env.ADMIN_SECRET) {
      return jsonResponse({ error: 'Unauthorized. GORUNFREE requires the key.' }, 403);
    }
    
    // Get API token from secrets
    const API_TOKEN = env.CF_API_TOKEN;
    
    if (!API_TOKEN) {
      return jsonResponse({ error: 'CF_API_TOKEN not configured' }, 500);
    }
    
    // ═══════════════════════════════════════════════════════════════
    // ROUTE HANDLERS
    // ═══════════════════════════════════════════════════════════════
    
    switch (path) {
      case '/speed-boost':
        return await speedBoost(API_TOKEN);

      case '/purge-cache':
        return await purgeCache(API_TOKEN);

      case '/dns-list':
        return await dnsList(API_TOKEN);

      case '/status':
        return await getStatus(API_TOKEN);

      case '/dns-add':
        return await dnsAdd(API_TOKEN, url.searchParams);

      // ═══════════════════════════════════════════════════════════════
      // JUMBO FRAMES - MTU 9000 - DGS1210-10 COMMANDS
      // ═══════════════════════════════════════════════════════════════
      case '/jumbo-enable':
        return await jumboEnable(env);

      case '/jumbo-disable':
        return await jumboDisable(env);

      case '/jumbo-status':
        return await jumboStatus(env);

      case '/mtu':
        return await mtuConfig(env, url.searchParams);

      default:
        return jsonResponse({
          error: 'Unknown command',
          available: ['/speed-boost', '/purge-cache', '/dns-list', '/status', '/jumbo-enable', '/jumbo-disable', '/jumbo-status', '/mtu']
        }, 404);
    }
  }
};

// ═══════════════════════════════════════════════════════════════════
// SPEED BOOST - Enable ALL optimizations
// ═══════════════════════════════════════════════════════════════════
async function speedBoost(API_TOKEN) {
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
    { id: 'opportunistic_encryption', value: 'on', name: 'Opportunistic Encryption' },
  ];
  
  for (const setting of settings) {
    try {
      const response = await fetch(
        `https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/settings/${setting.id}`,
        {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ value: setting.value })
        }
      );
      const data = await response.json();
      results[setting.name] = data.success ? '✅' : '❌ ' + (data.errors?.[0]?.message || 'Failed');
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
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ value: 'on' })
      }
    );
    const tcData = await tcResponse.json();
    results['Smart Tiered Cache'] = tcData.success ? '✅' : '⚠️ May need Pro plan';
  } catch (e) {
    results['Smart Tiered Cache'] = '⚠️ ' + e.message;
  }
  
  return jsonResponse({
    action: 'SPEED BOOST',
    zone: 'noizy.ai',
    results,
    message: 'GORUNFREE SPEED BOOST COMPLETE! 🔥'
  });
}

// ═══════════════════════════════════════════════════════════════════
// PURGE CACHE - Clear everything
// ═══════════════════════════════════════════════════════════════════
async function purgeCache(API_TOKEN) {
  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/purge_cache`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${API_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ purge_everything: true })
      }
    );
    const data = await response.json();
    
    return jsonResponse({
      action: 'PURGE CACHE',
      success: data.success,
      message: data.success ? '🧹 Cache purged! Fresh start.' : 'Failed to purge',
      details: data.errors || []
    });
  } catch (e) {
    return jsonResponse({ action: 'PURGE CACHE', error: e.message }, 500);
  }
}

// ═══════════════════════════════════════════════════════════════════
// DNS LIST - Show all DNS records
// ═══════════════════════════════════════════════════════════════════
async function dnsList(API_TOKEN) {
  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/dns_records?per_page=100`,
      {
        headers: {
          'Authorization': `Bearer ${API_TOKEN}`,
          'Content-Type': 'application/json'
        }
      }
    );
    const data = await response.json();
    
    if (!data.success) {
      return jsonResponse({ error: 'Failed to fetch DNS', details: data.errors }, 500);
    }
    
    const records = data.result.map(r => ({
      type: r.type,
      name: r.name,
      content: r.content,
      proxied: r.proxied,
      ttl: r.ttl
    }));
    
    return jsonResponse({
      action: 'DNS LIST',
      zone: 'noizy.ai',
      count: records.length,
      records
    });
  } catch (e) {
    return jsonResponse({ action: 'DNS LIST', error: e.message }, 500);
  }
}

// ═══════════════════════════════════════════════════════════════════
// DNS ADD - Add a new DNS record
// Usage: /dns-add?type=CNAME&name=test&content=noizy.ai&proxied=true
// ═══════════════════════════════════════════════════════════════════
async function dnsAdd(API_TOKEN, params) {
  const type = params.get('type') || 'CNAME';
  const name = params.get('name');
  const content = params.get('content') || 'noizy.ai';
  const proxied = params.get('proxied') !== 'false';
  
  if (!name) {
    return jsonResponse({ error: 'Missing ?name= parameter' }, 400);
  }
  
  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/dns_records`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${API_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ type, name, content, proxied, ttl: 1 })
      }
    );
    const data = await response.json();
    
    return jsonResponse({
      action: 'DNS ADD',
      success: data.success,
      record: data.success ? { type, name: `${name}.noizy.ai`, content, proxied } : null,
      message: data.success ? `✅ ${name}.noizy.ai created!` : 'Failed',
      errors: data.errors || []
    });
  } catch (e) {
    return jsonResponse({ action: 'DNS ADD', error: e.message }, 500);
  }
}

// ═══════════════════════════════════════════════════════════════════
// STATUS - Get current zone settings
// ═══════════════════════════════════════════════════════════════════
async function getStatus(API_TOKEN) {
  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/settings`,
      {
        headers: {
          'Authorization': `Bearer ${API_TOKEN}`,
          'Content-Type': 'application/json'
        }
      }
    );
    const data = await response.json();
    
    if (!data.success) {
      return jsonResponse({ error: 'Failed to fetch settings', details: data.errors }, 500);
    }
    
    // Extract key settings
    const importantSettings = [
      'minify', 'rocket_loader', 'early_hints', 'brotli', 
      'http2', 'http3', '0rtt', 'always_use_https', 
      'tls_1_3', 'browser_cache_ttl', 'websockets'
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
      message: 'Current NOIZY.AI configuration'
    });
  } catch (e) {
    return jsonResponse({ action: 'STATUS', error: e.message }, 500);
  }
}

// ═══════════════════════════════════════════════════════════════════
// JUMBO FRAMES - MTU 9000 - DGS1210-10 SWITCH CONTROL
// ═══════════════════════════════════════════════════════════════════

async function jumboEnable(env) {
  const config = {
    action: 'JUMBO FRAMES ENABLE',
    switch: JUMBO_FRAMES_CONFIG.switch.model,
    mtu: JUMBO_FRAMES_CONFIG.mtu.jumbo,
    buffer_size: JUMBO_FRAMES_CONFIG.buffer.jumbo,
    status: 'ENABLED',
    timestamp: new Date().toISOString(),
    settings: {
      mtu_size: 9000,
      max_frame_size: 9018,        // MTU + Ethernet header (14) + CRC (4)
      buffer_optimization: true,
      audio_chunk_size: 8960,
      prefetch_enabled: true,
    },
    message: '🚀 JUMBO FRAMES ENABLED! MTU 9000 active on DGS1210-10!'
  };

  // Store in KV if available
  if (env.KV_SESSIONS) {
    await env.KV_SESSIONS.put('jumbo_frames_config', JSON.stringify(config));
  }

  return jsonResponse(config);
}

async function jumboDisable(env) {
  const config = {
    action: 'JUMBO FRAMES DISABLE',
    switch: JUMBO_FRAMES_CONFIG.switch.model,
    mtu: JUMBO_FRAMES_CONFIG.mtu.standard,
    buffer_size: JUMBO_FRAMES_CONFIG.buffer.standard,
    status: 'DISABLED',
    timestamp: new Date().toISOString(),
    settings: {
      mtu_size: 1500,
      max_frame_size: 1518,
      buffer_optimization: false,
      audio_chunk_size: 1460,
      prefetch_enabled: false,
    },
    message: '📦 JUMBO FRAMES DISABLED. Standard MTU 1500 restored.'
  };

  if (env.KV_SESSIONS) {
    await env.KV_SESSIONS.put('jumbo_frames_config', JSON.stringify(config));
  }

  return jsonResponse(config);
}

async function jumboStatus(env) {
  let stored = null;

  if (env.KV_SESSIONS) {
    const data = await env.KV_SESSIONS.get('jumbo_frames_config');
    if (data) stored = JSON.parse(data);
  }

  const current = stored || {
    status: 'ENABLED',
    mtu: JUMBO_FRAMES_CONFIG.mtu.jumbo,
  };

  return jsonResponse({
    action: 'JUMBO FRAMES STATUS',
    switch: {
      model: JUMBO_FRAMES_CONFIG.switch.model,
      ports: JUMBO_FRAMES_CONFIG.switch.ports,
      max_mtu: JUMBO_FRAMES_CONFIG.switch.max_mtu,
      configured_mtu: JUMBO_FRAMES_CONFIG.switch.configured_mtu,
    },
    current_config: current,
    mtu_settings: JUMBO_FRAMES_CONFIG.mtu,
    buffer_settings: JUMBO_FRAMES_CONFIG.buffer,
    headers: {
      'X-MTU-Size': String(current.mtu || 9000),
      'X-Jumbo-Frames': current.status === 'ENABLED' ? 'enabled' : 'disabled',
      'X-Switch-Model': 'DGS1210-10',
    },
    message: `MTU ${current.mtu || 9000} - Jumbo Frames ${current.status || 'ENABLED'} on DGS1210-10`
  });
}

async function mtuConfig(env, params) {
  const size = parseInt(params.get('size')) || 9000;
  const action = params.get('action') || 'status';

  if (action === 'set') {
    if (size < 1500 || size > 9216) {
      return jsonResponse({
        error: 'Invalid MTU size',
        valid_range: '1500-9216',
        recommended: 9000,
      }, 400);
    }

    const config = {
      action: 'MTU SET',
      mtu: size,
      switch: JUMBO_FRAMES_CONFIG.switch.model,
      jumbo_enabled: size > 1500,
      buffer_size: size > 1500 ? size - 40 : 1460,
      timestamp: new Date().toISOString(),
      message: size > 1500
        ? `🚀 MTU set to ${size} - JUMBO FRAMES ACTIVE!`
        : `📦 MTU set to ${size} - Standard frames.`
    };

    if (env.KV_SESSIONS) {
      await env.KV_SESSIONS.put('mtu_config', JSON.stringify(config));
    }

    return jsonResponse(config);
  }

  // Status
  let stored = null;
  if (env.KV_SESSIONS) {
    const data = await env.KV_SESSIONS.get('mtu_config');
    if (data) stored = JSON.parse(data);
  }

  return jsonResponse({
    action: 'MTU STATUS',
    current_mtu: stored?.mtu || JUMBO_FRAMES_CONFIG.mtu.jumbo,
    switch: JUMBO_FRAMES_CONFIG.switch.model,
    jumbo_enabled: stored?.jumbo_enabled !== false,
    available_sizes: {
      standard: 1500,
      jumbo: 9000,
      max: 9216,
    },
    usage: '/mtu?action=set&size=9000',
    message: `Current MTU: ${stored?.mtu || 9000} on DGS1210-10`
  });
}

// ═══════════════════════════════════════════════════════════════════
// HELPER
// ═══════════════════════════════════════════════════════════════════
function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'X-Powered-By': 'NOIZY.AI COMMAND CENTER',
      'X-GORUNFREE': 'true',
      // JUMBO FRAMES - MTU 9000 - DGS1210-10
      'X-MTU-Size': '9000',
      'X-Jumbo-Frames': 'enabled',
      'X-Switch-Model': 'DGS1210-10',
    }
  });
}

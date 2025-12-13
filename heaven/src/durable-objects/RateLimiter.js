// ═══════════════════════════════════════════════════════════════════════════════
// NOIZY.AI — Rate Limiter Durable Object
// Distributed rate limiting and abuse prevention
// ═══════════════════════════════════════════════════════════════════════════════

export class RateLimiter {
  constructor(state, env) {
    this.state = state;
    this.env = env;

    // In-memory counters for fast access
    this.counters = new Map();
    this.blocked = new Map();

    // Default rate limit configurations
    this.defaultLimits = {
      // API endpoints
      'api:default': { requests: 100, window: 60 * 1000 }, // 100 req/min
      'api:auth': { requests: 10, window: 60 * 1000 }, // 10 req/min for auth
      'api:ai': { requests: 20, window: 60 * 1000 }, // 20 AI requests/min
      'api:voice': { requests: 10, window: 60 * 1000 }, // 10 voice synth/min

      // By user tier
      'tier:free': { requests: 50, window: 60 * 1000 },
      'tier:pro': { requests: 500, window: 60 * 1000 },
      'tier:enterprise': { requests: 5000, window: 60 * 1000 },

      // Global
      'global:ip': { requests: 1000, window: 60 * 1000 },
      'global:signup': { requests: 5, window: 60 * 60 * 1000 } // 5 signups/hour per IP
    };

    // Load blocked IPs from storage
    this.state.blockConcurrencyWhile(async () => {
      const storedBlocked = await this.state.storage.get('blocked');
      if (storedBlocked) {
        this.blocked = new Map(Object.entries(storedBlocked));
      }
    });
  }

  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname;

    try {
      switch (path) {
        case '/check':
          return this.checkLimit(request);
        case '/increment':
          return this.incrementCounter(request);
        case '/block':
          return this.blockKey(request);
        case '/unblock':
          return this.unblockKey(request);
        case '/status':
          return this.getStatus(request);
        case '/limits':
          return this.getLimits(request);
        case '/set-limit':
          return this.setLimit(request);
        case '/reset':
          return this.resetCounter(request);
        case '/stats':
          return this.getStats(request);
        case '/cleanup':
          return this.cleanup(request);
        default:
          return new Response(JSON.stringify({ error: 'Not found' }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' }
          });
      }
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Rate Limiting Core
  // ─────────────────────────────────────────────────────────────────────────────

  async checkLimit(request) {
    const data = await request.json();
    const { key, limitType = 'api:default', cost = 1 } = data;

    // Check if blocked
    if (this.isBlocked(key)) {
      const blockInfo = this.blocked.get(key);
      return new Response(JSON.stringify({
        allowed: false,
        blocked: true,
        reason: blockInfo.reason,
        blockedUntil: blockInfo.until,
        retryAfter: Math.ceil((new Date(blockInfo.until) - new Date()) / 1000)
      }), {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': Math.ceil((new Date(blockInfo.until) - new Date()) / 1000).toString()
        }
      });
    }

    // Get limit config
    const limit = this.defaultLimits[limitType] || this.defaultLimits['api:default'];
    const windowKey = `${key}:${limitType}`;

    // Get current count
    const counter = this.getCounter(windowKey, limit.window);

    // Check if would exceed limit
    if (counter.count + cost > limit.requests) {
      const retryAfter = Math.ceil((counter.resetAt - Date.now()) / 1000);

      return new Response(JSON.stringify({
        allowed: false,
        blocked: false,
        remaining: Math.max(0, limit.requests - counter.count),
        limit: limit.requests,
        resetAt: new Date(counter.resetAt).toISOString(),
        retryAfter
      }), {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'X-RateLimit-Limit': limit.requests.toString(),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': counter.resetAt.toString(),
          'Retry-After': retryAfter.toString()
        }
      });
    }

    // Allowed - return current status
    return new Response(JSON.stringify({
      allowed: true,
      remaining: limit.requests - counter.count - cost,
      limit: limit.requests,
      resetAt: new Date(counter.resetAt).toISOString()
    }), {
      headers: {
        'Content-Type': 'application/json',
        'X-RateLimit-Limit': limit.requests.toString(),
        'X-RateLimit-Remaining': (limit.requests - counter.count - cost).toString(),
        'X-RateLimit-Reset': counter.resetAt.toString()
      }
    });
  }

  async incrementCounter(request) {
    const data = await request.json();
    const { key, limitType = 'api:default', cost = 1 } = data;

    const limit = this.defaultLimits[limitType] || this.defaultLimits['api:default'];
    const windowKey = `${key}:${limitType}`;

    const counter = this.getCounter(windowKey, limit.window);
    counter.count += cost;
    this.counters.set(windowKey, counter);

    // Check for abuse patterns
    if (counter.count > limit.requests * 2) {
      // Auto-block if significantly over limit
      await this.autoBlock(key, 'Rate limit exceeded significantly');
    }

    return new Response(JSON.stringify({
      count: counter.count,
      remaining: Math.max(0, limit.requests - counter.count),
      resetAt: new Date(counter.resetAt).toISOString()
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Blocking
  // ─────────────────────────────────────────────────────────────────────────────

  async blockKey(request) {
    const data = await request.json();
    const { key, duration = 60 * 60 * 1000, reason = 'Manual block' } = data; // 1 hour default

    const blockInfo = {
      key,
      reason,
      blockedAt: new Date().toISOString(),
      until: new Date(Date.now() + duration).toISOString()
    };

    this.blocked.set(key, blockInfo);
    await this.persistBlocked();

    return new Response(JSON.stringify({ success: true, ...blockInfo }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  async unblockKey(request) {
    const data = await request.json();
    const { key } = data;

    this.blocked.delete(key);
    await this.persistBlocked();

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  async autoBlock(key, reason) {
    const blockInfo = {
      key,
      reason,
      auto: true,
      blockedAt: new Date().toISOString(),
      until: new Date(Date.now() + 15 * 60 * 1000).toISOString() // 15 min auto-block
    };

    this.blocked.set(key, blockInfo);
    await this.persistBlocked();

    // Could also send notification to admin here
    console.warn(`Auto-blocked ${key}: ${reason}`);
  }

  isBlocked(key) {
    const blockInfo = this.blocked.get(key);
    if (!blockInfo) return false;

    if (new Date(blockInfo.until) < new Date()) {
      // Block expired
      this.blocked.delete(key);
      return false;
    }

    return true;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Status & Configuration
  // ─────────────────────────────────────────────────────────────────────────────

  async getStatus(request) {
    const url = new URL(request.url);
    const key = url.searchParams.get('key');
    const limitType = url.searchParams.get('limitType') || 'api:default';

    if (!key) {
      return new Response(JSON.stringify({ error: 'Key required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const limit = this.defaultLimits[limitType] || this.defaultLimits['api:default'];
    const windowKey = `${key}:${limitType}`;
    const counter = this.getCounter(windowKey, limit.window);
    const blocked = this.isBlocked(key);

    return new Response(JSON.stringify({
      key,
      limitType,
      limit: limit.requests,
      window: limit.window,
      count: counter.count,
      remaining: Math.max(0, limit.requests - counter.count),
      resetAt: new Date(counter.resetAt).toISOString(),
      blocked,
      blockInfo: blocked ? this.blocked.get(key) : null
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  async getLimits(request) {
    return new Response(JSON.stringify(this.defaultLimits), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  async setLimit(request) {
    const data = await request.json();
    const { limitType, requests, window } = data;

    if (!limitType || !requests || !window) {
      return new Response(JSON.stringify({ error: 'limitType, requests, and window required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    this.defaultLimits[limitType] = { requests, window };

    // Persist custom limits
    await this.state.storage.put('customLimits', this.defaultLimits);

    return new Response(JSON.stringify({ success: true, limit: { requests, window } }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  async resetCounter(request) {
    const data = await request.json();
    const { key, limitType } = data;

    const windowKey = `${key}:${limitType || 'api:default'}`;
    this.counters.delete(windowKey);

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Stats & Maintenance
  // ─────────────────────────────────────────────────────────────────────────────

  async getStats(request) {
    const now = Date.now();

    // Count active counters
    let activeCounters = 0;
    let totalRequests = 0;

    for (const [, counter] of this.counters) {
      if (counter.resetAt > now) {
        activeCounters++;
        totalRequests += counter.count;
      }
    }

    // Count blocked keys
    let activeBlocks = 0;
    for (const [, blockInfo] of this.blocked) {
      if (new Date(blockInfo.until) > new Date()) {
        activeBlocks++;
      }
    }

    return new Response(JSON.stringify({
      activeCounters,
      totalRequestsInWindow: totalRequests,
      activeBlocks,
      totalBlocked: this.blocked.size,
      countersSize: this.counters.size
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  async cleanup(request) {
    const now = Date.now();
    let cleaned = 0;

    // Clean expired counters
    for (const [key, counter] of this.counters) {
      if (counter.resetAt < now) {
        this.counters.delete(key);
        cleaned++;
      }
    }

    // Clean expired blocks
    for (const [key, blockInfo] of this.blocked) {
      if (new Date(blockInfo.until) < new Date()) {
        this.blocked.delete(key);
        cleaned++;
      }
    }

    await this.persistBlocked();

    return new Response(JSON.stringify({ cleaned }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Helper Methods
  // ─────────────────────────────────────────────────────────────────────────────

  getCounter(key, windowMs) {
    const now = Date.now();
    let counter = this.counters.get(key);

    // Check if window expired
    if (!counter || counter.resetAt < now) {
      counter = {
        count: 0,
        resetAt: now + windowMs,
        createdAt: now
      };
      this.counters.set(key, counter);
    }

    return counter;
  }

  async persistBlocked() {
    const blockedObj = Object.fromEntries(this.blocked);
    await this.state.storage.put('blocked', blockedObj);
  }
}

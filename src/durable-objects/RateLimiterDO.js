/**
 * NOIZY.ai - Rate Limiter Durable Object
 * Precise rate limiting with sliding windows
 */

export class RateLimiterDurableObject {
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }

  async fetch(request) {
    const url = new URL(request.url);

    switch (url.pathname) {
      case '/check':
        return this.handleCheck(request);
      case '/consume':
        return this.handleConsume(request);
      case '/reset':
        return this.handleReset(request);
      case '/status':
        return this.handleStatus(request);
      default:
        return new Response('Not Found', { status: 404 });
    }
  }

  async handleCheck(request) {
    const { key, limit, window } = await request.json();

    const windowKey = `window:${key}`;
    const data = await this.state.storage.get(windowKey) || {
      count: 0,
      windowStart: Date.now(),
      requests: [],
    };

    const now = Date.now();
    const windowMs = window * 1000;

    // Clean old requests (sliding window)
    data.requests = data.requests.filter(ts => now - ts < windowMs);

    const allowed = data.requests.length < limit;
    const remaining = Math.max(0, limit - data.requests.length);
    const resetAt = data.requests.length > 0
      ? Math.min(...data.requests) + windowMs
      : now + windowMs;

    return Response.json({
      allowed,
      remaining,
      limit,
      resetAt: Math.ceil(resetAt / 1000),
      retryAfter: allowed ? 0 : Math.ceil((resetAt - now) / 1000),
    });
  }

  async handleConsume(request) {
    const { key, limit, window, cost = 1 } = await request.json();

    const windowKey = `window:${key}`;
    const data = await this.state.storage.get(windowKey) || {
      count: 0,
      windowStart: Date.now(),
      requests: [],
    };

    const now = Date.now();
    const windowMs = window * 1000;

    // Clean old requests
    data.requests = data.requests.filter(ts => now - ts < windowMs);

    if (data.requests.length + cost > limit) {
      const resetAt = Math.min(...data.requests) + windowMs;
      return Response.json({
        allowed: false,
        remaining: 0,
        limit,
        resetAt: Math.ceil(resetAt / 1000),
        retryAfter: Math.ceil((resetAt - now) / 1000),
      });
    }

    // Add new request(s)
    for (let i = 0; i < cost; i++) {
      data.requests.push(now);
    }

    await this.state.storage.put(windowKey, data);

    // Set alarm to clean up
    const alarmTime = new Date(now + windowMs + 1000);
    await this.state.storage.setAlarm(alarmTime);

    const remaining = Math.max(0, limit - data.requests.length);
    const resetAt = data.requests.length > 0
      ? Math.min(...data.requests) + windowMs
      : now + windowMs;

    return Response.json({
      allowed: true,
      remaining,
      limit,
      resetAt: Math.ceil(resetAt / 1000),
    });
  }

  async handleReset(request) {
    const { key } = await request.json();
    await this.state.storage.delete(`window:${key}`);
    return Response.json({ success: true });
  }

  async handleStatus(request) {
    const { key, limit, window } = await request.json();

    const windowKey = `window:${key}`;
    const data = await this.state.storage.get(windowKey);

    if (!data) {
      return Response.json({
        count: 0,
        remaining: limit,
        limit,
        window,
      });
    }

    const now = Date.now();
    const windowMs = window * 1000;
    const validRequests = data.requests.filter(ts => now - ts < windowMs);

    return Response.json({
      count: validRequests.length,
      remaining: Math.max(0, limit - validRequests.length),
      limit,
      window,
      oldestRequest: validRequests.length > 0 ? Math.min(...validRequests) : null,
    });
  }

  async alarm() {
    // Clean up expired windows
    const allKeys = await this.state.storage.list({ prefix: 'window:' });
    const now = Date.now();

    for (const [key, data] of allKeys) {
      if (data.requests && data.requests.length > 0) {
        const maxAge = Math.max(...data.requests);
        // If all requests are older than 1 hour, delete
        if (now - maxAge > 3600000) {
          await this.state.storage.delete(key);
        }
      }
    }
  }
}

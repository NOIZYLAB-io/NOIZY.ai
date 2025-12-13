/**
 * NOIZY.ai - Rate Limiting Middleware
 */

export async function rateLimitMiddleware(c, next) {
  const identifier = getIdentifier(c);
  const endpoint = getEndpointKey(c.req.path);
  const limits = getRateLimits(c.req.path);

  const key = `ratelimit:${identifier}:${endpoint}`;

  try {
    // Use KV for rate limiting (simple implementation)
    const current = await c.env.RATE_LIMITS.get(key, { type: 'json' });
    const now = Date.now();

    if (!current || now > current.windowEnd) {
      // New window
      await c.env.RATE_LIMITS.put(key, JSON.stringify({
        count: 1,
        windowStart: now,
        windowEnd: now + (limits.windowSeconds * 1000),
      }), { expirationTtl: limits.windowSeconds + 60 });

      setRateLimitHeaders(c, limits.maxRequests, limits.maxRequests - 1, limits.windowSeconds);
      return next();
    }

    if (current.count >= limits.maxRequests) {
      // Rate limited
      const retryAfter = Math.ceil((current.windowEnd - now) / 1000);

      c.header('Retry-After', String(retryAfter));
      c.header('X-RateLimit-Limit', String(limits.maxRequests));
      c.header('X-RateLimit-Remaining', '0');
      c.header('X-RateLimit-Reset', String(Math.ceil(current.windowEnd / 1000)));

      // Log rate limit event
      await logRateLimitEvent(c, identifier, endpoint);

      return c.json({
        error: 'Too Many Requests',
        message: 'Rate limit exceeded',
        code: 'RATE_LIMIT_EXCEEDED',
        retryAfter,
      }, 429);
    }

    // Increment count
    current.count++;
    await c.env.RATE_LIMITS.put(key, JSON.stringify(current), {
      expirationTtl: Math.ceil((current.windowEnd - now) / 1000) + 60,
    });

    setRateLimitHeaders(c, limits.maxRequests, limits.maxRequests - current.count, limits.windowSeconds);
    return next();
  } catch (error) {
    // On error, allow request but log
    console.error('Rate limit error:', error);
    return next();
  }
}

function getIdentifier(c) {
  // Priority: API Key > User ID > IP
  const apiKey = c.get('apiKey');
  if (apiKey) return `key:${apiKey.id}`;

  const user = c.get('user');
  if (user) return `user:${user.id}`;

  return `ip:${c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For') || 'unknown'}`;
}

function getEndpointKey(path) {
  // Normalize path for rate limiting
  return path
    .replace(/\/[a-f0-9-]{36}/gi, '/:id')
    .replace(/\/\d+/g, '/:num');
}

function getRateLimits(path) {
  // Different limits for different endpoints
  const limits = {
    '/api/v1/auth/login': { maxRequests: 5, windowSeconds: 60 },
    '/api/v1/auth/register': { maxRequests: 3, windowSeconds: 60 },
    '/api/v1/auth/forgot-password': { maxRequests: 3, windowSeconds: 300 },
    '/api/v1/conversations': { maxRequests: 100, windowSeconds: 60 },
    '/api/v1/agents/chat': { maxRequests: 30, windowSeconds: 60 },
    '/api/v1/voice': { maxRequests: 20, windowSeconds: 60 },
    '/api/v1/analytics': { maxRequests: 60, windowSeconds: 60 },
    'default': { maxRequests: 100, windowSeconds: 60 },
  };

  for (const [pattern, limit] of Object.entries(limits)) {
    if (path.startsWith(pattern)) return limit;
  }

  return limits.default;
}

function setRateLimitHeaders(c, limit, remaining, window) {
  c.header('X-RateLimit-Limit', String(limit));
  c.header('X-RateLimit-Remaining', String(Math.max(0, remaining)));
  c.header('X-RateLimit-Reset', String(Math.ceil(Date.now() / 1000) + window));
}

async function logRateLimitEvent(c, identifier, endpoint) {
  try {
    const user = c.get('user');
    await c.env.DB.prepare(`
      INSERT INTO security_events (
        user_id, event_type, severity, description,
        ip_address, user_agent, metadata
      ) VALUES (?, 'rate_limit_exceeded', 'warning', ?, ?, ?, ?)
    `).bind(
      user?.id || null,
      `Rate limit exceeded for ${endpoint}`,
      c.req.header('CF-Connecting-IP'),
      c.req.header('User-Agent'),
      JSON.stringify({ identifier, endpoint })
    ).run();
  } catch (error) {
    console.error('Failed to log rate limit event:', error);
  }
}

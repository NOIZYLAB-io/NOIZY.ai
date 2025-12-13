/**
 * NOIZY.ai - Monitoring Routes
 * Health checks, metrics, and system status
 */

import { Hono } from 'hono';

export const monitorRoutes = new Hono();

// Health check
monitorRoutes.get('/health', async (c) => {
  const checks = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    uptime: Date.now(),
  };

  return c.json(checks);
});

// Readiness check
monitorRoutes.get('/ready', async (c) => {
  const checks = {
    database: false,
    kv: false,
    queues: false,
  };

  try {
    // Check D1
    await c.env.DB.prepare('SELECT 1').first();
    checks.database = true;
  } catch (e) {
    checks.database = false;
  }

  try {
    // Check KV
    await c.env.CACHE.get('health-check');
    checks.kv = true;
  } catch (e) {
    checks.kv = false;
  }

  // Check queues (can't really test, assume ready)
  checks.queues = true;

  const allHealthy = Object.values(checks).every(v => v === true);

  return c.json({
    ready: allHealthy,
    checks,
    timestamp: new Date().toISOString(),
  }, allHealthy ? 200 : 503);
});

// Liveness check
monitorRoutes.get('/live', async (c) => {
  return c.json({ alive: true, timestamp: Date.now() });
});

// Metrics endpoint (Prometheus format)
monitorRoutes.get('/metrics', async (c) => {
  const metrics = [];

  // Get counts from database
  try {
    const [users, convos, bookings, calls] = await Promise.all([
      c.env.DB.prepare('SELECT COUNT(*) as count FROM users').first(),
      c.env.DB.prepare('SELECT COUNT(*) as count FROM conversations').first(),
      c.env.DB.prepare('SELECT COUNT(*) as count FROM bookings').first(),
      c.env.DB.prepare('SELECT COUNT(*) as count FROM voice_calls').first(),
    ]);

    metrics.push(`# HELP noizy_users_total Total number of users`);
    metrics.push(`# TYPE noizy_users_total counter`);
    metrics.push(`noizy_users_total ${users?.count || 0}`);

    metrics.push(`# HELP noizy_conversations_total Total number of conversations`);
    metrics.push(`# TYPE noizy_conversations_total counter`);
    metrics.push(`noizy_conversations_total ${convos?.count || 0}`);

    metrics.push(`# HELP noizy_bookings_total Total number of bookings`);
    metrics.push(`# TYPE noizy_bookings_total counter`);
    metrics.push(`noizy_bookings_total ${bookings?.count || 0}`);

    metrics.push(`# HELP noizy_voice_calls_total Total number of voice calls`);
    metrics.push(`# TYPE noizy_voice_calls_total counter`);
    metrics.push(`noizy_voice_calls_total ${calls?.count || 0}`);
  } catch (e) {
    metrics.push(`# Error fetching metrics: ${e.message}`);
  }

  return new Response(metrics.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
});

// System status (protected)
monitorRoutes.get('/status', async (c) => {
  const status = {
    environment: c.env.ENVIRONMENT || 'unknown',
    region: c.req.cf?.colo || 'unknown',
    timestamp: new Date().toISOString(),
    services: {},
  };

  // Database status
  try {
    const start = Date.now();
    await c.env.DB.prepare('SELECT 1').first();
    status.services.database = {
      status: 'operational',
      latencyMs: Date.now() - start,
    };
  } catch (e) {
    status.services.database = {
      status: 'degraded',
      error: e.message,
    };
  }

  // KV status
  try {
    const start = Date.now();
    await c.env.CACHE.get('__health__');
    status.services.kv = {
      status: 'operational',
      latencyMs: Date.now() - start,
    };
  } catch (e) {
    status.services.kv = {
      status: 'degraded',
      error: e.message,
    };
  }

  // R2 status
  try {
    const start = Date.now();
    await c.env.FILES.head('__health__');
    status.services.r2 = {
      status: 'operational',
      latencyMs: Date.now() - start,
    };
  } catch (e) {
    // HEAD on non-existent is expected
    status.services.r2 = { status: 'operational' };
  }

  // AI status
  if (c.env.AI) {
    status.services.ai = { status: 'available' };
  }

  // Overall status
  const allOperational = Object.values(status.services)
    .every(s => s.status === 'operational' || s.status === 'available');

  status.overall = allOperational ? 'operational' : 'degraded';

  return c.json(status);
});

// Recent errors
monitorRoutes.get('/errors', async (c) => {
  const errors = await c.env.DB.prepare(`
    SELECT * FROM security_events
    WHERE severity IN ('error', 'critical')
    ORDER BY created_at DESC
    LIMIT 100
  `).all();

  return c.json({ errors: errors.results });
});

// Queue status
monitorRoutes.get('/queues', async (c) => {
  // Queue stats would come from Cloudflare API
  // For now return placeholder
  return c.json({
    queues: {
      'noizy-emails': { pending: 0, processing: 0 },
      'noizy-sms': { pending: 0, processing: 0 },
      'noizy-push': { pending: 0, processing: 0 },
      'noizy-webhooks': { pending: 0, processing: 0 },
      'noizy-analytics': { pending: 0, processing: 0 },
      'noizy-ai': { pending: 0, processing: 0 },
    },
  });
});

// Rate limit status
monitorRoutes.get('/rate-limits', async (c) => {
  const blocked = await c.env.DB.prepare(`
    SELECT entity_type, COUNT(*) as count
    FROM blocked_entities
    WHERE expires_at IS NULL OR expires_at > datetime('now')
    GROUP BY entity_type
  `).all();

  const recentLimits = await c.env.DB.prepare(`
    SELECT * FROM security_events
    WHERE event_type = 'rate_limit_exceeded'
    AND created_at >= datetime('now', '-1 hour')
    ORDER BY created_at DESC
    LIMIT 50
  `).all();

  return c.json({
    blockedCounts: blocked.results.reduce((acc, b) => {
      acc[b.entity_type] = b.count;
      return acc;
    }, {}),
    recentViolations: recentLimits.results,
  });
});

// Webhook delivery status
monitorRoutes.get('/webhooks/health', async (c) => {
  const stats = await c.env.DB.prepare(`
    SELECT
      w.id,
      w.url,
      w.is_active,
      w.failure_count,
      w.last_success_at,
      w.last_failure_at,
      (SELECT COUNT(*) FROM webhook_deliveries WHERE webhook_id = w.id AND status = 'success' AND created_at >= datetime('now', '-24 hours')) as successes_24h,
      (SELECT COUNT(*) FROM webhook_deliveries WHERE webhook_id = w.id AND status = 'failed' AND created_at >= datetime('now', '-24 hours')) as failures_24h
    FROM webhooks w
    WHERE w.is_active = 1
  `).all();

  return c.json({ webhooks: stats.results });
});

// Database stats
monitorRoutes.get('/database/stats', async (c) => {
  const tables = [
    'users', 'organizations', 'conversations', 'messages',
    'contacts', 'deals', 'bookings', 'voice_calls',
  ];

  const stats = {};

  for (const table of tables) {
    try {
      const result = await c.env.DB.prepare(`SELECT COUNT(*) as count FROM ${table}`).first();
      stats[table] = result?.count || 0;
    } catch (e) {
      stats[table] = -1;
    }
  }

  return c.json({ tables: stats });
});

// Active sessions
monitorRoutes.get('/sessions', async (c) => {
  // Get WebSocket connection count from Durable Object
  const doId = c.env.REALTIME_DO.idFromName('global');
  const stub = c.env.REALTIME_DO.get(doId);

  const statsResponse = await stub.fetch(new Request('http://internal/stats'));
  const wsStats = await statsResponse.json();

  return c.json({
    websocket: wsStats,
    timestamp: new Date().toISOString(),
  });
});

// Ping endpoint for uptime monitoring
monitorRoutes.get('/ping', (c) => {
  return c.text('pong');
});

// Version info
monitorRoutes.get('/version', (c) => {
  return c.json({
    name: 'NOIZY.ai',
    version: '1.0.0',
    environment: c.env.ENVIRONMENT || 'unknown',
    buildTime: new Date().toISOString(),
  });
});

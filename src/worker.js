/**
 * NOIZY.ai - Main Worker Entry Point
 * Cloudflare Workers Edge Runtime
 */

import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { secureHeaders } from 'hono/secure-headers';
import { timing } from 'hono/timing';
import { prettyJSON } from 'hono/pretty-json';

// Route Imports
import { authRoutes } from './routes/auth.js';
import { userRoutes } from './routes/users.js';
import { orgRoutes } from './routes/organizations.js';
import { conversationRoutes } from './routes/conversations.js';
import { agentRoutes } from './routes/agents.js';
import { voiceRoutes } from './routes/voice.js';
import { paymentRoutes } from './routes/payments.js';
import { notificationRoutes } from './routes/notifications.js';
import { calendarRoutes } from './routes/calendar.js';
import { crmRoutes } from './routes/crm.js';
import { analyticsRoutes } from './routes/analytics.js';
import { monitorRoutes } from './routes/monitor.js';
import { webhookRoutes } from './routes/webhooks.js';
import { mcpRoutes } from './routes/mcp.js';

// Middleware
import { authMiddleware } from './middleware/auth.js';
import { rateLimitMiddleware } from './middleware/rateLimit.js';
import { errorHandler } from './middleware/errorHandler.js';

// Durable Objects
import { ConversationDurableObject } from './durable-objects/ConversationDO.js';
import { VoiceCallDurableObject } from './durable-objects/VoiceCallDO.js';
import { RateLimiterDurableObject } from './durable-objects/RateLimiterDO.js';
import { RealtimeDurableObject } from './durable-objects/RealtimeDO.js';

// Queue Handlers
import { handleEmailQueue } from './queues/email.js';
import { handleSmsQueue } from './queues/sms.js';
import { handlePushQueue } from './queues/push.js';
import { handleWebhookQueue } from './queues/webhook.js';
import { handleAnalyticsQueue } from './queues/analytics.js';
import { handleAiQueue } from './queues/ai.js';

// Cron Handlers
import { handleScheduled } from './cron/scheduler.js';

// Create Hono App
const app = new Hono();

// ============================================
// GLOBAL MIDDLEWARE
// ============================================
app.use('*', timing());
app.use('*', logger());
app.use('*', prettyJSON());
app.use('*', secureHeaders());
app.use('*', cors({
  origin: (origin) => origin || '*',
  allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization', 'X-API-Key', 'X-Request-ID'],
  exposeHeaders: ['X-Request-ID', 'X-RateLimit-Remaining'],
  credentials: true,
  maxAge: 86400,
}));

// Error Handler
app.onError(errorHandler);

// Request ID
app.use('*', async (c, next) => {
  const requestId = c.req.header('X-Request-ID') || crypto.randomUUID();
  c.set('requestId', requestId);
  c.header('X-Request-ID', requestId);
  await next();
});

// ============================================
// HEALTH & STATUS ROUTES
// ============================================
app.get('/', (c) => c.json({
  name: 'NOIZY.ai API',
  version: '1.0.0',
  status: 'operational',
  timestamp: new Date().toISOString(),
}));

app.get('/health', (c) => c.json({ status: 'healthy', timestamp: Date.now() }));

app.get('/ready', async (c) => {
  try {
    await c.env.DB.prepare('SELECT 1').first();
    return c.json({ status: 'ready', database: 'connected' });
  } catch (error) {
    return c.json({ status: 'degraded', database: 'error' }, 503);
  }
});

// ============================================
// API V1 ROUTES
// ============================================
const api = new Hono();

// Public Routes (no auth required)
api.route('/auth', authRoutes);
api.route('/webhooks', webhookRoutes);
api.route('/monitor', monitorRoutes);

// Protected Routes
api.use('*', rateLimitMiddleware);
api.use('*', authMiddleware);

api.route('/users', userRoutes);
api.route('/organizations', orgRoutes);
api.route('/conversations', conversationRoutes);
api.route('/agents', agentRoutes);
api.route('/voice', voiceRoutes);
api.route('/payments', paymentRoutes);
api.route('/notifications', notificationRoutes);
api.route('/calendar', calendarRoutes);
api.route('/crm', crmRoutes);
api.route('/analytics', analyticsRoutes);
api.route('/mcp', mcpRoutes);

// Mount API
app.route('/api/v1', api);
app.route('/v1', api);

// ============================================
// WEBSOCKET UPGRADE
// ============================================
app.get('/ws', async (c) => {
  const upgradeHeader = c.req.header('Upgrade');
  if (upgradeHeader !== 'websocket') {
    return c.json({ error: 'WebSocket upgrade required' }, 426);
  }

  const id = c.env.REALTIME_DO.idFromName('global');
  const stub = c.env.REALTIME_DO.get(id);
  return stub.fetch(c.req.raw);
});

// ============================================
// CATCH-ALL 404
// ============================================
app.notFound((c) => c.json({
  error: 'Not Found',
  message: `Route ${c.req.method} ${c.req.path} not found`,
  code: 'NOT_FOUND',
}, 404));

// ============================================
// EXPORT HANDLERS
// ============================================
export default {
  // HTTP Handler
  async fetch(request, env, ctx) {
    return app.fetch(request, env, ctx);
  },

  // Queue Handler
  async queue(batch, env, ctx) {
    const queueName = batch.queue;

    const handlers = {
      'noizy-emails': handleEmailQueue,
      'noizy-sms': handleSmsQueue,
      'noizy-push': handlePushQueue,
      'noizy-webhooks': handleWebhookQueue,
      'noizy-analytics': handleAnalyticsQueue,
      'noizy-ai': handleAiQueue,
    };

    const handler = handlers[queueName];
    if (handler) {
      await handler(batch, env, ctx);
    } else {
      console.error(`No handler for queue: ${queueName}`);
    }
  },

  // Cron Handler
  async scheduled(event, env, ctx) {
    ctx.waitUntil(handleScheduled(event, env));
  },
};

// Export Durable Objects
export {
  ConversationDurableObject,
  VoiceCallDurableObject,
  RateLimiterDurableObject,
  RealtimeDurableObject,
};

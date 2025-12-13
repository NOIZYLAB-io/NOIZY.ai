/**
 * NOIZY.ai - Analytics Routes
 * Dashboard metrics, events, and reporting
 */

import { Hono } from 'hono';
import { dateRangeSchema } from '../utils/validation.js';

export const analyticsRoutes = new Hono();

// Dashboard overview
analyticsRoutes.get('/dashboard', async (c) => {
  const user = c.get('user');
  const { organizationId, period = '30d' } = c.req.query();

  const dateFilter = getDateFilter(period);

  // Get key metrics
  const [conversations, bookings, deals, contacts] = await Promise.all([
    c.env.DB.prepare(`
      SELECT COUNT(*) as count, SUM(total_messages) as messages, SUM(total_tokens) as tokens
      FROM conversations
      WHERE user_id = ? AND created_at >= ?
    `).bind(user.id, dateFilter).first(),

    c.env.DB.prepare(`
      SELECT COUNT(*) as total,
             COUNT(CASE WHEN status = 'confirmed' THEN 1 END) as confirmed,
             COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed
      FROM bookings
      WHERE host_user_id = ? AND created_at >= ?
    `).bind(user.id, dateFilter).first(),

    organizationId ? c.env.DB.prepare(`
      SELECT COUNT(*) as total,
             SUM(CASE WHEN stage = 'won' THEN amount ELSE 0 END) as won_value,
             COUNT(CASE WHEN stage = 'won' THEN 1 END) as won_count
      FROM deals
      WHERE organization_id = ? AND created_at >= ?
    `).bind(organizationId, dateFilter).first() : null,

    organizationId ? c.env.DB.prepare(`
      SELECT COUNT(*) as total,
             COUNT(CASE WHEN created_at >= ? THEN 1 END) as new
      FROM contacts WHERE organization_id = ?
    `).bind(dateFilter, organizationId).first() : null,
  ]);

  // Get daily activity
  const dailyActivity = await c.env.DB.prepare(`
    SELECT DATE(created_at) as date, COUNT(*) as count
    FROM conversations
    WHERE user_id = ? AND created_at >= ?
    GROUP BY DATE(created_at)
    ORDER BY date
  `).bind(user.id, dateFilter).all();

  // Get agent usage
  const agentUsage = await c.env.DB.prepare(`
    SELECT agent_id, COUNT(*) as conversations, SUM(total_messages) as messages
    FROM conversations
    WHERE user_id = ? AND created_at >= ?
    GROUP BY agent_id
    ORDER BY conversations DESC
  `).bind(user.id, dateFilter).all();

  return c.json({
    period,
    metrics: {
      conversations: {
        count: conversations?.count || 0,
        messages: conversations?.messages || 0,
        tokens: conversations?.tokens || 0,
      },
      bookings: {
        total: bookings?.total || 0,
        confirmed: bookings?.confirmed || 0,
        completed: bookings?.completed || 0,
      },
      deals: deals ? {
        total: deals.total || 0,
        wonValue: deals.won_value || 0,
        wonCount: deals.won_count || 0,
      } : null,
      contacts: contacts ? {
        total: contacts.total || 0,
        new: contacts.new || 0,
      } : null,
    },
    charts: {
      dailyActivity: dailyActivity.results,
      agentUsage: agentUsage.results,
    },
  });
});

// Conversation analytics
analyticsRoutes.get('/conversations', async (c) => {
  const user = c.get('user');
  const { period = '30d' } = c.req.query();
  const dateFilter = getDateFilter(period);

  const stats = await c.env.DB.prepare(`
    SELECT
      COUNT(*) as total,
      AVG(total_messages) as avg_messages,
      AVG(total_tokens) as avg_tokens,
      COUNT(CASE WHEN channel = 'web' THEN 1 END) as web_count,
      COUNT(CASE WHEN channel = 'voice' THEN 1 END) as voice_count,
      COUNT(CASE WHEN channel = 'sms' THEN 1 END) as sms_count
    FROM conversations
    WHERE user_id = ? AND created_at >= ?
  `).bind(user.id, dateFilter).first();

  const byAgent = await c.env.DB.prepare(`
    SELECT agent_id, COUNT(*) as count, AVG(total_messages) as avg_messages
    FROM conversations
    WHERE user_id = ? AND created_at >= ?
    GROUP BY agent_id
  `).bind(user.id, dateFilter).all();

  const byHour = await c.env.DB.prepare(`
    SELECT strftime('%H', created_at) as hour, COUNT(*) as count
    FROM conversations
    WHERE user_id = ? AND created_at >= ?
    GROUP BY hour
    ORDER BY hour
  `).bind(user.id, dateFilter).all();

  return c.json({
    period,
    stats,
    byAgent: byAgent.results,
    byHour: byHour.results,
  });
});

// Voice analytics
analyticsRoutes.get('/voice', async (c) => {
  const user = c.get('user');
  const { period = '30d' } = c.req.query();
  const dateFilter = getDateFilter(period);

  const stats = await c.env.DB.prepare(`
    SELECT
      COUNT(*) as total_calls,
      SUM(duration) / 60 as total_minutes,
      AVG(duration) / 60 as avg_duration_minutes,
      COUNT(CASE WHEN direction = 'inbound' THEN 1 END) as inbound,
      COUNT(CASE WHEN direction = 'outbound' THEN 1 END) as outbound,
      COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
      COUNT(CASE WHEN status = 'no_answer' THEN 1 END) as no_answer
    FROM voice_calls
    WHERE user_id = ? AND created_at >= ?
  `).bind(user.id, dateFilter).first();

  const byDay = await c.env.DB.prepare(`
    SELECT DATE(created_at) as date, COUNT(*) as calls, SUM(duration) as duration
    FROM voice_calls
    WHERE user_id = ? AND created_at >= ?
    GROUP BY DATE(created_at)
    ORDER BY date
  `).bind(user.id, dateFilter).all();

  return c.json({ period, stats, byDay: byDay.results });
});

// Booking analytics
analyticsRoutes.get('/bookings', async (c) => {
  const user = c.get('user');
  const { period = '30d' } = c.req.query();
  const dateFilter = getDateFilter(period);

  const stats = await c.env.DB.prepare(`
    SELECT
      COUNT(*) as total,
      COUNT(CASE WHEN status = 'confirmed' THEN 1 END) as confirmed,
      COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
      COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled,
      COUNT(CASE WHEN status = 'no_show' THEN 1 END) as no_show
    FROM bookings
    WHERE host_user_id = ? AND created_at >= ?
  `).bind(user.id, dateFilter).first();

  const byType = await c.env.DB.prepare(`
    SELECT bt.name, COUNT(b.id) as count
    FROM bookings b
    JOIN booking_types bt ON b.booking_type_id = bt.id
    WHERE b.host_user_id = ? AND b.created_at >= ?
    GROUP BY bt.id
    ORDER BY count DESC
  `).bind(user.id, dateFilter).all();

  const byDay = await c.env.DB.prepare(`
    SELECT strftime('%w', start_time) as day_of_week, COUNT(*) as count
    FROM bookings
    WHERE host_user_id = ? AND created_at >= ?
    GROUP BY day_of_week
    ORDER BY day_of_week
  `).bind(user.id, dateFilter).all();

  return c.json({ period, stats, byType: byType.results, byDay: byDay.results });
});

// CRM analytics
analyticsRoutes.get('/crm', async (c) => {
  const { organizationId, period = '30d' } = c.req.query();
  const dateFilter = getDateFilter(period);

  if (!organizationId) {
    return c.json({ error: 'organizationId required' }, 400);
  }

  const [contacts, deals, pipeline] = await Promise.all([
    c.env.DB.prepare(`
      SELECT
        COUNT(*) as total,
        COUNT(CASE WHEN created_at >= ? THEN 1 END) as new,
        COUNT(CASE WHEN lifecycle_stage = 'customer' THEN 1 END) as customers
      FROM contacts WHERE organization_id = ?
    `).bind(dateFilter, organizationId).first(),

    c.env.DB.prepare(`
      SELECT
        COUNT(*) as total,
        SUM(amount) as total_value,
        SUM(CASE WHEN stage = 'won' THEN amount ELSE 0 END) as won_value,
        COUNT(CASE WHEN stage = 'won' THEN 1 END) as won_count,
        COUNT(CASE WHEN stage = 'lost' THEN 1 END) as lost_count
      FROM deals WHERE organization_id = ? AND created_at >= ?
    `).bind(organizationId, dateFilter).first(),

    c.env.DB.prepare(`
      SELECT stage, COUNT(*) as count, SUM(amount) as value
      FROM deals WHERE organization_id = ?
      GROUP BY stage
    `).bind(organizationId).all(),
  ]);

  const conversionRate = deals?.won_count && deals?.total
    ? ((deals.won_count / deals.total) * 100).toFixed(1)
    : 0;

  return c.json({
    period,
    contacts,
    deals: { ...deals, conversionRate },
    pipeline: pipeline.results,
  });
});

// Track event
analyticsRoutes.post('/events', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();

  const eventId = crypto.randomUUID();

  await c.env.DB.prepare(`
    INSERT INTO events (
      id, organization_id, user_id, session_id, event_name,
      event_category, event_action, event_label, event_value,
      page_url, properties
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    eventId,
    body.organizationId || null,
    user?.id || null,
    body.sessionId || null,
    body.eventName,
    body.category || null,
    body.action || null,
    body.label || null,
    body.value || null,
    body.pageUrl || null,
    JSON.stringify(body.properties || {})
  ).run();

  // Also send to analytics queue for aggregation
  await c.env.ANALYTICS_QUEUE.send({
    type: 'event',
    eventId,
    ...body,
    timestamp: Date.now(),
  });

  return c.json({ eventId }, 201);
});

// Track page view
analyticsRoutes.post('/pageviews', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();

  const pageviewId = crypto.randomUUID();

  await c.env.DB.prepare(`
    INSERT INTO page_views (
      id, organization_id, user_id, session_id,
      page_url, page_path, page_title, referrer
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    pageviewId,
    body.organizationId || null,
    user?.id || null,
    body.sessionId || null,
    body.pageUrl,
    body.pagePath || null,
    body.pageTitle || null,
    body.referrer || null
  ).run();

  return c.json({ pageviewId }, 201);
});

// Get reports
analyticsRoutes.get('/reports', async (c) => {
  const user = c.get('user');

  const reports = await c.env.DB.prepare(`
    SELECT * FROM reports WHERE user_id = ?
    ORDER BY created_at DESC
  `).bind(user.id).all();

  return c.json({ reports: reports.results });
});

// Create report
analyticsRoutes.post('/reports', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();

  const reportId = crypto.randomUUID();

  await c.env.DB.prepare(`
    INSERT INTO reports (
      id, organization_id, user_id, name, description,
      type, query, schedule, recipients, format
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    reportId,
    body.organizationId,
    user.id,
    body.name,
    body.description || null,
    body.type || 'one_time',
    JSON.stringify(body.query),
    body.schedule || null,
    JSON.stringify(body.recipients || []),
    body.format || 'pdf'
  ).run();

  const report = await c.env.DB.prepare(
    'SELECT * FROM reports WHERE id = ?'
  ).bind(reportId).first();

  return c.json({ report }, 201);
});

// Run report
analyticsRoutes.post('/reports/:id/run', async (c) => {
  const user = c.get('user');
  const reportId = c.req.param('id');

  const report = await c.env.DB.prepare(`
    SELECT * FROM reports WHERE id = ? AND user_id = ?
  `).bind(reportId, user.id).first();

  if (!report) {
    return c.json({ error: 'Report not found' }, 404);
  }

  // Queue report generation
  await c.env.ANALYTICS_QUEUE.send({
    type: 'generate_report',
    reportId,
    userId: user.id,
    query: JSON.parse(report.query),
    format: report.format,
    timestamp: Date.now(),
  });

  await c.env.DB.prepare(`
    UPDATE reports SET last_run_at = datetime('now') WHERE id = ?
  `).bind(reportId).run();

  return c.json({ message: 'Report generation started' });
});

// Dashboards
analyticsRoutes.get('/dashboards', async (c) => {
  const user = c.get('user');

  const dashboards = await c.env.DB.prepare(`
    SELECT * FROM dashboards
    WHERE user_id = ? OR is_shared = 1
    ORDER BY is_default DESC, name
  `).bind(user.id).all();

  return c.json({ dashboards: dashboards.results });
});

analyticsRoutes.post('/dashboards', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();

  const dashboardId = crypto.randomUUID();

  await c.env.DB.prepare(`
    INSERT INTO dashboards (id, organization_id, user_id, name, description, layout)
    VALUES (?, ?, ?, ?, ?, ?)
  `).bind(
    dashboardId,
    body.organizationId,
    user.id,
    body.name,
    body.description || null,
    JSON.stringify(body.layout || [])
  ).run();

  const dashboard = await c.env.DB.prepare(
    'SELECT * FROM dashboards WHERE id = ?'
  ).bind(dashboardId).first();

  return c.json({ dashboard }, 201);
});

// Widgets
analyticsRoutes.post('/dashboards/:id/widgets', async (c) => {
  const dashboardId = c.req.param('id');
  const body = await c.req.json();

  const widgetId = crypto.randomUUID();

  await c.env.DB.prepare(`
    INSERT INTO widgets (id, dashboard_id, type, name, query, config, position_x, position_y, width, height)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    widgetId,
    dashboardId,
    body.type,
    body.name,
    JSON.stringify(body.query),
    JSON.stringify(body.config || {}),
    body.positionX || 0,
    body.positionY || 0,
    body.width || 4,
    body.height || 2
  ).run();

  const widget = await c.env.DB.prepare(
    'SELECT * FROM widgets WHERE id = ?'
  ).bind(widgetId).first();

  return c.json({ widget }, 201);
});

// Helper
function getDateFilter(period) {
  const now = new Date();
  const days = period === '7d' ? 7 : period === '30d' ? 30 : period === '90d' ? 90 : 30;
  const date = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return date.toISOString();
}

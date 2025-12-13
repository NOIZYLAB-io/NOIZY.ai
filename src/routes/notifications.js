/**
 * NOIZY.ai - Notification Routes
 * Email, SMS, Push notifications
 */

import { Hono } from 'hono';
import { NotFoundError } from '../middleware/errorHandler.js';

export const notificationRoutes = new Hono();

// Get notifications
notificationRoutes.get('/', async (c) => {
  const user = c.get('user');
  const { unreadOnly, type, page = 1, limit = 50 } = c.req.query();
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let sql = 'SELECT * FROM notifications WHERE user_id = ?';
  const params = [user.id];

  if (unreadOnly === 'true') {
    sql += ' AND read_at IS NULL';
  }

  if (type) {
    sql += ' AND type = ?';
    params.push(type);
  }

  sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), offset);

  const notifications = await c.env.DB.prepare(sql).bind(...params).all();

  const unreadCount = await c.env.DB.prepare(`
    SELECT COUNT(*) as count FROM notifications
    WHERE user_id = ? AND read_at IS NULL
  `).bind(user.id).first();

  return c.json({
    notifications: notifications.results,
    unreadCount: unreadCount.count,
    pagination: { page: parseInt(page), limit: parseInt(limit) },
  });
});

// Mark notification as read
notificationRoutes.patch('/:id/read', async (c) => {
  const user = c.get('user');
  const notificationId = c.req.param('id');

  const result = await c.env.DB.prepare(`
    UPDATE notifications SET read_at = datetime('now')
    WHERE id = ? AND user_id = ?
  `).bind(notificationId, user.id).run();

  if (result.changes === 0) throw new NotFoundError('Notification');

  return c.json({ message: 'Marked as read' });
});

// Mark all as read
notificationRoutes.post('/read-all', async (c) => {
  const user = c.get('user');

  await c.env.DB.prepare(`
    UPDATE notifications SET read_at = datetime('now')
    WHERE user_id = ? AND read_at IS NULL
  `).bind(user.id).run();

  return c.json({ message: 'All notifications marked as read' });
});

// Archive notification
notificationRoutes.patch('/:id/archive', async (c) => {
  const user = c.get('user');
  const notificationId = c.req.param('id');

  const result = await c.env.DB.prepare(`
    UPDATE notifications SET archived_at = datetime('now')
    WHERE id = ? AND user_id = ?
  `).bind(notificationId, user.id).run();

  if (result.changes === 0) throw new NotFoundError('Notification');

  return c.json({ message: 'Archived' });
});

// Send notification (internal/admin use)
notificationRoutes.post('/send', async (c) => {
  const { userId, type, channel, title, body, data = {}, actionUrl } = await c.req.json();

  const notificationId = crypto.randomUUID();

  // Save to database
  await c.env.DB.prepare(`
    INSERT INTO notifications (id, user_id, type, channel, title, body, data, action_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    notificationId,
    userId,
    type,
    channel,
    title,
    body,
    JSON.stringify(data),
    actionUrl || null
  ).run();

  // Queue for delivery
  switch (channel) {
    case 'email':
      await c.env.EMAIL_QUEUE.send({
        type: 'notification',
        to: userId, // Will be resolved to email
        data: { title, body, actionUrl, ...data },
      });
      break;

    case 'sms':
      await c.env.SMS_QUEUE.send({
        userId,
        message: body,
        data,
      });
      break;

    case 'push':
      await c.env.PUSH_QUEUE.send({
        userId,
        title,
        body,
        data,
        actionUrl,
      });
      break;
  }

  // Real-time notification via WebSocket
  const doId = c.env.REALTIME_DO.idFromName('global');
  const stub = c.env.REALTIME_DO.get(doId);
  await stub.fetch(new Request('http://internal/send', {
    method: 'POST',
    body: JSON.stringify({
      userId,
      message: {
        type: 'notification',
        notification: { id: notificationId, type, title, body, data },
      },
    }),
  }));

  return c.json({ notificationId }, 201);
});

// Push subscription management
notificationRoutes.post('/push/subscribe', async (c) => {
  const user = c.get('user');
  const { endpoint, keys } = await c.req.json();

  const subId = crypto.randomUUID();

  await c.env.DB.prepare(`
    INSERT INTO push_subscriptions (id, user_id, endpoint, p256dh, auth, user_agent)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(endpoint) DO UPDATE SET
      p256dh = excluded.p256dh,
      auth = excluded.auth,
      updated_at = datetime('now')
  `).bind(
    subId,
    user.id,
    endpoint,
    keys.p256dh,
    keys.auth,
    c.req.header('User-Agent')
  ).run();

  return c.json({ subscriptionId: subId }, 201);
});

notificationRoutes.post('/push/unsubscribe', async (c) => {
  const user = c.get('user');
  const { endpoint } = await c.req.json();

  await c.env.DB.prepare(`
    UPDATE push_subscriptions SET is_active = 0
    WHERE user_id = ? AND endpoint = ?
  `).bind(user.id, endpoint).run();

  return c.json({ message: 'Unsubscribed' });
});

// Get notification templates
notificationRoutes.get('/templates', async (c) => {
  const user = c.get('user');

  const templates = await c.env.DB.prepare(`
    SELECT * FROM notification_templates
    WHERE is_system = 1 OR organization_id IN (
      SELECT organization_id FROM organization_members WHERE user_id = ?
    )
    ORDER BY name
  `).bind(user.id).all();

  return c.json({ templates: templates.results });
});

// Create notification template
notificationRoutes.post('/templates', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();

  const templateId = crypto.randomUUID();

  await c.env.DB.prepare(`
    INSERT INTO notification_templates (
      id, organization_id, name, slug, channel, subject, body, variables
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    templateId,
    body.organizationId || null,
    body.name,
    body.slug,
    body.channel,
    body.subject || null,
    body.body,
    JSON.stringify(body.variables || [])
  ).run();

  const template = await c.env.DB.prepare(
    'SELECT * FROM notification_templates WHERE id = ?'
  ).bind(templateId).first();

  return c.json({ template }, 201);
});

// Get email logs
notificationRoutes.get('/email/logs', async (c) => {
  const user = c.get('user');
  const { page = 1, limit = 50 } = c.req.query();
  const offset = (parseInt(page) - 1) * parseInt(limit);

  const logs = await c.env.DB.prepare(`
    SELECT el.* FROM email_logs el
    JOIN organizations o ON el.organization_id = o.id
    JOIN organization_members om ON o.id = om.organization_id
    WHERE om.user_id = ?
    ORDER BY el.created_at DESC LIMIT ? OFFSET ?
  `).bind(user.id, parseInt(limit), offset).all();

  return c.json({
    logs: logs.results,
    pagination: { page: parseInt(page), limit: parseInt(limit) },
  });
});

// Get SMS logs
notificationRoutes.get('/sms/logs', async (c) => {
  const user = c.get('user');
  const { page = 1, limit = 50 } = c.req.query();
  const offset = (parseInt(page) - 1) * parseInt(limit);

  const logs = await c.env.DB.prepare(`
    SELECT * FROM sms_logs WHERE user_id = ?
    ORDER BY created_at DESC LIMIT ? OFFSET ?
  `).bind(user.id, parseInt(limit), offset).all();

  return c.json({
    logs: logs.results,
    pagination: { page: parseInt(page), limit: parseInt(limit) },
  });
});

// Send test notification
notificationRoutes.post('/test', async (c) => {
  const user = c.get('user');
  const { channel, templateId } = await c.req.json();

  const notification = {
    title: 'Test Notification',
    body: 'This is a test notification from NOIZY.ai',
    type: 'test',
  };

  if (templateId) {
    const template = await c.env.DB.prepare(
      'SELECT * FROM notification_templates WHERE id = ?'
    ).bind(templateId).first();

    if (template) {
      notification.title = template.subject || template.name;
      notification.body = template.body;
    }
  }

  switch (channel) {
    case 'email':
      await c.env.EMAIL_QUEUE.send({
        type: 'test',
        to: user.email,
        data: notification,
      });
      break;

    case 'sms':
      if (user.phone) {
        await c.env.SMS_QUEUE.send({
          to: user.phone,
          message: notification.body,
        });
      }
      break;

    case 'push':
      await c.env.PUSH_QUEUE.send({
        userId: user.id,
        ...notification,
      });
      break;
  }

  return c.json({ message: `Test ${channel} notification sent` });
});

// Notification preferences
notificationRoutes.get('/preferences', async (c) => {
  const user = c.get('user');

  const prefs = await c.env.DB.prepare(`
    SELECT notification_email, notification_sms, notification_push, marketing_emails
    FROM user_preferences WHERE user_id = ?
  `).bind(user.id).first();

  return c.json({
    preferences: {
      email: !!prefs?.notification_email,
      sms: !!prefs?.notification_sms,
      push: !!prefs?.notification_push,
      marketing: !!prefs?.marketing_emails,
    },
  });
});

notificationRoutes.patch('/preferences', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();

  const updates = [];
  const values = [];

  if (body.email !== undefined) {
    updates.push('notification_email = ?');
    values.push(body.email ? 1 : 0);
  }
  if (body.sms !== undefined) {
    updates.push('notification_sms = ?');
    values.push(body.sms ? 1 : 0);
  }
  if (body.push !== undefined) {
    updates.push('notification_push = ?');
    values.push(body.push ? 1 : 0);
  }
  if (body.marketing !== undefined) {
    updates.push('marketing_emails = ?');
    values.push(body.marketing ? 1 : 0);
  }

  if (updates.length > 0) {
    updates.push('updated_at = datetime("now")');
    values.push(user.id);

    await c.env.DB.prepare(`
      UPDATE user_preferences SET ${updates.join(', ')} WHERE user_id = ?
    `).bind(...values).run();
  }

  return c.json({ message: 'Preferences updated' });
});

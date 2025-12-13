/**
 * NOIZY.ai - Webhook Routes
 * External service webhooks and internal webhook management
 */

import { Hono } from 'hono';
import { createWebhookSchema } from '../utils/validation.js';
import { NotFoundError, ApiError } from '../middleware/errorHandler.js';

export const webhookRoutes = new Hono();

// ============================================
// EXTERNAL WEBHOOKS (No Auth)
// ============================================

// Stripe webhooks
webhookRoutes.post('/stripe', async (c) => {
  const signature = c.req.header('stripe-signature');
  const body = await c.req.text();

  // Verify signature
  if (!await verifyStripeSignature(body, signature, c.env.STRIPE_WEBHOOK_SECRET)) {
    return c.json({ error: 'Invalid signature' }, 401);
  }

  const event = JSON.parse(body);

  switch (event.type) {
    case 'checkout.session.completed':
      await handleCheckoutCompleted(c, event.data.object);
      break;

    case 'customer.subscription.created':
    case 'customer.subscription.updated':
      await handleSubscriptionUpdate(c, event.data.object);
      break;

    case 'customer.subscription.deleted':
      await handleSubscriptionCancelled(c, event.data.object);
      break;

    case 'invoice.paid':
      await handleInvoicePaid(c, event.data.object);
      break;

    case 'invoice.payment_failed':
      await handleInvoiceFailed(c, event.data.object);
      break;

    case 'payment_intent.succeeded':
      await handlePaymentSucceeded(c, event.data.object);
      break;
  }

  return c.json({ received: true });
});

// Twilio voice webhooks
webhookRoutes.post('/twilio/voice/:callId', async (c) => {
  const callId = c.req.param('callId');
  const body = await c.req.parseBody();

  // Generate TwiML response
  const twiml = generateTwiML(callId, body, c.env);

  return new Response(twiml, {
    headers: { 'Content-Type': 'application/xml' },
  });
});

// Twilio status callback
webhookRoutes.post('/twilio/status/:callId', async (c) => {
  const callId = c.req.param('callId');
  const body = await c.req.parseBody();

  // Update call status
  await c.env.DB.prepare(`
    UPDATE voice_calls SET
      status = ?,
      duration = ?,
      ended_at = CASE WHEN ? IN ('completed', 'busy', 'no-answer', 'failed', 'canceled') THEN datetime('now') ELSE ended_at END,
      updated_at = datetime('now')
    WHERE id = ?
  `).bind(
    mapTwilioStatus(body.CallStatus),
    parseInt(body.CallDuration) || 0,
    body.CallStatus,
    callId
  ).run();

  // End Durable Object session if call ended
  if (['completed', 'busy', 'no-answer', 'failed', 'canceled'].includes(body.CallStatus)) {
    const doId = c.env.VOICE_CALL_DO.idFromName(callId);
    const stub = c.env.VOICE_CALL_DO.get(doId);
    await stub.fetch(new Request('http://internal/end', {
      method: 'POST',
      body: JSON.stringify({ hangupCause: body.CallStatus }),
    }));
  }

  return c.text('OK');
});

// Twilio SMS webhook
webhookRoutes.post('/twilio/sms', async (c) => {
  const body = await c.req.parseBody();

  // Log inbound SMS
  await c.env.DB.prepare(`
    INSERT INTO sms_logs (
      id, to_phone, from_phone, body, direction, status, provider, provider_message_id
    ) VALUES (?, ?, ?, ?, 'inbound', 'received', 'twilio', ?)
  `).bind(
    crypto.randomUUID(),
    body.To,
    body.From,
    body.Body,
    body.MessageSid
  ).run();

  // Process message with AI if user exists
  const user = await c.env.DB.prepare(`
    SELECT id, preferred_agent FROM users WHERE phone = ?
  `).bind(body.From).first();

  if (user) {
    // Queue AI response
    await c.env.AI_QUEUE.send({
      type: 'sms_response',
      userId: user.id,
      agentId: user.preferred_agent || 'nova',
      message: body.Body,
      from: body.From,
      to: body.To,
    });
  }

  return new Response('<?xml version="1.0" encoding="UTF-8"?><Response></Response>', {
    headers: { 'Content-Type': 'application/xml' },
  });
});

// SendGrid webhook
webhookRoutes.post('/sendgrid', async (c) => {
  const events = await c.req.json();

  for (const event of events) {
    const status = mapSendGridStatus(event.event);
    if (status) {
      await c.env.DB.prepare(`
        UPDATE email_logs SET
          status = ?,
          opened_at = CASE WHEN ? = 'opened' THEN datetime('now') ELSE opened_at END,
          clicked_at = CASE WHEN ? = 'clicked' THEN datetime('now') ELSE clicked_at END,
          bounced_at = CASE WHEN ? = 'bounced' THEN datetime('now') ELSE bounced_at END
        WHERE provider_message_id = ?
      `).bind(status, event.event, event.event, event.event, event.sg_message_id).run();
    }
  }

  return c.json({ received: true });
});

// Google Calendar webhook
webhookRoutes.post('/google/calendar', async (c) => {
  // Handle calendar sync notifications
  const resourceId = c.req.header('X-Goog-Resource-ID');
  const channelId = c.req.header('X-Goog-Channel-ID');

  // Queue sync job
  await c.env.AI_QUEUE.send({
    type: 'calendar_sync',
    channelId,
    resourceId,
    timestamp: Date.now(),
  });

  return c.json({ received: true });
});

// ============================================
// INTERNAL WEBHOOK MANAGEMENT (Auth Required)
// ============================================

// List webhooks
webhookRoutes.get('/', async (c) => {
  const user = c.get('user');
  const { organizationId } = c.req.query();

  if (!organizationId) {
    return c.json({ error: 'organizationId required' }, 400);
  }

  const webhooks = await c.env.DB.prepare(`
    SELECT id, url, events, is_active, failure_count, last_triggered_at, created_at
    FROM webhooks WHERE organization_id = ?
  `).bind(organizationId).all();

  return c.json({
    webhooks: webhooks.results.map(w => ({
      ...w,
      events: JSON.parse(w.events || '[]'),
    })),
  });
});

// Create webhook
webhookRoutes.post('/', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();
  const data = createWebhookSchema.parse(body);

  const webhookId = crypto.randomUUID();
  const secret = data.secret || generateWebhookSecret();

  await c.env.DB.prepare(`
    INSERT INTO webhooks (id, organization_id, url, secret, events)
    VALUES (?, ?, ?, ?, ?)
  `).bind(
    webhookId,
    body.organizationId,
    data.url,
    secret,
    JSON.stringify(data.events)
  ).run();

  return c.json({
    webhook: {
      id: webhookId,
      url: data.url,
      events: data.events,
      secret, // Only shown once
    },
  }, 201);
});

// Update webhook
webhookRoutes.patch('/:id', async (c) => {
  const webhookId = c.req.param('id');
  const body = await c.req.json();

  const updates = [];
  const values = [];

  if (body.url) { updates.push('url = ?'); values.push(body.url); }
  if (body.events) { updates.push('events = ?'); values.push(JSON.stringify(body.events)); }
  if (body.isActive !== undefined) { updates.push('is_active = ?'); values.push(body.isActive ? 1 : 0); }

  if (updates.length > 0) {
    updates.push('updated_at = datetime("now")');
    values.push(webhookId);

    await c.env.DB.prepare(`
      UPDATE webhooks SET ${updates.join(', ')} WHERE id = ?
    `).bind(...values).run();
  }

  const webhook = await c.env.DB.prepare(
    'SELECT * FROM webhooks WHERE id = ?'
  ).bind(webhookId).first();

  return c.json({ webhook });
});

// Delete webhook
webhookRoutes.delete('/:id', async (c) => {
  const webhookId = c.req.param('id');

  await c.env.DB.prepare('DELETE FROM webhooks WHERE id = ?').bind(webhookId).run();

  return c.json({ message: 'Webhook deleted' });
});

// Test webhook
webhookRoutes.post('/:id/test', async (c) => {
  const webhookId = c.req.param('id');

  const webhook = await c.env.DB.prepare(
    'SELECT * FROM webhooks WHERE id = ?'
  ).bind(webhookId).first();

  if (!webhook) throw new NotFoundError('Webhook');

  // Send test event
  await c.env.WEBHOOK_QUEUE.send({
    webhookId,
    url: webhook.url,
    secret: webhook.secret,
    eventType: 'test',
    payload: {
      event: 'test',
      timestamp: Date.now(),
      message: 'This is a test webhook from NOIZY.ai',
    },
  });

  return c.json({ message: 'Test webhook queued' });
});

// Get webhook deliveries
webhookRoutes.get('/:id/deliveries', async (c) => {
  const webhookId = c.req.param('id');
  const { page = 1, limit = 50 } = c.req.query();
  const offset = (parseInt(page) - 1) * parseInt(limit);

  const deliveries = await c.env.DB.prepare(`
    SELECT * FROM webhook_deliveries
    WHERE webhook_id = ?
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `).bind(webhookId, parseInt(limit), offset).all();

  return c.json({
    deliveries: deliveries.results,
    pagination: { page: parseInt(page), limit: parseInt(limit) },
  });
});

// Retry delivery
webhookRoutes.post('/deliveries/:id/retry', async (c) => {
  const deliveryId = c.req.param('id');

  const delivery = await c.env.DB.prepare(`
    SELECT wd.*, w.url, w.secret
    FROM webhook_deliveries wd
    JOIN webhooks w ON wd.webhook_id = w.id
    WHERE wd.id = ?
  `).bind(deliveryId).first();

  if (!delivery) throw new NotFoundError('Delivery');

  await c.env.WEBHOOK_QUEUE.send({
    webhookId: delivery.webhook_id,
    url: delivery.url,
    secret: delivery.secret,
    eventType: delivery.event_type,
    payload: JSON.parse(delivery.payload),
    retryOf: deliveryId,
  });

  return c.json({ message: 'Retry queued' });
});

// ============================================
// HELPERS
// ============================================

async function verifyStripeSignature(body, signature, secret) {
  if (!signature || !secret) return false;

  const parts = signature.split(',').reduce((acc, part) => {
    const [key, value] = part.split('=');
    acc[key] = value;
    return acc;
  }, {});

  const timestamp = parts.t;
  const expectedSig = parts.v1;

  const payload = `${timestamp}.${body}`;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  const computed = Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');

  return computed === expectedSig;
}

function generateWebhookSecret() {
  const buffer = new Uint8Array(32);
  crypto.getRandomValues(buffer);
  return 'whsec_' + Array.from(buffer).map(b => b.toString(16).padStart(2, '0')).join('');
}

function generateTwiML(callId, body, env) {
  const greeting = "Hello! I'm Nova, your AI assistant. How can I help you today?";

  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Joanna">${greeting}</Say>
  <Gather input="speech" action="${env.APP_URL}/api/v1/webhooks/twilio/gather/${callId}" speechTimeout="auto">
    <Say voice="Polly.Joanna">I'm listening.</Say>
  </Gather>
</Response>`;
}

function mapTwilioStatus(status) {
  const map = {
    'queued': 'initiated',
    'ringing': 'ringing',
    'in-progress': 'in_progress',
    'completed': 'completed',
    'busy': 'busy',
    'no-answer': 'no_answer',
    'failed': 'failed',
    'canceled': 'canceled',
  };
  return map[status] || status;
}

function mapSendGridStatus(event) {
  const map = {
    'delivered': 'delivered',
    'open': 'opened',
    'click': 'clicked',
    'bounce': 'bounced',
    'spamreport': 'complained',
    'dropped': 'failed',
  };
  return map[event];
}

async function handleCheckoutCompleted(c, session) {
  // Create subscription record
  const orgId = session.metadata?.organizationId;
  if (!orgId) return;

  await c.env.DB.prepare(`
    UPDATE organizations SET
      stripe_customer_id = ?,
      stripe_subscription_id = ?,
      plan = 'professional',
      updated_at = datetime('now')
    WHERE id = ?
  `).bind(session.customer, session.subscription, orgId).run();
}

async function handleSubscriptionUpdate(c, subscription) {
  const orgId = subscription.metadata?.organizationId;
  if (!orgId) return;

  await c.env.DB.prepare(`
    INSERT INTO subscriptions (
      id, organization_id, stripe_subscription_id, stripe_customer_id,
      plan_id, plan_name, status, amount, currency, interval,
      current_period_start, current_period_end
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(stripe_subscription_id) DO UPDATE SET
      status = excluded.status,
      current_period_start = excluded.current_period_start,
      current_period_end = excluded.current_period_end,
      updated_at = datetime('now')
  `).bind(
    crypto.randomUUID(),
    orgId,
    subscription.id,
    subscription.customer,
    subscription.items.data[0]?.price?.id,
    subscription.items.data[0]?.price?.nickname || 'Professional',
    subscription.status,
    subscription.items.data[0]?.price?.unit_amount / 100,
    subscription.currency,
    subscription.items.data[0]?.price?.recurring?.interval,
    new Date(subscription.current_period_start * 1000).toISOString(),
    new Date(subscription.current_period_end * 1000).toISOString()
  ).run();
}

async function handleSubscriptionCancelled(c, subscription) {
  await c.env.DB.prepare(`
    UPDATE subscriptions SET status = 'canceled', canceled_at = datetime('now')
    WHERE stripe_subscription_id = ?
  `).bind(subscription.id).run();
}

async function handleInvoicePaid(c, invoice) {
  await c.env.DB.prepare(`
    INSERT INTO invoices (
      id, organization_id, stripe_invoice_id, number, status,
      amount_due, amount_paid, currency, paid_at, invoice_pdf
    ) VALUES (?, ?, ?, ?, 'paid', ?, ?, ?, datetime('now'), ?)
  `).bind(
    crypto.randomUUID(),
    null, // Would need to lookup by customer
    invoice.id,
    invoice.number,
    invoice.amount_due / 100,
    invoice.amount_paid / 100,
    invoice.currency,
    invoice.invoice_pdf
  ).run();
}

async function handleInvoiceFailed(c, invoice) {
  // Send notification about failed payment
  await c.env.EMAIL_QUEUE.send({
    type: 'payment_failed',
    to: invoice.customer_email,
    data: {
      invoiceNumber: invoice.number,
      amount: invoice.amount_due / 100,
      currency: invoice.currency,
    },
  });
}

async function handlePaymentSucceeded(c, paymentIntent) {
  await c.env.DB.prepare(`
    INSERT INTO payments (
      id, stripe_payment_intent_id, amount, currency, status, description
    ) VALUES (?, ?, ?, ?, 'succeeded', ?)
  `).bind(
    crypto.randomUUID(),
    paymentIntent.id,
    paymentIntent.amount / 100,
    paymentIntent.currency,
    paymentIntent.description
  ).run();
}

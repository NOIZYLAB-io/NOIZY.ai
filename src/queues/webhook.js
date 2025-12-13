/**
 * NOIZY.ai - Webhook Delivery Queue Handler
 */

export async function handleWebhookQueue(batch, env, ctx) {
  for (const message of batch.messages) {
    try {
      await deliverWebhook(message.body, env);
      message.ack();
    } catch (error) {
      console.error('Webhook delivery error:', error);
      if (message.attempts < 5) {
        // Exponential backoff: 1min, 5min, 15min, 1hr, 4hr
        const delays = [60, 300, 900, 3600, 14400];
        message.retry({ delaySeconds: delays[message.attempts - 1] || 14400 });
      } else {
        message.ack();
      }
    }
  }
}

async function deliverWebhook(data, env) {
  const { webhookId, url, secret, eventType, payload, retryOf } = data;

  const deliveryId = crypto.randomUUID();
  const timestamp = Date.now();

  // Generate signature
  const signature = await generateSignature(payload, secret, timestamp);

  const startTime = Date.now();

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Noizy-Signature': signature,
        'X-Noizy-Timestamp': String(timestamp),
        'X-Noizy-Event': eventType,
        'X-Noizy-Delivery': deliveryId,
        'User-Agent': 'NOIZY.ai-Webhook/1.0',
      },
      body: JSON.stringify({
        event: eventType,
        timestamp: new Date(timestamp).toISOString(),
        data: payload,
      }),
    });

    const duration = Date.now() - startTime;
    const responseBody = await response.text().catch(() => '');

    // Log delivery
    await env.DB.prepare(`
      INSERT INTO webhook_deliveries (
        id, webhook_id, event_type, payload, response_status,
        response_body, duration_ms, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      deliveryId,
      webhookId,
      eventType,
      JSON.stringify(payload),
      response.status,
      responseBody.substring(0, 1000),
      duration,
      response.ok ? 'success' : 'failed'
    ).run();

    if (response.ok) {
      // Update webhook success
      await env.DB.prepare(`
        UPDATE webhooks SET
          last_triggered_at = datetime('now'),
          last_success_at = datetime('now'),
          failure_count = 0
        WHERE id = ?
      `).bind(webhookId).run();
    } else {
      throw new Error(`Webhook returned ${response.status}`);
    }

    return { success: true, deliveryId, status: response.status };
  } catch (error) {
    const duration = Date.now() - startTime;

    // Log failed delivery
    await env.DB.prepare(`
      INSERT INTO webhook_deliveries (
        id, webhook_id, event_type, payload, duration_ms, status
      ) VALUES (?, ?, ?, ?, ?, 'failed')
    `).bind(
      deliveryId,
      webhookId,
      eventType,
      JSON.stringify(payload),
      duration
    ).run();

    // Update webhook failure count
    await env.DB.prepare(`
      UPDATE webhooks SET
        last_triggered_at = datetime('now'),
        last_failure_at = datetime('now'),
        last_failure_reason = ?,
        failure_count = failure_count + 1
      WHERE id = ?
    `).bind(error.message, webhookId).run();

    // Disable webhook if too many failures
    await env.DB.prepare(`
      UPDATE webhooks SET is_active = 0
      WHERE id = ? AND failure_count >= 10
    `).bind(webhookId).run();

    throw error;
  }
}

async function generateSignature(payload, secret, timestamp) {
  const encoder = new TextEncoder();
  const data = `${timestamp}.${JSON.stringify(payload)}`;

  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
  const signatureHex = Array.from(new Uint8Array(signature))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

  return `v1=${signatureHex}`;
}

// Helper to trigger webhook from anywhere in the app
export async function triggerWebhook(env, organizationId, eventType, data) {
  const webhooks = await env.DB.prepare(`
    SELECT * FROM webhooks
    WHERE organization_id = ? AND is_active = 1
    AND json_extract(events, '$') LIKE ?
  `).bind(organizationId, `%"${eventType}"%`).all();

  for (const webhook of webhooks.results) {
    await env.WEBHOOK_QUEUE.send({
      webhookId: webhook.id,
      url: webhook.url,
      secret: webhook.secret,
      eventType,
      payload: data,
    });
  }
}

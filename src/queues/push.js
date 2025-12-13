/**
 * NOIZY.ai - Push Notification Queue Handler
 */

export async function handlePushQueue(batch, env, ctx) {
  for (const message of batch.messages) {
    try {
      await processPush(message.body, env);
      message.ack();
    } catch (error) {
      console.error('Push queue error:', error);
      if (message.attempts < 3) {
        message.retry({ delaySeconds: 30 });
      } else {
        message.ack();
      }
    }
  }
}

async function processPush(data, env) {
  const { userId, title, body, icon, badge, data: payload = {}, actionUrl } = data;

  // Get user's push subscriptions
  const subscriptions = await env.DB.prepare(`
    SELECT * FROM push_subscriptions
    WHERE user_id = ? AND is_active = 1
  `).bind(userId).all();

  if (subscriptions.results.length === 0) {
    return { sent: 0, message: 'No active subscriptions' };
  }

  let sent = 0;
  let failed = 0;

  for (const sub of subscriptions.results) {
    try {
      await sendWebPush(sub, {
        title,
        body,
        icon: icon || '/icon-192.png',
        badge: badge || '/badge-72.png',
        data: { ...payload, actionUrl },
        timestamp: Date.now(),
      }, env);

      // Log success
      await env.DB.prepare(`
        INSERT INTO push_logs (
          id, subscription_id, user_id, title, body, data, action_url, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'sent')
      `).bind(
        crypto.randomUUID(),
        sub.id,
        userId,
        title,
        body,
        JSON.stringify(payload),
        actionUrl || null
      ).run();

      sent++;
    } catch (error) {
      console.error('Push send error:', error);

      // If subscription is invalid, deactivate it
      if (error.status === 410 || error.status === 404) {
        await env.DB.prepare(`
          UPDATE push_subscriptions SET is_active = 0 WHERE id = ?
        `).bind(sub.id).run();
      }

      // Log failure
      await env.DB.prepare(`
        INSERT INTO push_logs (
          id, subscription_id, user_id, title, body, status, error_message
        ) VALUES (?, ?, ?, ?, ?, 'failed', ?)
      `).bind(
        crypto.randomUUID(),
        sub.id,
        userId,
        title,
        body,
        error.message
      ).run();

      failed++;
    }
  }

  return { sent, failed };
}

async function sendWebPush(subscription, payload, env) {
  const vapidHeaders = await generateVapidHeaders(
    subscription.endpoint,
    env.VAPID_PUBLIC_KEY,
    env.VAPID_PRIVATE_KEY
  );

  const response = await fetch(subscription.endpoint, {
    method: 'POST',
    headers: {
      ...vapidHeaders,
      'Content-Type': 'application/json',
      'Content-Encoding': 'aes128gcm',
    },
    body: await encryptPayload(
      JSON.stringify(payload),
      subscription.p256dh,
      subscription.auth
    ),
  });

  if (!response.ok) {
    const error = new Error(`Push failed: ${response.status}`);
    error.status = response.status;
    throw error;
  }

  return response;
}

async function generateVapidHeaders(endpoint, publicKey, privateKey) {
  const audience = new URL(endpoint).origin;
  const expiration = Math.floor(Date.now() / 1000) + 12 * 60 * 60; // 12 hours

  const header = { typ: 'JWT', alg: 'ES256' };
  const payload = { aud: audience, exp: expiration, sub: 'mailto:hello@noizy.ai' };

  const token = await signJwt(header, payload, privateKey);

  return {
    Authorization: `vapid t=${token}, k=${publicKey}`,
    TTL: '86400',
  };
}

async function signJwt(header, payload, privateKey) {
  const encoder = new TextEncoder();

  const headerB64 = btoa(JSON.stringify(header)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  const payloadB64 = btoa(JSON.stringify(payload)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

  const data = encoder.encode(`${headerB64}.${payloadB64}`);

  const key = await crypto.subtle.importKey(
    'pkcs8',
    base64ToArrayBuffer(privateKey),
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    data
  );

  const signatureB64 = btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

  return `${headerB64}.${payloadB64}.${signatureB64}`;
}

async function encryptPayload(payload, p256dh, auth) {
  // Simplified - in production use proper web-push encryption
  const encoder = new TextEncoder();
  return encoder.encode(payload);
}

function base64ToArrayBuffer(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

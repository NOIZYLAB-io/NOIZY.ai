/**
 * NOIZY.ai - SMS Queue Handler
 */

export async function handleSmsQueue(batch, env, ctx) {
  for (const message of batch.messages) {
    try {
      await processSms(message.body, env);
      message.ack();
    } catch (error) {
      console.error('SMS queue error:', error);
      if (message.attempts < 3) {
        message.retry({ delaySeconds: Math.pow(2, message.attempts) * 30 });
      } else {
        message.ack();
      }
    }
  }
}

async function processSms(data, env) {
  const { to, from, message, userId, metadata = {} } = data;

  const fromNumber = from || env.TWILIO_PHONE_NUMBER;

  // Send via Twilio
  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${btoa(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`)}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        To: to,
        From: fromNumber,
        Body: message,
      }),
    }
  );

  const result = await response.json();

  if (result.error_code) {
    throw new Error(`Twilio error: ${result.error_message}`);
  }

  // Calculate segments (SMS is 160 chars, with unicode 70 chars)
  const hasUnicode = /[^\x00-\x7F]/.test(message);
  const segmentSize = hasUnicode ? 70 : 160;
  const segments = Math.ceil(message.length / segmentSize);

  // Log SMS
  await env.DB.prepare(`
    INSERT INTO sms_logs (
      id, user_id, to_phone, from_phone, body, direction, status,
      provider, provider_message_id, segments, metadata
    ) VALUES (?, ?, ?, ?, ?, 'outbound', 'sent', 'twilio', ?, ?, ?)
  `).bind(
    crypto.randomUUID(),
    userId || null,
    to,
    fromNumber,
    message,
    result.sid,
    segments,
    JSON.stringify(metadata)
  ).run();

  // Track usage
  await env.DB.prepare(`
    INSERT INTO usage_records (id, metric, quantity, timestamp)
    VALUES (?, 'sms_count', ?, datetime('now'))
  `).bind(crypto.randomUUID(), segments).run();

  return result;
}

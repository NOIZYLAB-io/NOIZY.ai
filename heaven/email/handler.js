/**
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 * NOIZY.AI EMAIL HANDLER
 *
 * Routes incoming emails to appropriate handlers and triggers automations.
 * Supports: help@, support@, bookings@, book@, info@, and forwards unknowns.
 *
 * GORUNFREE - Rob Plowman + Claude - December 2025
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 */

import { EMAIL_TEMPLATES, getTemplate } from './templates.js';

/**
 * Main email handler - processes all incoming emails
 * @param {Object} message - Email message object from Cloudflare Email Workers
 * @param {Object} env - Environment bindings (D1, KV, Queues, etc.)
 */
export async function handleEmail(message, env) {
  const { from, to, subject, raw } = message;
  const toAddress = to.toLowerCase();
  const timestamp = new Date().toISOString();

  // Generate unique email ID
  const emailId = 'EML-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 6).toUpperCase();

  try {
    // Log all incoming emails to D1
    await env.DB.prepare(`
      INSERT INTO emails (id, from_addr, to_addr, subject, raw_content, status, created_at)
      VALUES (?, ?, ?, ?, ?, 'received', ?)
    `).bind(emailId, from, to, subject, raw, timestamp).run();

    // Extract the prefix before @ for routing
    const prefix = toAddress.split('@')[0];

    // Route based on address prefix
    if (prefix === 'help' || prefix === 'support') {
      // Create repair ticket from email
      const repairId = await createRepairFromEmail(message, env);
      await sendAutoReply(from, 'repair_received', { repair_id: repairId }, env);
      await updateEmailStatus(emailId, 'processed', 'repair_created', env);

    } else if (prefix === 'bookings' || prefix === 'book') {
      // Queue for calendar processing
      await env.COMMAND_QUEUE.send({
        type: 'booking_request',
        email_id: emailId,
        from,
        subject,
        body: raw,
        timestamp
      });
      await sendAutoReply(from, 'booking_received', {}, env);
      await updateEmailStatus(emailId, 'queued', 'booking_queued', env);

    } else if (prefix === 'info') {
      // Auto-response with info
      await sendAutoReply(from, 'info_response', {}, env);
      await updateEmailStatus(emailId, 'processed', 'info_sent', env);

    } else if (prefix === 'newsletter' || prefix === 'updates') {
      // Handle newsletter subscriptions
      await handleNewsletterSignup(from, raw, env);
      await sendAutoReply(from, 'newsletter_welcome', {}, env);
      await updateEmailStatus(emailId, 'processed', 'newsletter_signup', env);

    } else if (prefix === 'unsubscribe') {
      // Handle unsubscribe requests
      await handleUnsubscribe(from, env);
      await sendAutoReply(from, 'unsubscribe_confirm', {}, env);
      await updateEmailStatus(emailId, 'processed', 'unsubscribed', env);

    } else {
      // Forward unknown addresses to Rob
      await forwardToRob(message, env);
      await updateEmailStatus(emailId, 'forwarded', 'forwarded_to_rob', env);
    }

    return { success: true, emailId };

  } catch (error) {
    console.error('Email handler error:', error);
    // Log the error but don't crash
    await env.DB.prepare(`
      UPDATE emails SET status = 'error', notes = ? WHERE id = ?
    `).bind(error.message, emailId).run();

    // Still try to forward to Rob as fallback
    try {
      await forwardToRob(message, env);
    } catch (fwdError) {
      console.error('Forward failed:', fwdError);
    }

    return { success: false, error: error.message };
  }
}

/**
 * Creates a repair ticket from an incoming email
 */
async function createRepairFromEmail(message, env) {
  const { from, subject, raw } = message;
  const timestamp = new Date().toISOString();

  // Generate repair ID
  const repairId = 'REP-' + Date.now().toString(36).toUpperCase();

  // Extract customer info from email
  const customerName = extractNameFromEmail(from);
  const deviceType = detectDeviceFromContent(subject + ' ' + raw);
  const urgencyLevel = detectUrgency(subject + ' ' + raw);

  // Insert repair record
  await env.DB.prepare(`
    INSERT INTO repairs (
      id, customer_email, customer_name, customer_phone,
      device_type, issue, status, price, urgency, source, created_at
    ) VALUES (?, ?, ?, '', ?, ?, 'new', ?, ?, 'email', ?)
  `).bind(
    repairId,
    from,
    customerName,
    deviceType,
    subject + '\n\n' + raw,
    urgencyLevel === 'rush' ? 119 : 89,
    urgencyLevel,
    timestamp
  ).run();

  // Create initial timeline entry
  await env.DB.prepare(`
    INSERT INTO repair_timeline (repair_id, event_type, title, note, created_at)
    VALUES (?, 'created', 'Repair Request Received', 'Created from email', ?)
  `).bind(repairId, timestamp).run();

  // Notify admin via queue (for Slack/webhook notifications)
  try {
    await env.COMMAND_QUEUE.send({
      type: 'new_repair_notification',
      repair_id: repairId,
      customer_name: customerName,
      customer_email: from,
      device_type: deviceType,
      urgency: urgencyLevel,
      timestamp
    });
  } catch (e) {
    // Queue notification is optional
    console.error('Failed to queue notification:', e);
  }

  return repairId;
}

/**
 * Sends an auto-reply email using a template
 */
async function sendAutoReply(to, templateName, variables = {}, env) {
  // First try to get template from KV (allows runtime customization)
  let template = await env.KV_CONFIG.get(`email_template_${templateName}`, 'json');

  // Fall back to built-in templates
  if (!template) {
    template = getTemplate(templateName);
  }

  if (!template) {
    console.error(`Template not found: ${templateName}`);
    return false;
  }

  let body = template.body;
  let subject = template.subject;

  // Replace variables in template
  for (const [key, value] of Object.entries(variables)) {
    const regex = new RegExp(`{{${key}}}`, 'g');
    body = body.replace(regex, value);
    subject = subject.replace(regex, value);
  }

  return await sendEmail({
    to,
    subject,
    body,
    replyTo: template.replyTo || 'help@noizylab.ca'
  }, env);
}

/**
 * Forwards an email to Rob (owner)
 */
async function forwardToRob(message, env) {
  const robEmail = await env.KV_CONFIG.get('admin_email') || 'rsplowman@icloud.com';

  return await sendEmail({
    to: robEmail,
    subject: `[FWD] ${message.subject}`,
    body: `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FORWARDED EMAIL
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
From: ${message.from}
To: ${message.to}
Subject: ${message.subject}
Date: ${new Date().toISOString()}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${message.raw}`,
    replyTo: message.from
  }, env);
}

/**
 * Sends an email using MailChannels API (free with Cloudflare Workers)
 */
async function sendEmail({ to, subject, body, replyTo, html }, env) {
  const fromEmail = await env.KV_CONFIG.get('from_email') || 'noreply@noizylab.ca';
  const fromName = await env.KV_CONFIG.get('from_name') || 'NOIZYLAB';

  const content = [];

  // Add plain text content
  content.push({ type: 'text/plain', value: body });

  // Add HTML content if provided
  if (html) {
    content.push({ type: 'text/html', value: html });
  }

  const payload = {
    personalizations: [{
      to: [{ email: to }],
      ...(replyTo && { reply_to: { email: replyTo } })
    }],
    from: {
      email: fromEmail,
      name: fromName
    },
    subject,
    content
  };

  // Add DKIM configuration if available
  const dkimKey = await env.KV_CONFIG.get('dkim_private_key');
  if (dkimKey) {
    payload.personalizations[0].dkim_domain = 'noizylab.ca';
    payload.personalizations[0].dkim_selector = 'mailchannels';
    payload.personalizations[0].dkim_private_key = dkimKey;
  }

  try {
    const response = await fetch('https://api.mailchannels.net/tx/v1/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('MailChannels error:', response.status, errorText);
      return false;
    }

    // Log sent email
    await env.DB.prepare(`
      INSERT INTO email_log (to_addr, subject, status, sent_at)
      VALUES (?, ?, 'sent', ?)
    `).bind(to, subject, new Date().toISOString()).run();

    return true;

  } catch (error) {
    console.error('Email send error:', error);

    // Log failed email
    await env.DB.prepare(`
      INSERT INTO email_log (to_addr, subject, status, error, sent_at)
      VALUES (?, ?, 'failed', ?, ?)
    `).bind(to, subject, error.message, new Date().toISOString()).run();

    return false;
  }
}

/**
 * Updates email status in database
 */
async function updateEmailStatus(emailId, status, notes, env) {
  await env.DB.prepare(`
    UPDATE emails SET status = ?, notes = ?, updated_at = ? WHERE id = ?
  `).bind(status, notes, new Date().toISOString(), emailId).run();
}

/**
 * Handles newsletter signup
 */
async function handleNewsletterSignup(email, message, env) {
  const timestamp = new Date().toISOString();

  // Check if already subscribed
  const existing = await env.DB.prepare(`
    SELECT id FROM newsletter_subscribers WHERE email = ?
  `).bind(email).first();

  if (!existing) {
    await env.DB.prepare(`
      INSERT INTO newsletter_subscribers (email, source, subscribed_at)
      VALUES (?, 'email', ?)
    `).bind(email, timestamp).run();
  }
}

/**
 * Handles unsubscribe requests
 */
async function handleUnsubscribe(email, env) {
  await env.DB.prepare(`
    UPDATE newsletter_subscribers SET unsubscribed_at = ?, status = 'unsubscribed' WHERE email = ?
  `).bind(new Date().toISOString(), email).run();
}

/**
 * Extract name from email address
 */
function extractNameFromEmail(email) {
  const localPart = email.split('@')[0];
  // Convert underscores, dots, and common separators to spaces
  return localPart
    .replace(/[._-]/g, ' ')
    .replace(/\d+/g, '') // Remove numbers
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
    .trim() || 'Customer';
}

/**
 * Detect device type from email content
 */
function detectDeviceFromContent(content) {
  const contentLower = content.toLowerCase();

  if (contentLower.includes('macbook')) return 'MacBook';
  if (contentLower.includes('imac')) return 'iMac';
  if (contentLower.includes('mac mini')) return 'Mac Mini';
  if (contentLower.includes('mac studio')) return 'Mac Studio';
  if (contentLower.includes('mac pro')) return 'Mac Pro';
  if (contentLower.includes('laptop')) return 'Laptop';
  if (contentLower.includes('desktop')) return 'Desktop PC';
  if (contentLower.includes('pc')) return 'Desktop PC';
  if (contentLower.includes('dell')) return 'Dell Computer';
  if (contentLower.includes('hp ') || contentLower.includes('hewlett')) return 'HP Computer';
  if (contentLower.includes('lenovo') || contentLower.includes('thinkpad')) return 'Lenovo Computer';
  if (contentLower.includes('asus')) return 'ASUS Computer';
  if (contentLower.includes('acer')) return 'Acer Computer';

  return 'Unknown - Needs Assessment';
}

/**
 * Detect urgency level from content
 */
function detectUrgency(content) {
  const contentLower = content.toLowerCase();

  const urgentKeywords = [
    'urgent', 'emergency', 'asap', 'immediately', 'rush',
    'critical', 'deadline', 'today', 'tomorrow', 'as soon as possible',
    'need it fast', 'very important', 'work computer', 'business critical'
  ];

  for (const keyword of urgentKeywords) {
    if (contentLower.includes(keyword)) {
      return 'rush';
    }
  }

  return 'normal';
}

export { sendEmail, sendAutoReply, forwardToRob };

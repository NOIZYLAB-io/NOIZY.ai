/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   EMAIL HANDLER — NOIZY.AI Email Processing System
 *
 *   Routes:
 *     help@, support@   → Create repair ticket
 *     bookings@, book@  → Queue for calendar processing
 *     info@             → Auto-response with info
 *     *                 → Forward to Rob
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { sendEmail } from './api.js';

export async function handleEmail(message, env) {
  const { from, to, subject, raw } = message;
  const toAddress = to.toLowerCase();
  const timestamp = new Date().toISOString();

  // Log all incoming emails
  await env.DB_EMAIL.prepare(`
    INSERT INTO emails (from_addr, to_addr, subject, raw_content, status, created_at)
    VALUES (?, ?, ?, ?, 'received', ?)
  `).bind(from, to, subject, raw, timestamp).run();

  // Route based on address
  if (toAddress.startsWith('help@') || toAddress.startsWith('support@')) {
    // Create repair ticket
    await createRepairFromEmail(message, env);
    await sendAutoReply(from, 'repair_received', env);

  } else if (toAddress.startsWith('bookings@') || toAddress.startsWith('book@')) {
    // Queue for calendar processing
    if (env.COMMAND_QUEUE) {
      await env.COMMAND_QUEUE.send({
        type: 'booking_request',
        from,
        subject,
        body: raw,
        timestamp
      });
    }
    await sendAutoReply(from, 'booking_received', env);

  } else if (toAddress.startsWith('info@')) {
    // Auto-response with info
    await sendAutoReply(from, 'info_response', env);

  } else {
    // Forward to Rob
    await forwardToRob(message, env);
  }
}

async function createRepairFromEmail(message, env) {
  const { from, subject, raw } = message;

  // Extract customer info from email
  const customerName = from.split('@')[0].replace(/[._]/g, ' ');
  const repairId = 'REP-' + Date.now().toString(36).toUpperCase();
  const timestamp = new Date().toISOString();

  await env.DB_REPAIRS.prepare(`
    INSERT INTO repairs (id, customer_email, customer_name, device_type, issue, status, source, created_at)
    VALUES (?, ?, ?, 'Unknown - Email', ?, 'new', 'email', ?)
  `).bind(repairId, from, customerName, subject + '\n\n' + raw, timestamp).run();

  // Add timeline event
  await env.DB_REPAIRS.prepare(`
    INSERT INTO repair_timeline (repair_id, event, note, created_at)
    VALUES (?, 'created', 'Repair request received via email', ?)
  `).bind(repairId, timestamp).run();

  // Notify Rob via queue if available
  if (env.COMMAND_QUEUE) {
    await env.COMMAND_QUEUE.send({
      type: 'notify_rob',
      message: `New email repair: ${repairId} from ${from} - ${subject.slice(0, 50)}...`
    });
  }

  return repairId;
}

async function sendAutoReply(to, templateName, env) {
  // Try to get template from KV
  let template = null;
  if (env.KV_CONFIG) {
    template = await env.KV_CONFIG.get(`email_template_${templateName}`, 'json');
  }

  // Fallback to default templates
  if (!template) {
    template = getDefaultTemplate(templateName);
  }

  if (!template) return;

  await sendEmail({
    to,
    subject: template.subject,
    body: template.body
  }, env);
}

async function forwardToRob(message, env) {
  await sendEmail({
    to: 'rsplowman@icloud.com',
    subject: `[FWD] ${message.subject}`,
    body: `From: ${message.from}\nTo: ${message.to}\nDate: ${new Date().toISOString()}\n\n${message.raw}`
  }, env);
}

function getDefaultTemplate(name) {
  const templates = {
    repair_received: {
      subject: "We got your repair request! - NOIZYLAB",
      body: `Hey there!

We received your repair request and we're on it.

What happens next:
1. We'll review your issue within 24 hours
2. You'll get a quote (usually $89 flat rate)
3. We'll schedule a time that works for you

Got questions? Just reply to this email.

- The NOIZYLAB Team
Ottawa's $89 CPU Repair Shop`
    },

    booking_received: {
      subject: "Booking request received - NOIZYLAB",
      body: `Thanks for reaching out!

We got your booking request and will confirm your appointment within 24 hours.

- The NOIZYLAB Team`
    },

    info_response: {
      subject: "Thanks for contacting NOIZYLAB",
      body: `Hey!

Thanks for reaching out to NOIZYLAB.

WHAT WE DO:
- $89 flat-rate CPU repairs
- Fast turnaround (usually same week)
- Ottawa area service

BOOK A REPAIR:
Visit: https://noizylab.ca/book

Or just reply to this email with your issue!

- Rob @ NOIZYLAB`
    }
  };

  return templates[name] || null;
}

export { sendAutoReply, createRepairFromEmail, forwardToRob };

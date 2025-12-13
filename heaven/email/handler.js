/**
 * NOIZY.AI Email Handler
 * Routes incoming emails to appropriate handlers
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
    await env.COMMAND_QUEUE.send({
      type: 'booking_request',
      from,
      subject,
      body: raw,
      timestamp
    });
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

  // Notify Rob
  if (env.COMMAND_QUEUE) {
    await env.COMMAND_QUEUE.send({
      type: 'notify_rob',
      message: `New email repair: ${repairId} from ${from}`
    });
  }
}

async function sendAutoReply(to, templateName, env) {
  const template = await env.KV_CONFIG.get(`email_template_${templateName}`, 'json');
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
    body: `From: ${message.from}\n\n${message.raw}`
  }, env);
}

export { sendEmail };

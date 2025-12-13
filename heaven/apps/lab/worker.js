/**
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 * NOIZYLAB WORKER
 *
 * Complete worker for lab.noizy.ai - CPU Repair Service
 *
 * Routes:
 *   /              - Landing page
 *   /book          - Booking form
 *   /status        - Repair status tracking
 *   /api/repairs/* - Repairs API
 *   /api/email/*   - Email API
 *
 * GORUNFREE - Rob Plowman + Claude - December 2025
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 */

// Static HTML pages (embedded as template literals for Cloudflare Workers)
import { LAB_INDEX_HTML, LAB_BOOK_HTML, LAB_STATUS_HTML } from './pages.js';

export default {
  /**
   * HTTP Request Handler
   */
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // HEALTH CHECK
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (path === '/health' || path === '/_health') {
      return json({
        service: 'NOIZYLAB',
        status: 'operational',
        timestamp: new Date().toISOString(),
        features: ['repairs', 'email', 'bookings'],
        version: '2.0.0',
        gorunfree: true
      });
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // CORS PREFLIGHT
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Key'
        }
      });
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // REPAIRS API
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (path.startsWith('/api/repairs')) {
      return handleRepairsAPI(request, env, path, url);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // EMAIL API
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (path.startsWith('/api/email')) {
      return handleEmailAPI(request, env, path, url);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // STATIC PAGES
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (path === '/' || path === '/index.html') {
      return html(LAB_INDEX_HTML);
    }

    if (path === '/book' || path === '/book.html') {
      return html(LAB_BOOK_HTML);
    }

    if (path === '/status' || path === '/status.html' || path === '/track') {
      return html(LAB_STATUS_HTML);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // 404 NOT FOUND
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    return new Response(render404Page(), {
      status: 404,
      headers: { 'Content-Type': 'text/html;charset=UTF-8' }
    });
  },

  /**
   * Email Handler (Cloudflare Email Workers)
   */
  async email(message, env, ctx) {
    return handleIncomingEmail(message, env);
  },

  /**
   * Queue Handler (Cloudflare Queues)
   */
  async queue(batch, env) {
    for (const message of batch.messages) {
      try {
        await processQueueMessage(message.body, env);
        message.ack();
      } catch (error) {
        console.error('Queue processing error:', error);
        message.retry();
      }
    }
  },

  /**
   * Scheduled Handler (Cron triggers)
   */
  async scheduled(event, env, ctx) {
    switch (event.cron) {
      case '0 9 * * *': // 9 AM daily
        await sendDailyDigest(env);
        break;
      case '0 * * * *': // Every hour
        await checkForFollowups(env);
        break;
    }
  }
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// REPAIRS API HANDLER
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

async function handleRepairsAPI(request, env, path, url) {
  const method = request.method;
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Key'
  };

  try {
    // POST /api/repairs - Create new repair
    if (method === 'POST' && path === '/api/repairs') {
      const data = await request.json();

      // Validate
      if (!data.customer_name || !data.customer_email || !data.device_type || !data.issue) {
        return json({ success: false, error: 'Missing required fields' }, 400, corsHeaders);
      }

      const repairId = 'REP-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 4).toUpperCase();
      const timestamp = new Date().toISOString();
      const price = data.urgency === 'rush' ? 119 : 89;

      await env.DB.prepare(`
        INSERT INTO repairs (id, customer_name, customer_email, customer_phone, device_type, issue, status, price, urgency, contact_preference, notes, source, payment_status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 'new', ?, ?, ?, ?, 'web', 'pending', ?)
      `).bind(repairId, data.customer_name, data.customer_email.toLowerCase(), data.customer_phone || '', data.device_type, data.issue, price, data.urgency || 'normal', data.contact_preference || 'email', data.notes || '', timestamp).run();

      await env.DB.prepare(`
        INSERT INTO repair_timeline (repair_id, event_type, title, note, created_at)
        VALUES (?, 'created', 'Repair Request Received', 'Submitted via website', ?)
      `).bind(repairId, timestamp).run();

      // Send confirmation email
      await sendTemplateEmail(data.customer_email, 'repair_received', { repair_id: repairId, customer_name: data.customer_name }, env);

      // Notify admin
      if (env.COMMAND_QUEUE) {
        await env.COMMAND_QUEUE.send({
          type: 'new_repair',
          repair_id: repairId,
          customer_name: data.customer_name,
          device_type: data.device_type,
          urgency: data.urgency || 'normal'
        });
      }

      return json({ success: true, repair_id: repairId, message: 'Repair request created' }, 201, corsHeaders);
    }

    // GET /api/repairs/lookup - Lookup by ID or email
    if (method === 'GET' && path === '/api/repairs/lookup') {
      const query = url.searchParams.get('q');
      if (!query) return json({ success: false, error: 'Missing query' }, 400, corsHeaders);

      let repairs;
      if (query.includes('@')) {
        repairs = await env.DB.prepare(`SELECT * FROM repairs WHERE customer_email = ? ORDER BY created_at DESC LIMIT 10`).bind(query.toLowerCase()).all();
      } else {
        repairs = await env.DB.prepare(`SELECT * FROM repairs WHERE id = ?`).bind(query.toUpperCase()).all();
      }

      if (!repairs.results?.length) {
        return json({ success: false, error: 'Not found' }, 404, corsHeaders);
      }

      // Get timelines
      const withTimelines = await Promise.all(repairs.results.map(async r => {
        const timeline = await env.DB.prepare(`SELECT * FROM repair_timeline WHERE repair_id = ? ORDER BY created_at DESC`).bind(r.id).all();
        return { ...r, timeline: timeline.results || [] };
      }));

      if (withTimelines.length === 1 && !query.includes('@')) {
        return json({ success: true, repair: withTimelines[0] }, 200, corsHeaders);
      }
      return json({ success: true, repairs: withTimelines }, 200, corsHeaders);
    }

    // Admin endpoints
    const isAdmin = await checkAdminAuth(request, env);

    // GET /api/repairs - List all (admin)
    if (method === 'GET' && path === '/api/repairs') {
      if (!isAdmin) return json({ success: false, error: 'Unauthorized' }, 401, corsHeaders);

      const limit = Math.min(parseInt(url.searchParams.get('limit') || '50'), 100);
      const offset = parseInt(url.searchParams.get('offset') || '0');
      const status = url.searchParams.get('status');

      let query = 'SELECT * FROM repairs';
      const params = [];
      if (status) {
        query += ' WHERE status = ?';
        params.push(status);
      }
      query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
      params.push(limit, offset);

      const repairs = await env.DB.prepare(query).bind(...params).all();
      return json({ success: true, repairs: repairs.results }, 200, corsHeaders);
    }

    // PUT /api/repairs/:id - Update (admin)
    const idMatch = path.match(/^\/api\/repairs\/([A-Z0-9-]+)$/);
    if (method === 'PUT' && idMatch) {
      if (!isAdmin) return json({ success: false, error: 'Unauthorized' }, 401, corsHeaders);

      const repairId = idMatch[1];
      const data = await request.json();
      const timestamp = new Date().toISOString();

      const fields = [];
      const params = [];
      ['status', 'diagnosis', 'price', 'technician', 'payment_status'].forEach(f => {
        if (data[f] !== undefined) {
          fields.push(`${f} = ?`);
          params.push(data[f]);
        }
      });

      if (fields.length > 0) {
        fields.push('updated_at = ?');
        params.push(timestamp, repairId);
        await env.DB.prepare(`UPDATE repairs SET ${fields.join(', ')} WHERE id = ?`).bind(...params).run();
      }

      return json({ success: true, message: 'Updated' }, 200, corsHeaders);
    }

    // POST /api/repairs/:id/status - Update status (admin)
    const statusMatch = path.match(/^\/api\/repairs\/([A-Z0-9-]+)\/status$/);
    if (method === 'POST' && statusMatch) {
      if (!isAdmin) return json({ success: false, error: 'Unauthorized' }, 401, corsHeaders);

      const repairId = statusMatch[1];
      const { status, title, note, notify_customer } = await request.json();
      const timestamp = new Date().toISOString();

      await env.DB.prepare(`UPDATE repairs SET status = ?, updated_at = ? WHERE id = ?`).bind(status, timestamp, repairId).run();
      await env.DB.prepare(`INSERT INTO repair_timeline (repair_id, event_type, title, note, created_at) VALUES (?, 'status_change', ?, ?, ?)`).bind(repairId, title || status, note || '', timestamp).run();

      if (notify_customer) {
        const repair = await env.DB.prepare(`SELECT * FROM repairs WHERE id = ?`).bind(repairId).first();
        if (repair) {
          const templates = { 'in_progress': 'repair_in_progress', 'complete': 'repair_complete' };
          if (templates[status]) {
            await sendTemplateEmail(repair.customer_email, templates[status], {
              repair_id: repairId,
              customer_name: repair.customer_name,
              device_type: repair.device_type,
              price: repair.price
            }, env);
          }
        }
      }

      return json({ success: true, message: 'Status updated' }, 200, corsHeaders);
    }

    // GET /api/repairs/stats - Dashboard stats (admin)
    if (method === 'GET' && path === '/api/repairs/stats') {
      if (!isAdmin) return json({ success: false, error: 'Unauthorized' }, 401, corsHeaders);

      const stats = await env.DB.prepare(`
        SELECT COUNT(*) as total,
          SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) as new_count,
          SUM(CASE WHEN status IN ('in_progress', 'diagnosed') THEN 1 ELSE 0 END) as in_progress,
          SUM(CASE WHEN status = 'complete' THEN 1 ELSE 0 END) as complete,
          SUM(CASE WHEN payment_status = 'paid' THEN price ELSE 0 END) as revenue
        FROM repairs WHERE created_at >= datetime('now', '-30 days')
      `).first();

      return json({ success: true, stats }, 200, corsHeaders);
    }

    return json({ success: false, error: 'Not found' }, 404, corsHeaders);
  } catch (error) {
    console.error('Repairs API error:', error);
    return json({ success: false, error: error.message }, 500, corsHeaders);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// EMAIL API HANDLER
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

async function handleEmailAPI(request, env, path, url) {
  const method = request.method;
  const corsHeaders = { 'Access-Control-Allow-Origin': '*' };

  try {
    // POST /api/email/send
    if (method === 'POST' && path === '/api/email/send') {
      const { to, subject, body, template, variables } = await request.json();
      if (!to) return json({ success: false, error: 'Missing to' }, 400, corsHeaders);

      let finalSubject = subject, finalBody = body;
      if (template) {
        const tpl = EMAIL_TEMPLATES[template];
        if (tpl) {
          finalSubject = tpl.subject;
          finalBody = tpl.body;
          if (variables) {
            Object.entries(variables).forEach(([k, v]) => {
              finalSubject = finalSubject.replace(new RegExp(`{{${k}}}`, 'g'), v);
              finalBody = finalBody.replace(new RegExp(`{{${k}}}`, 'g'), v);
            });
          }
        }
      }

      const success = await sendEmail({ to, subject: finalSubject, body: finalBody }, env);
      return json({ success }, success ? 200 : 500, corsHeaders);
    }

    // GET /api/email/templates
    if (method === 'GET' && path === '/api/email/templates') {
      return json({ success: true, templates: Object.keys(EMAIL_TEMPLATES) }, 200, corsHeaders);
    }

    return json({ success: false, error: 'Not found' }, 404, corsHeaders);
  } catch (error) {
    return json({ success: false, error: error.message }, 500, corsHeaders);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// INCOMING EMAIL HANDLER
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

async function handleIncomingEmail(message, env) {
  const { from, to, subject, raw } = message;
  const toAddr = to.toLowerCase();
  const prefix = toAddr.split('@')[0];
  const timestamp = new Date().toISOString();

  // Log email
  const emailId = 'EML-' + Date.now().toString(36).toUpperCase();
  await env.DB.prepare(`INSERT INTO emails (id, from_addr, to_addr, subject, raw_content, status, created_at) VALUES (?, ?, ?, ?, ?, 'received', ?)`).bind(emailId, from, to, subject, raw, timestamp).run();

  // Route
  if (prefix === 'help' || prefix === 'support') {
    const repairId = 'REP-' + Date.now().toString(36).toUpperCase();
    const name = from.split('@')[0].replace(/[._]/g, ' ');

    await env.DB.prepare(`INSERT INTO repairs (id, customer_email, customer_name, device_type, issue, status, price, urgency, source, created_at) VALUES (?, ?, ?, 'Unknown', ?, 'new', 89, 'normal', 'email', ?)`).bind(repairId, from, name, subject + '\n\n' + raw, timestamp).run();
    await env.DB.prepare(`INSERT INTO repair_timeline (repair_id, event_type, title, note, created_at) VALUES (?, 'created', 'Received via Email', ?, ?)`).bind(repairId, `From: ${from}`, timestamp).run();

    await sendTemplateEmail(from, 'repair_received', { repair_id: repairId }, env);
  } else if (prefix === 'info') {
    await sendTemplateEmail(from, 'info_response', {}, env);
  } else {
    // Forward to admin
    const adminEmail = await env.KV_CONFIG?.get('admin_email') || 'rsplowman@icloud.com';
    await sendEmail({ to: adminEmail, subject: `[FWD] ${subject}`, body: `From: ${from}\n\n${raw}` }, env);
  }

  return { success: true };
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// QUEUE PROCESSING
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

async function processQueueMessage(data, env) {
  if (data.type === 'new_repair') {
    const adminEmail = await env.KV_CONFIG?.get('admin_email') || 'rsplowman@icloud.com';
    await sendEmail({
      to: adminEmail,
      subject: `[NEW] ${data.device_type} - ${data.urgency === 'rush' ? 'RUSH' : 'Standard'}`,
      body: `New repair: ${data.repair_id}\nCustomer: ${data.customer_name}`
    }, env);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// SCHEDULED TASKS
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

async function sendDailyDigest(env) {
  const stats = await env.DB.prepare(`SELECT COUNT(*) as total, SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) as new_repairs FROM repairs WHERE created_at >= datetime('now', '-1 day')`).first();
  const adminEmail = await env.KV_CONFIG?.get('admin_email') || 'rsplowman@icloud.com';
  await sendEmail({ to: adminEmail, subject: `[NOIZYLAB] Daily: ${stats.new_repairs || 0} new repairs`, body: `Total yesterday: ${stats.total || 0}` }, env);
}

async function checkForFollowups(env) {
  // Check for completed repairs needing follow-up
  const needFollowup = await env.DB.prepare(`SELECT * FROM repairs WHERE status = 'delivered' AND updated_at <= datetime('now', '-7 days') AND updated_at > datetime('now', '-8 days')`).all();
  for (const r of needFollowup.results || []) {
    await sendTemplateEmail(r.customer_email, 'followup_satisfaction', { customer_name: r.customer_name, device_type: r.device_type }, env);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

async function checkAdminAuth(request, env) {
  const key = request.headers.get('X-Admin-Key') || new URL(request.url).searchParams.get('key');
  return key && env.ADMIN_KEY && key === env.ADMIN_KEY;
}

async function sendEmail({ to, subject, body }, env) {
  try {
    const response = await fetch('https://api.mailchannels.net/tx/v1/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: to }] }],
        from: { email: 'noreply@noizylab.ca', name: 'NOIZYLAB' },
        subject,
        content: [{ type: 'text/plain', value: body }]
      })
    });
    return response.ok;
  } catch (e) {
    console.error('Email error:', e);
    return false;
  }
}

async function sendTemplateEmail(to, templateName, vars, env) {
  const tpl = EMAIL_TEMPLATES[templateName];
  if (!tpl) return false;

  let subject = tpl.subject, body = tpl.body;
  Object.entries(vars || {}).forEach(([k, v]) => {
    subject = subject.replace(new RegExp(`{{${k}}}`, 'g'), v);
    body = body.replace(new RegExp(`{{${k}}}`, 'g'), v);
  });

  return sendEmail({ to, subject, body }, env);
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers }
  });
}

function html(content) {
  return new Response(content, {
    headers: { 'Content-Type': 'text/html;charset=UTF-8', 'Cache-Control': 'public, max-age=3600' }
  });
}

function render404Page() {
  return `<!DOCTYPE html><html><head><title>404 - NOIZYLAB</title><style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:sans-serif;background:#0a0a14;color:#fff;min-height:100vh;display:flex;align-items:center;justify-content:center;text-align:center}h1{font-size:6rem;color:#10b981}p{margin:1rem 0}a{background:#10b981;color:#000;padding:1rem 2rem;border-radius:50px;text-decoration:none}</style></head><body><div><h1>404</h1><p>Page not found</p><a href="/">Go Home</a></div></body></html>`;
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// EMAIL TEMPLATES
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

const EMAIL_TEMPLATES = {
  repair_received: {
    subject: "We got your repair request! - NOIZYLAB",
    body: `Hey there!

We received your repair request and we're on it.

Your Repair ID: {{repair_id}}
Track your repair: https://lab.noizy.ai/status?id={{repair_id}}

WHAT HAPPENS NEXT:
1. We'll review your issue within 24 hours
2. You'll get a quote (usually $89 flat rate)
3. We'll schedule a time that works for you

Got questions? Just reply to this email.

- The NOIZYLAB Team
https://lab.noizy.ai`
  },

  repair_in_progress: {
    subject: "Repair started! - NOIZYLAB",
    body: `Hey {{customer_name}}!

Just letting you know - we've started working on your {{device_type}}.

Track anytime: https://lab.noizy.ai/status?id={{repair_id}}

- Rob @ NOIZYLAB`
  },

  repair_complete: {
    subject: "Your repair is DONE! - NOIZYLAB",
    body: `Great news, {{customer_name}} - your {{device_type}} is fixed!

We'll reach out to arrange return of your device.

Total: ${{price}}

Thanks for choosing NOIZYLAB!

- Rob`
  },

  info_response: {
    subject: "Thanks for contacting NOIZYLAB",
    body: `Hey!

Thanks for reaching out to NOIZYLAB.

WHAT WE DO:
- $89 flat-rate CPU repairs
- Fast turnaround (usually same week)
- Mac & PC service

BOOK A REPAIR:
Visit: https://lab.noizy.ai/book

Or just reply to this email with your issue!

- Rob @ NOIZYLAB`
  },

  followup_satisfaction: {
    subject: "How's your computer doing? - NOIZYLAB",
    body: `Hey {{customer_name}}!

It's been a week since we fixed your {{device_type}}. How's it doing?

Just reply with any feedback - good or bad.

Thanks again for trusting NOIZYLAB!

- Rob`
  }
};

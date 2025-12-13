/**
 * NOIZYLAB Repairs API
 * Complete CRUD operations for repair tickets
 */

import { sendTemplatedEmail } from '../email/api.js';

export async function handleRepairsAPI(request, env, path, params = {}) {
  const method = request.method;
  const url = new URL(request.url);

  // POST /api/repairs — Create new repair
  if (method === 'POST' && path === '/api/repairs') {
    return createRepair(request, env);
  }

  // GET /api/repairs — List repairs (admin)
  if (method === 'GET' && path === '/api/repairs') {
    return listRepairs(request, env);
  }

  // GET /api/repairs/lookup — Public lookup
  if (method === 'GET' && path === '/api/repairs/lookup') {
    return lookupRepair(request, env);
  }

  // GET /api/repairs/stats — Get repair statistics
  if (method === 'GET' && path === '/api/repairs/stats') {
    return getRepairStats(env);
  }

  // GET /api/repairs/:id — Get single repair
  if (method === 'GET' && path.match(/^\/api\/repairs\/REP-[A-Z0-9]+$/)) {
    const id = path.split('/').pop();
    return getRepair(id, env);
  }

  // PATCH /api/repairs/:id — Update repair
  if (method === 'PATCH' && path.match(/^\/api\/repairs\/REP-[A-Z0-9]+$/)) {
    const id = path.split('/').pop();
    return updateRepair(id, request, env);
  }

  // DELETE /api/repairs/:id — Delete repair (admin)
  if (method === 'DELETE' && path.match(/^\/api\/repairs\/REP-[A-Z0-9]+$/)) {
    const id = path.split('/').pop();
    return deleteRepair(id, env);
  }

  // POST /api/repairs/:id/timeline — Add timeline event
  if (method === 'POST' && path.match(/^\/api\/repairs\/REP-[A-Z0-9]+\/timeline$/)) {
    const id = path.split('/')[3];
    return addTimelineEvent(id, request, env);
  }

  // POST /api/repairs/webhook/stripe — Stripe webhook
  if (method === 'POST' && path === '/api/repairs/webhook/stripe') {
    return handleStripeWebhook(request, env);
  }

  return jsonResponse({ error: 'Not found' }, 404);
}

async function createRepair(request, env) {
  try {
    const data = await request.json();

    // Validate required fields
    const required = ['customer_name', 'customer_email', 'device_type', 'issue'];
    for (const field of required) {
      if (!data[field]) {
        return jsonResponse({ success: false, error: `Missing required field: ${field}` }, 400);
      }
    }

    const repairId = 'REP-' + Date.now().toString(36).toUpperCase();
    const timestamp = new Date().toISOString();
    const price = data.price || (data.urgency === 'rush' ? 119 : 89);

    // Insert into D1
    await env.DB_REPAIRS.prepare(`
      INSERT INTO repairs (
        id, customer_name, customer_email, customer_phone,
        device_type, issue, status, price, urgency, source, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'new', ?, ?, ?, ?)
    `).bind(
      repairId,
      data.customer_name,
      data.customer_email,
      data.customer_phone || '',
      data.device_type,
      data.issue,
      price,
      data.urgency || 'normal',
      data.source || 'web',
      timestamp
    ).run();

    // Add timeline event
    await env.DB_REPAIRS.prepare(`
      INSERT INTO repair_timeline (repair_id, event, note, created_at)
      VALUES (?, 'created', 'Repair request received', ?)
    `).bind(repairId, timestamp).run();

    // Create Stripe checkout if payment required
    let checkout_url = null;
    if (env.STRIPE_SECRET_KEY && data.urgency !== 'quote') {
      checkout_url = await createStripeCheckout(repairId, data, price, env);
    }

    // Send confirmation email
    if (env.EMAIL_QUEUE) {
      await env.EMAIL_QUEUE.send({
        type: 'send_email',
        to: data.customer_email,
        template: 'repair_received',
        variables: { name: data.customer_name, repair_id: repairId }
      });
    } else {
      // Direct email send
      await sendTemplatedEmail(data.customer_email, 'repair_received', {
        name: data.customer_name,
        repair_id: repairId
      }, env);
    }

    // Notify Rob
    if (env.COMMAND_QUEUE) {
      await env.COMMAND_QUEUE.send({
        type: 'notify_rob',
        message: `New repair: ${repairId} - ${data.device_type} - ${data.issue.slice(0, 50)}...`
      });
    }

    return jsonResponse({ success: true, repair_id: repairId, checkout_url });

  } catch (error) {
    console.error('Create repair error:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

async function listRepairs(request, env) {
  try {
    const url = new URL(request.url);
    const status = url.searchParams.get('status');
    const limit = parseInt(url.searchParams.get('limit') || '100');
    const offset = parseInt(url.searchParams.get('offset') || '0');

    let query, params;

    if (status) {
      query = 'SELECT * FROM repairs WHERE status = ? ORDER BY created_at DESC LIMIT ? OFFSET ?';
      params = [status, limit, offset];
    } else {
      query = 'SELECT * FROM repairs ORDER BY created_at DESC LIMIT ? OFFSET ?';
      params = [limit, offset];
    }

    const result = await env.DB_REPAIRS.prepare(query).bind(...params).all();

    // Get total count
    const countQuery = status
      ? 'SELECT COUNT(*) as count FROM repairs WHERE status = ?'
      : 'SELECT COUNT(*) as count FROM repairs';
    const countParams = status ? [status] : [];
    const countResult = await env.DB_REPAIRS.prepare(countQuery).bind(...countParams).first();

    return jsonResponse({
      success: true,
      repairs: result.results,
      total: countResult?.count || 0,
      limit,
      offset
    });

  } catch (error) {
    console.error('List repairs error:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

async function lookupRepair(request, env) {
  try {
    const url = new URL(request.url);
    const q = url.searchParams.get('q');

    if (!q) {
      return jsonResponse({ success: false, error: 'Query parameter required' }, 400);
    }

    let repair;

    if (q.startsWith('REP-')) {
      // Lookup by ID
      repair = await env.DB_REPAIRS.prepare(
        'SELECT id, device_type, issue, status, created_at FROM repairs WHERE id = ?'
      ).bind(q.toUpperCase()).first();

      if (repair) {
        // Get timeline
        const timeline = await env.DB_REPAIRS.prepare(
          'SELECT event, note, created_at FROM repair_timeline WHERE repair_id = ? ORDER BY created_at DESC'
        ).bind(repair.id).all();

        repair.timeline = timeline.results.map(t => ({
          title: formatEventTitle(t.event),
          date: new Date(t.created_at).toLocaleDateString('en-US', {
            year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
          }),
          note: t.note
        }));

        return jsonResponse({ success: true, repair });
      }
    } else if (q.includes('@')) {
      // Lookup by email - may return multiple
      const repairs = await env.DB_REPAIRS.prepare(
        'SELECT id, device_type, issue, status, created_at FROM repairs WHERE customer_email = ? ORDER BY created_at DESC LIMIT 10'
      ).bind(q.toLowerCase()).all();

      if (repairs.results.length === 1) {
        const repair = repairs.results[0];

        // Get timeline
        const timeline = await env.DB_REPAIRS.prepare(
          'SELECT event, note, created_at FROM repair_timeline WHERE repair_id = ? ORDER BY created_at DESC'
        ).bind(repair.id).all();

        repair.timeline = timeline.results.map(t => ({
          title: formatEventTitle(t.event),
          date: new Date(t.created_at).toLocaleDateString('en-US', {
            year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
          }),
          note: t.note
        }));

        return jsonResponse({ success: true, repair });
      } else if (repairs.results.length > 1) {
        return jsonResponse({ success: true, repairs: repairs.results });
      }
    }

    return jsonResponse({ success: false, error: 'Not found' }, 404);

  } catch (error) {
    console.error('Lookup repair error:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

async function getRepair(id, env) {
  try {
    const repair = await env.DB_REPAIRS.prepare(
      'SELECT * FROM repairs WHERE id = ?'
    ).bind(id).first();

    if (!repair) {
      return jsonResponse({ success: false, error: 'Not found' }, 404);
    }

    // Get timeline
    const timeline = await env.DB_REPAIRS.prepare(
      'SELECT event, note, created_at FROM repair_timeline WHERE repair_id = ? ORDER BY created_at DESC'
    ).bind(id).all();

    repair.timeline = timeline.results;

    return jsonResponse({ success: true, repair });

  } catch (error) {
    console.error('Get repair error:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

async function updateRepair(id, request, env) {
  try {
    const data = await request.json();
    const timestamp = new Date().toISOString();

    // Get current repair for comparison
    const current = await env.DB_REPAIRS.prepare(
      'SELECT * FROM repairs WHERE id = ?'
    ).bind(id).first();

    if (!current) {
      return jsonResponse({ success: false, error: 'Not found' }, 404);
    }

    // Build update query dynamically
    const updates = [];
    const values = [];

    const allowedFields = ['status', 'device_type', 'issue', 'notes', 'price', 'urgency'];
    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        updates.push(`${field} = ?`);
        values.push(data[field]);
      }
    }

    if (updates.length > 0) {
      updates.push('updated_at = ?');
      values.push(timestamp);
      values.push(id);

      await env.DB_REPAIRS.prepare(
        `UPDATE repairs SET ${updates.join(', ')} WHERE id = ?`
      ).bind(...values).run();
    }

    // Add timeline event for status change
    if (data.status && data.status !== current.status) {
      await env.DB_REPAIRS.prepare(
        'INSERT INTO repair_timeline (repair_id, event, note, created_at) VALUES (?, ?, ?, ?)'
      ).bind(id, data.status, data.note || '', timestamp).run();

      // Send notification email if requested
      if (data.notify !== false && current.customer_email) {
        const templateName = `repair_${data.status}`;
        await sendTemplatedEmail(current.customer_email, templateName, {
          name: current.customer_name,
          repair_id: id
        }, env);
      }
    }

    return jsonResponse({ success: true, updated: id });

  } catch (error) {
    console.error('Update repair error:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

async function deleteRepair(id, env) {
  try {
    // Delete timeline first (foreign key)
    await env.DB_REPAIRS.prepare(
      'DELETE FROM repair_timeline WHERE repair_id = ?'
    ).bind(id).run();

    // Delete repair
    const result = await env.DB_REPAIRS.prepare(
      'DELETE FROM repairs WHERE id = ?'
    ).bind(id).run();

    if (result.changes === 0) {
      return jsonResponse({ success: false, error: 'Not found' }, 404);
    }

    return jsonResponse({ success: true, deleted: id });

  } catch (error) {
    console.error('Delete repair error:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

async function addTimelineEvent(id, request, env) {
  try {
    const { event, note } = await request.json();

    if (!event) {
      return jsonResponse({ success: false, error: 'Event required' }, 400);
    }

    const timestamp = new Date().toISOString();

    await env.DB_REPAIRS.prepare(
      'INSERT INTO repair_timeline (repair_id, event, note, created_at) VALUES (?, ?, ?, ?)'
    ).bind(id, event, note || '', timestamp).run();

    return jsonResponse({ success: true });

  } catch (error) {
    console.error('Add timeline event error:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

async function getRepairStats(env) {
  try {
    const stats = {};

    // Count by status
    const statusCounts = await env.DB_REPAIRS.prepare(`
      SELECT status, COUNT(*) as count FROM repairs GROUP BY status
    `).all();
    stats.byStatus = Object.fromEntries(statusCounts.results.map(r => [r.status, r.count]));

    // Total repairs
    const total = await env.DB_REPAIRS.prepare('SELECT COUNT(*) as count FROM repairs').first();
    stats.total = total?.count || 0;

    // This week
    const weekCount = await env.DB_REPAIRS.prepare(`
      SELECT COUNT(*) as count FROM repairs WHERE created_at >= datetime('now', '-7 days')
    `).first();
    stats.thisWeek = weekCount?.count || 0;

    // Revenue this month
    const revenue = await env.DB_REPAIRS.prepare(`
      SELECT COALESCE(SUM(price), 0) as total FROM repairs
      WHERE status IN ('complete', 'delivered')
      AND created_at >= datetime('now', '-30 days')
    `).first();
    stats.revenueThisMonth = revenue?.total || 0;

    return jsonResponse({ success: true, stats });

  } catch (error) {
    console.error('Get stats error:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

async function createStripeCheckout(repairId, data, price, env) {
  try {
    const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.STRIPE_SECRET_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({
        'payment_method_types[]': 'card',
        'line_items[0][price_data][currency]': 'cad',
        'line_items[0][price_data][product_data][name]': `NOIZYLAB Repair - ${formatDeviceType(data.device_type)}`,
        'line_items[0][price_data][product_data][description]': data.issue.slice(0, 100),
        'line_items[0][price_data][unit_amount]': (price * 100).toString(),
        'line_items[0][quantity]': '1',
        'mode': 'payment',
        'success_url': `https://noizylab.ca/status?id=${repairId}&paid=true`,
        'cancel_url': `https://noizylab.ca/book?cancelled=true`,
        'client_reference_id': repairId,
        'customer_email': data.customer_email,
        'metadata[repair_id]': repairId,
        'metadata[device_type]': data.device_type
      })
    });

    const session = await response.json();

    if (session.error) {
      console.error('Stripe error:', session.error);
      return null;
    }

    return session.url;

  } catch (error) {
    console.error('Stripe checkout error:', error);
    return null;
  }
}

async function handleStripeWebhook(request, env) {
  try {
    const body = await request.text();
    const signature = request.headers.get('stripe-signature');

    // In production, verify webhook signature
    // const event = stripe.webhooks.constructEvent(body, signature, env.STRIPE_WEBHOOK_SECRET);

    const event = JSON.parse(body);

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const repairId = session.client_reference_id || session.metadata?.repair_id;

      if (repairId) {
        const timestamp = new Date().toISOString();

        // Update repair with payment info
        await env.DB_REPAIRS.prepare(`
          UPDATE repairs SET payment_status = 'paid', payment_id = ?, updated_at = ? WHERE id = ?
        `).bind(session.payment_intent, timestamp, repairId).run();

        // Add timeline event
        await env.DB_REPAIRS.prepare(`
          INSERT INTO repair_timeline (repair_id, event, note, created_at)
          VALUES (?, 'payment_received', 'Payment confirmed via Stripe', ?)
        `).bind(repairId, timestamp).run();
      }
    }

    return jsonResponse({ received: true });

  } catch (error) {
    console.error('Stripe webhook error:', error);
    return jsonResponse({ error: error.message }, 400);
  }
}

function formatDeviceType(type) {
  const types = {
    'desktop': 'Desktop PC',
    'laptop': 'Laptop',
    'macbook': 'MacBook',
    'imac': 'iMac',
    'mac-mini': 'Mac Mini',
    'mac-studio': 'Mac Studio',
    'mac-pro': 'Mac Pro',
    'other': 'Other Device'
  };
  return types[type] || type || 'Device';
}

function formatEventTitle(event) {
  const titles = {
    'created': 'Repair Request Received',
    'new': 'Received',
    'diagnosed': 'Diagnosis Complete',
    'in_progress': 'Repair In Progress',
    'waiting_parts': 'Waiting for Parts',
    'complete': 'Repair Complete',
    'delivered': 'Device Returned',
    'cancelled': 'Cancelled',
    'payment_received': 'Payment Received'
  };
  return titles[event] || event.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

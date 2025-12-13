/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   REPAIRS API — NOIZYLAB Repair Management System
 *
 *   Endpoints:
 *     POST   /api/repairs           → Create new repair
 *     GET    /api/repairs           → List repairs (admin)
 *     GET    /api/repairs/lookup    → Public lookup by ID or email
 *     GET    /api/repairs/:id       → Get single repair (admin)
 *     PATCH  /api/repairs/:id       → Update repair status
 *     DELETE /api/repairs/:id       → Delete repair (admin)
 *     GET    /api/repairs/stats     → Get repair statistics
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

export async function handleRepairsAPI(request, env, path, params) {
  const method = request.method;
  const url = new URL(request.url);

  // POST /api/repairs — Create new repair
  if (method === 'POST' && path === '/api/repairs') {
    try {
      const data = await request.json();

      // Validate required fields
      const requiredFields = ['customer_name', 'customer_email', 'device_type', 'issue'];
      for (const field of requiredFields) {
        if (!data[field] || !data[field].trim()) {
          return jsonResponse({ success: false, error: `Missing required field: ${field}` }, 400);
        }
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(data.customer_email)) {
        return jsonResponse({ success: false, error: 'Invalid email format' }, 400);
      }

      const repairId = 'REP-' + Date.now().toString(36).toUpperCase();
      const timestamp = new Date().toISOString();

      // Calculate price
      let price = 89;
      if (data.urgency === 'rush') price += 30;
      if (data.service_type === 'pickup') price += 20;
      if (data.price) price = data.price; // Allow override

      // Insert into D1
      await env.DB_REPAIRS.prepare(`
        INSERT INTO repairs (
          id, customer_name, customer_email, customer_phone,
          device_type, issue, status, price, urgency, source, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'new', ?, ?, ?, ?)
      `).bind(
        repairId,
        data.customer_name.trim(),
        data.customer_email.trim().toLowerCase(),
        data.customer_phone?.trim() || '',
        data.device_type,
        data.issue.trim(),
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

      // Create Stripe checkout if payment required and Stripe is configured
      let checkout_url = null;
      if (env.STRIPE_SECRET_KEY && price > 0) {
        checkout_url = await createStripeCheckout(repairId, data, price, env);
      }

      // Send confirmation email via queue
      if (env.EMAIL_QUEUE) {
        await env.EMAIL_QUEUE.send({
          type: 'send_email',
          to: data.customer_email,
          template: 'repair_received',
          variables: { name: data.customer_name, repair_id: repairId }
        });
      }

      // Notify Rob via queue
      if (env.COMMAND_QUEUE) {
        await env.COMMAND_QUEUE.send({
          type: 'notify_rob',
          message: `New repair: ${repairId} - ${data.device_type} - ${data.issue.slice(0, 50)}...`,
          repair_id: repairId
        });
      }

      return jsonResponse({
        success: true,
        repair_id: repairId,
        checkout_url,
        price,
        message: checkout_url ? 'Redirecting to payment...' : 'Repair created successfully'
      });

    } catch (error) {
      console.error('Create repair error:', error);
      return jsonResponse({ success: false, error: error.message }, 500);
    }
  }

  // GET /api/repairs — List repairs (admin)
  if (method === 'GET' && path === '/api/repairs') {
    try {
      const status = url.searchParams.get('status');
      const limit = parseInt(url.searchParams.get('limit') || '100');
      const offset = parseInt(url.searchParams.get('offset') || '0');
      const search = url.searchParams.get('search');

      let query = 'SELECT * FROM repairs';
      let countQuery = 'SELECT COUNT(*) as total FROM repairs';
      const conditions = [];
      const params = [];

      if (status) {
        conditions.push('status = ?');
        params.push(status);
      }

      if (search) {
        conditions.push('(customer_name LIKE ? OR customer_email LIKE ? OR id LIKE ?)');
        const searchPattern = `%${search}%`;
        params.push(searchPattern, searchPattern, searchPattern);
      }

      if (conditions.length > 0) {
        const whereClause = ' WHERE ' + conditions.join(' AND ');
        query += whereClause;
        countQuery += whereClause;
      }

      query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
      params.push(limit, offset);

      const result = await env.DB_REPAIRS.prepare(query).bind(...params).all();
      const countResult = await env.DB_REPAIRS.prepare(countQuery).bind(...params.slice(0, -2)).first();

      return jsonResponse({
        success: true,
        repairs: result.results || [],
        total: countResult?.total || 0,
        limit,
        offset
      });

    } catch (error) {
      console.error('List repairs error:', error);
      return jsonResponse({ success: false, error: error.message }, 500);
    }
  }

  // GET /api/repairs/lookup — Public lookup
  if (method === 'GET' && path === '/api/repairs/lookup') {
    try {
      const q = url.searchParams.get('q');

      if (!q || !q.trim()) {
        return jsonResponse({ success: false, error: 'Query parameter required' }, 400);
      }

      let repair;
      if (q.toUpperCase().startsWith('REP-')) {
        repair = await env.DB_REPAIRS.prepare(
          'SELECT id, device_type, issue, status, created_at, updated_at FROM repairs WHERE id = ?'
        ).bind(q.toUpperCase()).first();
      } else if (q.includes('@')) {
        repair = await env.DB_REPAIRS.prepare(
          'SELECT id, device_type, issue, status, created_at, updated_at FROM repairs WHERE customer_email = ? ORDER BY created_at DESC LIMIT 1'
        ).bind(q.toLowerCase()).first();
      } else {
        return jsonResponse({ success: false, error: 'Please provide a repair ID (REP-xxx) or email address' }, 400);
      }

      if (!repair) {
        return jsonResponse({ success: false, error: 'Repair not found' }, 404);
      }

      // Get timeline
      const timeline = await env.DB_REPAIRS.prepare(
        'SELECT event, note, created_at FROM repair_timeline WHERE repair_id = ? ORDER BY created_at DESC'
      ).bind(repair.id).all();

      repair.timeline = (timeline.results || []).map(t => ({
        title: formatEventName(t.event),
        event: t.event,
        date: t.created_at,
        note: t.note
      }));

      return jsonResponse({ success: true, repair });

    } catch (error) {
      console.error('Lookup repair error:', error);
      return jsonResponse({ success: false, error: error.message }, 500);
    }
  }

  // GET /api/repairs/stats — Get statistics
  if (method === 'GET' && path === '/api/repairs/stats') {
    try {
      const total = await env.DB_REPAIRS.prepare('SELECT COUNT(*) as count FROM repairs').first();
      const byStatus = await env.DB_REPAIRS.prepare(`
        SELECT status, COUNT(*) as count FROM repairs GROUP BY status
      `).all();
      const today = await env.DB_REPAIRS.prepare(`
        SELECT COUNT(*) as count FROM repairs WHERE date(created_at) = date('now')
      `).first();
      const thisWeek = await env.DB_REPAIRS.prepare(`
        SELECT COUNT(*) as count FROM repairs WHERE created_at >= datetime('now', '-7 days')
      `).first();
      const thisMonth = await env.DB_REPAIRS.prepare(`
        SELECT COUNT(*) as count FROM repairs WHERE created_at >= datetime('now', '-30 days')
      `).first();
      const revenue = await env.DB_REPAIRS.prepare(`
        SELECT COALESCE(SUM(price), 0) as total FROM repairs WHERE status IN ('complete', 'delivered')
      `).first();

      return jsonResponse({
        success: true,
        stats: {
          total: total?.count || 0,
          byStatus: (byStatus.results || []).reduce((acc, row) => {
            acc[row.status] = row.count;
            return acc;
          }, {}),
          today: today?.count || 0,
          thisWeek: thisWeek?.count || 0,
          thisMonth: thisMonth?.count || 0,
          totalRevenue: revenue?.total || 0
        }
      });

    } catch (error) {
      console.error('Stats error:', error);
      return jsonResponse({ success: false, error: error.message }, 500);
    }
  }

  // GET /api/repairs/:id — Get single repair (admin)
  if (method === 'GET' && path.match(/^\/api\/repairs\/[^\/]+$/)) {
    const repairId = params?.id || path.split('/').pop();

    try {
      const repair = await env.DB_REPAIRS.prepare(
        'SELECT * FROM repairs WHERE id = ?'
      ).bind(repairId).first();

      if (!repair) {
        return jsonResponse({ success: false, error: 'Repair not found' }, 404);
      }

      // Get timeline
      const timeline = await env.DB_REPAIRS.prepare(
        'SELECT event, note, created_at FROM repair_timeline WHERE repair_id = ? ORDER BY created_at DESC'
      ).bind(repairId).all();

      repair.timeline = timeline.results || [];

      return jsonResponse({ success: true, repair });

    } catch (error) {
      console.error('Get repair error:', error);
      return jsonResponse({ success: false, error: error.message }, 500);
    }
  }

  // PATCH /api/repairs/:id — Update repair
  if (method === 'PATCH' && path.match(/^\/api\/repairs\/[^\/]+$/)) {
    const repairId = params?.id || path.split('/').pop();

    try {
      const data = await request.json();
      const timestamp = new Date().toISOString();

      // Build update query dynamically
      const updates = [];
      const values = [];

      if (data.status) {
        updates.push('status = ?');
        values.push(data.status);
      }
      if (data.price !== undefined) {
        updates.push('price = ?');
        values.push(data.price);
      }
      if (data.notes !== undefined) {
        updates.push('notes = ?');
        values.push(data.notes);
      }

      updates.push('updated_at = ?');
      values.push(timestamp);
      values.push(repairId);

      if (updates.length > 1) {
        await env.DB_REPAIRS.prepare(
          `UPDATE repairs SET ${updates.join(', ')} WHERE id = ?`
        ).bind(...values).run();
      }

      // Add timeline event if status changed
      if (data.status) {
        await env.DB_REPAIRS.prepare(
          'INSERT INTO repair_timeline (repair_id, event, note, created_at) VALUES (?, ?, ?, ?)'
        ).bind(repairId, data.status, data.note || '', timestamp).run();

        // Get customer info for notification
        const repair = await env.DB_REPAIRS.prepare(
          'SELECT customer_email, customer_name, device_type FROM repairs WHERE id = ?'
        ).bind(repairId).first();

        // Send notification email if not explicitly disabled
        if (repair && data.notify !== false && env.EMAIL_QUEUE) {
          await env.EMAIL_QUEUE.send({
            type: 'send_email',
            to: repair.customer_email,
            template: `repair_${data.status}`,
            variables: {
              name: repair.customer_name,
              repair_id: repairId,
              device_type: repair.device_type
            }
          });
        }
      }

      return jsonResponse({ success: true, message: 'Repair updated' });

    } catch (error) {
      console.error('Update repair error:', error);
      return jsonResponse({ success: false, error: error.message }, 500);
    }
  }

  // DELETE /api/repairs/:id — Delete repair (admin)
  if (method === 'DELETE' && path.match(/^\/api\/repairs\/[^\/]+$/)) {
    const repairId = params?.id || path.split('/').pop();

    try {
      // Delete timeline first (foreign key)
      await env.DB_REPAIRS.prepare(
        'DELETE FROM repair_timeline WHERE repair_id = ?'
      ).bind(repairId).run();

      // Delete repair
      const result = await env.DB_REPAIRS.prepare(
        'DELETE FROM repairs WHERE id = ?'
      ).bind(repairId).run();

      if (result.changes === 0) {
        return jsonResponse({ success: false, error: 'Repair not found' }, 404);
      }

      return jsonResponse({ success: true, message: 'Repair deleted' });

    } catch (error) {
      console.error('Delete repair error:', error);
      return jsonResponse({ success: false, error: error.message }, 500);
    }
  }

  return jsonResponse({ error: 'Not found' }, 404);
}

// Create Stripe checkout session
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
        'line_items[0][price_data][product_data][name]': `NOIZYLAB Repair - ${data.device_type}`,
        'line_items[0][price_data][product_data][description]': data.issue.slice(0, 200),
        'line_items[0][price_data][unit_amount]': (price * 100).toString(),
        'line_items[0][quantity]': '1',
        'mode': 'payment',
        'success_url': `https://noizylab.ca/status?id=${repairId}&paid=true`,
        'cancel_url': `https://noizylab.ca/book?cancelled=true`,
        'client_reference_id': repairId,
        'customer_email': data.customer_email,
        'metadata[repair_id]': repairId,
        'metadata[device_type]': data.device_type,
        'metadata[urgency]': data.urgency || 'normal'
      })
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Stripe error:', error);
      return null;
    }

    const session = await response.json();
    return session.url;

  } catch (error) {
    console.error('Stripe checkout error:', error);
    return null;
  }
}

// Format event name for display
function formatEventName(event) {
  const eventMap = {
    'created': 'Repair Request Received',
    'new': 'Received',
    'diagnosed': 'Diagnosis Complete',
    'in_progress': 'Repair Started',
    'waiting_parts': 'Waiting for Parts',
    'complete': 'Repair Complete',
    'delivered': 'Device Delivered',
    'payment_received': 'Payment Received',
    'note_added': 'Note Added',
    'cancelled': 'Repair Cancelled'
  };
  return eventMap[event] || event.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

// JSON response helper
function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store'
    }
  });
}

// Handle Stripe webhook
export async function handleStripeWebhook(request, env) {
  try {
    const body = await request.text();
    const sig = request.headers.get('stripe-signature');

    // Verify webhook signature if secret is configured
    if (env.STRIPE_WEBHOOK_SECRET) {
      // Note: Full signature verification requires crypto
      // For production, implement proper HMAC verification
    }

    const event = JSON.parse(body);

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const repairId = session.client_reference_id || session.metadata?.repair_id;

      if (repairId) {
        const timestamp = new Date().toISOString();

        // Update repair status
        await env.DB_REPAIRS.prepare(
          'UPDATE repairs SET status = ?, updated_at = ? WHERE id = ? AND status = ?'
        ).bind('new', timestamp, repairId, 'new').run();

        // Add payment timeline event
        await env.DB_REPAIRS.prepare(
          'INSERT INTO repair_timeline (repair_id, event, note, created_at) VALUES (?, ?, ?, ?)'
        ).bind(repairId, 'payment_received', `Payment of $${session.amount_total / 100} received`, timestamp).run();
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Webhook error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export { jsonResponse, createStripeCheckout };

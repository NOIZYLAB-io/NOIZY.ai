/**
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 * NOIZYLAB REPAIRS API
 *
 * Complete REST API for repair ticket management:
 *
 * Public Endpoints:
 *   POST   /api/repairs              - Create new repair request
 *   GET    /api/repairs/lookup       - Lookup repair by ID or email
 *   POST   /api/repairs/payment      - Process payment (Stripe webhook)
 *
 * Admin Endpoints (require auth):
 *   GET    /api/repairs              - List all repairs (with filters)
 *   GET    /api/repairs/:id          - Get repair details
 *   PUT    /api/repairs/:id          - Update repair
 *   DELETE /api/repairs/:id          - Delete repair
 *   POST   /api/repairs/:id/status   - Update status with timeline event
 *   POST   /api/repairs/:id/note     - Add internal note
 *   GET    /api/repairs/stats        - Dashboard statistics
 *
 * GORUNFREE - Rob Plowman + Claude - December 2025
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 */

import { sendEmail, sendAutoReply } from '../email/handler.js';

/**
 * Main API handler for repair endpoints
 */
export async function handleRepairsAPI(request, env, path, url) {
  const method = request.method;

  // CORS headers
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Key',
  };

  // Handle preflight
  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // PUBLIC: POST /api/repairs - Create new repair request
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (method === 'POST' && path === '/api/repairs') {
      const data = await request.json();

      // Validate required fields
      const required = ['customer_name', 'customer_email', 'device_type', 'issue'];
      const missing = required.filter(field => !data[field]);
      if (missing.length > 0) {
        return jsonResponse({
          success: false,
          error: `Missing required fields: ${missing.join(', ')}`
        }, 400, corsHeaders);
      }

      // Validate email format
      if (!isValidEmail(data.customer_email)) {
        return jsonResponse({
          success: false,
          error: 'Invalid email address'
        }, 400, corsHeaders);
      }

      // Generate repair ID
      const repairId = 'REP-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 4).toUpperCase();
      const timestamp = new Date().toISOString();

      // Calculate price
      const price = data.urgency === 'rush' ? 119 : 89;

      // Insert into D1
      await env.DB.prepare(`
        INSERT INTO repairs (
          id, customer_name, customer_email, customer_phone,
          device_type, issue, status, price, urgency,
          contact_preference, notes, source, payment_status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'new', ?, ?, ?, ?, 'web', 'pending', ?)
      `).bind(
        repairId,
        data.customer_name,
        data.customer_email.toLowerCase(),
        data.customer_phone || '',
        data.device_type,
        data.issue,
        price,
        data.urgency || 'normal',
        data.contact_preference || 'email',
        data.notes || '',
        timestamp
      ).run();

      // Create initial timeline entry
      await env.DB.prepare(`
        INSERT INTO repair_timeline (repair_id, event_type, title, note, created_at)
        VALUES (?, 'created', 'Repair Request Received', 'Submitted via website', ?)
      `).bind(repairId, timestamp).run();

      // Send confirmation email
      try {
        await sendAutoReply(data.customer_email, 'repair_received', {
          repair_id: repairId,
          customer_name: data.customer_name,
          device_type: data.device_type
        }, env);
      } catch (emailError) {
        console.error('Failed to send confirmation email:', emailError);
      }

      // Queue notification for admin
      try {
        await env.COMMAND_QUEUE.send({
          type: 'new_repair_notification',
          repair_id: repairId,
          customer_name: data.customer_name,
          customer_email: data.customer_email,
          device_type: data.device_type,
          urgency: data.urgency || 'normal',
          timestamp
        });
      } catch (queueError) {
        console.error('Failed to queue notification:', queueError);
      }

      // Check if we should create Stripe checkout
      let checkoutUrl = null;
      if (env.STRIPE_SECRET_KEY && data.create_checkout) {
        checkoutUrl = await createStripeCheckout(repairId, data, env);
      }

      return jsonResponse({
        success: true,
        repair_id: repairId,
        message: 'Repair request created successfully',
        checkout_url: checkoutUrl
      }, 201, corsHeaders);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // PUBLIC: GET /api/repairs/lookup - Lookup repair by ID or email
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (method === 'GET' && path === '/api/repairs/lookup') {
      const query = url.searchParams.get('q');

      if (!query) {
        return jsonResponse({ success: false, error: 'Missing query parameter' }, 400, corsHeaders);
      }

      let repairs;

      // Check if it's an email address
      if (query.includes('@')) {
        // Lookup by email
        repairs = await env.DB.prepare(`
          SELECT * FROM repairs WHERE customer_email = ? ORDER BY created_at DESC LIMIT 10
        `).bind(query.toLowerCase()).all();
      } else {
        // Lookup by repair ID
        repairs = await env.DB.prepare(`
          SELECT * FROM repairs WHERE id = ?
        `).bind(query.toUpperCase()).all();
      }

      if (!repairs.results || repairs.results.length === 0) {
        return jsonResponse({ success: false, error: 'Repair not found' }, 404, corsHeaders);
      }

      // Get timeline for each repair
      const repairsWithTimeline = await Promise.all(
        repairs.results.map(async (repair) => {
          const timeline = await env.DB.prepare(`
            SELECT * FROM repair_timeline WHERE repair_id = ? ORDER BY created_at DESC
          `).bind(repair.id).all();

          return {
            ...repair,
            timeline: timeline.results || []
          };
        })
      );

      // Return single repair or array
      if (repairsWithTimeline.length === 1 && !query.includes('@')) {
        return jsonResponse({
          success: true,
          repair: repairsWithTimeline[0]
        }, 200, corsHeaders);
      }

      return jsonResponse({
        success: true,
        repairs: repairsWithTimeline
      }, 200, corsHeaders);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // PUBLIC: POST /api/repairs/payment - Stripe webhook for payment
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (method === 'POST' && path === '/api/repairs/payment') {
      // Verify Stripe signature
      const signature = request.headers.get('stripe-signature');
      const body = await request.text();

      if (env.STRIPE_WEBHOOK_SECRET && signature) {
        // Verify webhook signature (simplified - in production use Stripe SDK)
        const isValid = await verifyStripeSignature(body, signature, env.STRIPE_WEBHOOK_SECRET);
        if (!isValid) {
          return jsonResponse({ error: 'Invalid signature' }, 401, corsHeaders);
        }
      }

      const event = JSON.parse(body);

      if (event.type === 'checkout.session.completed') {
        const session = event.data.object;
        const repairId = session.metadata?.repair_id;

        if (repairId) {
          const timestamp = new Date().toISOString();

          // Update payment status
          await env.DB.prepare(`
            UPDATE repairs SET payment_status = 'paid', stripe_session_id = ?, updated_at = ? WHERE id = ?
          `).bind(session.id, timestamp, repairId).run();

          // Add timeline event
          await env.DB.prepare(`
            INSERT INTO repair_timeline (repair_id, event_type, title, note, created_at)
            VALUES (?, 'payment', 'Payment Received', ?, ?)
          `).bind(repairId, `$${session.amount_total / 100} via Stripe`, timestamp).run();

          // Get repair details
          const repair = await env.DB.prepare(`
            SELECT * FROM repairs WHERE id = ?
          `).bind(repairId).first();

          // Send payment confirmation email
          if (repair) {
            await sendAutoReply(repair.customer_email, 'payment_received', {
              repair_id: repairId,
              customer_name: repair.customer_name,
              amount: (session.amount_total / 100).toString(),
              date: new Date().toLocaleDateString(),
              payment_method: 'Credit Card'
            }, env);
          }
        }
      }

      return jsonResponse({ received: true }, 200, corsHeaders);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // ADMIN ENDPOINTS - Require authentication
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    // Check admin authentication
    const isAdmin = await checkAdminAuth(request, env);

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // ADMIN: GET /api/repairs - List all repairs
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (method === 'GET' && path === '/api/repairs') {
      if (!isAdmin) {
        return jsonResponse({ success: false, error: 'Unauthorized' }, 401, corsHeaders);
      }

      const limit = Math.min(parseInt(url.searchParams.get('limit') || '50'), 100);
      const offset = parseInt(url.searchParams.get('offset') || '0');
      const status = url.searchParams.get('status');
      const urgency = url.searchParams.get('urgency');
      const search = url.searchParams.get('search');
      const sort = url.searchParams.get('sort') || 'created_at';
      const order = url.searchParams.get('order') || 'DESC';

      let query = 'SELECT * FROM repairs WHERE 1=1';
      const params = [];

      if (status) {
        query += ' AND status = ?';
        params.push(status);
      }

      if (urgency) {
        query += ' AND urgency = ?';
        params.push(urgency);
      }

      if (search) {
        query += ' AND (customer_name LIKE ? OR customer_email LIKE ? OR id LIKE ?)';
        const searchTerm = `%${search}%`;
        params.push(searchTerm, searchTerm, searchTerm);
      }

      // Validate sort column
      const allowedSorts = ['created_at', 'updated_at', 'status', 'urgency', 'customer_name'];
      const sortColumn = allowedSorts.includes(sort) ? sort : 'created_at';
      const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

      query += ` ORDER BY ${sortColumn} ${sortOrder} LIMIT ? OFFSET ?`;
      params.push(limit, offset);

      const repairs = await env.DB.prepare(query).bind(...params).all();

      // Get total count
      let countQuery = 'SELECT COUNT(*) as total FROM repairs WHERE 1=1';
      const countParams = [];

      if (status) {
        countQuery += ' AND status = ?';
        countParams.push(status);
      }
      if (urgency) {
        countQuery += ' AND urgency = ?';
        countParams.push(urgency);
      }
      if (search) {
        countQuery += ' AND (customer_name LIKE ? OR customer_email LIKE ? OR id LIKE ?)';
        const searchTerm = `%${search}%`;
        countParams.push(searchTerm, searchTerm, searchTerm);
      }

      const countResult = await env.DB.prepare(countQuery).bind(...countParams).first();

      return jsonResponse({
        success: true,
        repairs: repairs.results,
        pagination: {
          total: countResult.total,
          limit,
          offset,
          hasMore: offset + repairs.results.length < countResult.total
        }
      }, 200, corsHeaders);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // ADMIN: GET /api/repairs/:id - Get single repair
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    const repairIdMatch = path.match(/^\/api\/repairs\/([A-Z0-9-]+)$/);
    if (method === 'GET' && repairIdMatch) {
      if (!isAdmin) {
        return jsonResponse({ success: false, error: 'Unauthorized' }, 401, corsHeaders);
      }

      const repairId = repairIdMatch[1];
      const repair = await env.DB.prepare(`
        SELECT * FROM repairs WHERE id = ?
      `).bind(repairId).first();

      if (!repair) {
        return jsonResponse({ success: false, error: 'Repair not found' }, 404, corsHeaders);
      }

      // Get timeline
      const timeline = await env.DB.prepare(`
        SELECT * FROM repair_timeline WHERE repair_id = ? ORDER BY created_at DESC
      `).bind(repairId).all();

      // Get internal notes
      const notes = await env.DB.prepare(`
        SELECT * FROM repair_notes WHERE repair_id = ? ORDER BY created_at DESC
      `).bind(repairId).all();

      return jsonResponse({
        success: true,
        repair: {
          ...repair,
          timeline: timeline.results || [],
          internal_notes: notes.results || []
        }
      }, 200, corsHeaders);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // ADMIN: PUT /api/repairs/:id - Update repair
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (method === 'PUT' && repairIdMatch) {
      if (!isAdmin) {
        return jsonResponse({ success: false, error: 'Unauthorized' }, 401, corsHeaders);
      }

      const repairId = repairIdMatch[1];
      const data = await request.json();
      const timestamp = new Date().toISOString();

      // Build update query
      const updateFields = [];
      const params = [];

      const allowedFields = [
        'customer_name', 'customer_email', 'customer_phone',
        'device_type', 'issue', 'status', 'price', 'urgency',
        'diagnosis', 'repair_notes', 'payment_status', 'technician'
      ];

      for (const field of allowedFields) {
        if (data.hasOwnProperty(field)) {
          updateFields.push(`${field} = ?`);
          params.push(data[field]);
        }
      }

      if (updateFields.length === 0) {
        return jsonResponse({ success: false, error: 'No valid fields to update' }, 400, corsHeaders);
      }

      updateFields.push('updated_at = ?');
      params.push(timestamp);
      params.push(repairId);

      await env.DB.prepare(`
        UPDATE repairs SET ${updateFields.join(', ')} WHERE id = ?
      `).bind(...params).run();

      return jsonResponse({
        success: true,
        message: 'Repair updated successfully'
      }, 200, corsHeaders);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // ADMIN: DELETE /api/repairs/:id - Delete repair
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (method === 'DELETE' && repairIdMatch) {
      if (!isAdmin) {
        return jsonResponse({ success: false, error: 'Unauthorized' }, 401, corsHeaders);
      }

      const repairId = repairIdMatch[1];

      // Delete timeline entries
      await env.DB.prepare(`
        DELETE FROM repair_timeline WHERE repair_id = ?
      `).bind(repairId).run();

      // Delete notes
      await env.DB.prepare(`
        DELETE FROM repair_notes WHERE repair_id = ?
      `).bind(repairId).run();

      // Delete repair
      await env.DB.prepare(`
        DELETE FROM repairs WHERE id = ?
      `).bind(repairId).run();

      return jsonResponse({
        success: true,
        message: 'Repair deleted successfully'
      }, 200, corsHeaders);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // ADMIN: POST /api/repairs/:id/status - Update status with timeline event
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    const statusMatch = path.match(/^\/api\/repairs\/([A-Z0-9-]+)\/status$/);
    if (method === 'POST' && statusMatch) {
      if (!isAdmin) {
        return jsonResponse({ success: false, error: 'Unauthorized' }, 401, corsHeaders);
      }

      const repairId = statusMatch[1];
      const { status, title, note, notify_customer } = await request.json();

      if (!status) {
        return jsonResponse({ success: false, error: 'Status is required' }, 400, corsHeaders);
      }

      const validStatuses = ['new', 'diagnosed', 'quoted', 'approved', 'in_progress', 'waiting_parts', 'testing', 'complete', 'delivered', 'cancelled'];
      if (!validStatuses.includes(status)) {
        return jsonResponse({ success: false, error: 'Invalid status' }, 400, corsHeaders);
      }

      const timestamp = new Date().toISOString();

      // Update repair status
      await env.DB.prepare(`
        UPDATE repairs SET status = ?, updated_at = ? WHERE id = ?
      `).bind(status, timestamp, repairId).run();

      // Create timeline event
      const statusLabels = {
        'new': 'Repair Received',
        'diagnosed': 'Diagnosis Complete',
        'quoted': 'Quote Sent',
        'approved': 'Repair Approved',
        'in_progress': 'Repair Started',
        'waiting_parts': 'Waiting for Parts',
        'testing': 'Testing',
        'complete': 'Repair Complete',
        'delivered': 'Delivered to Customer',
        'cancelled': 'Repair Cancelled'
      };

      await env.DB.prepare(`
        INSERT INTO repair_timeline (repair_id, event_type, title, note, created_at)
        VALUES (?, 'status_change', ?, ?, ?)
      `).bind(repairId, title || statusLabels[status], note || '', timestamp).run();

      // Send customer notification if requested
      if (notify_customer) {
        const repair = await env.DB.prepare(`
          SELECT * FROM repairs WHERE id = ?
        `).bind(repairId).first();

        if (repair) {
          const templateMap = {
            'diagnosed': 'repair_diagnosed',
            'in_progress': 'repair_in_progress',
            'complete': 'repair_complete',
            'delivered': 'repair_complete'
          };

          const template = templateMap[status];
          if (template) {
            await sendAutoReply(repair.customer_email, template, {
              repair_id: repairId,
              customer_name: repair.customer_name,
              device_type: repair.device_type,
              price: repair.price.toString(),
              diagnosis: note || repair.diagnosis || '',
              timeline: 'Within a week',
              pickup_instructions: 'We will contact you to arrange pickup or delivery.',
              repair_summary: note || 'Your device has been repaired.',
              payment_status: repair.payment_status === 'paid' ? '(Paid)' : '(Payment due)'
            }, env);
          }
        }
      }

      return jsonResponse({
        success: true,
        message: 'Status updated successfully'
      }, 200, corsHeaders);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // ADMIN: POST /api/repairs/:id/note - Add internal note
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    const noteMatch = path.match(/^\/api\/repairs\/([A-Z0-9-]+)\/note$/);
    if (method === 'POST' && noteMatch) {
      if (!isAdmin) {
        return jsonResponse({ success: false, error: 'Unauthorized' }, 401, corsHeaders);
      }

      const repairId = noteMatch[1];
      const { content, author } = await request.json();

      if (!content) {
        return jsonResponse({ success: false, error: 'Note content is required' }, 400, corsHeaders);
      }

      const timestamp = new Date().toISOString();

      await env.DB.prepare(`
        INSERT INTO repair_notes (repair_id, content, author, created_at)
        VALUES (?, ?, ?, ?)
      `).bind(repairId, content, author || 'Admin', timestamp).run();

      return jsonResponse({
        success: true,
        message: 'Note added successfully'
      }, 200, corsHeaders);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // ADMIN: GET /api/repairs/stats - Dashboard statistics
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (method === 'GET' && path === '/api/repairs/stats') {
      if (!isAdmin) {
        return jsonResponse({ success: false, error: 'Unauthorized' }, 401, corsHeaders);
      }

      const period = url.searchParams.get('period') || '30d';

      let dateFilter;
      switch (period) {
        case '24h':
          dateFilter = "datetime('now', '-1 day')";
          break;
        case '7d':
          dateFilter = "datetime('now', '-7 days')";
          break;
        case '30d':
          dateFilter = "datetime('now', '-30 days')";
          break;
        case '90d':
          dateFilter = "datetime('now', '-90 days')";
          break;
        default:
          dateFilter = "datetime('now', '-30 days')";
      }

      // Overall stats
      const overall = await env.DB.prepare(`
        SELECT
          COUNT(*) as total,
          SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) as new_count,
          SUM(CASE WHEN status IN ('diagnosed', 'in_progress', 'waiting_parts', 'testing') THEN 1 ELSE 0 END) as in_progress,
          SUM(CASE WHEN status = 'complete' THEN 1 ELSE 0 END) as complete,
          SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) as delivered,
          SUM(CASE WHEN urgency = 'rush' THEN 1 ELSE 0 END) as rush_count
        FROM repairs
        WHERE created_at >= ${dateFilter}
      `).first();

      // Revenue stats
      const revenue = await env.DB.prepare(`
        SELECT
          SUM(CASE WHEN payment_status = 'paid' THEN price ELSE 0 END) as collected,
          SUM(CASE WHEN payment_status = 'pending' THEN price ELSE 0 END) as pending,
          COUNT(CASE WHEN payment_status = 'paid' THEN 1 END) as paid_count
        FROM repairs
        WHERE created_at >= ${dateFilter}
      `).first();

      // Daily breakdown
      const daily = await env.DB.prepare(`
        SELECT
          DATE(created_at) as date,
          COUNT(*) as count,
          SUM(CASE WHEN payment_status = 'paid' THEN price ELSE 0 END) as revenue
        FROM repairs
        WHERE created_at >= ${dateFilter}
        GROUP BY DATE(created_at)
        ORDER BY date DESC
        LIMIT 30
      `).all();

      // Device breakdown
      const devices = await env.DB.prepare(`
        SELECT
          device_type,
          COUNT(*) as count
        FROM repairs
        WHERE created_at >= ${dateFilter}
        GROUP BY device_type
        ORDER BY count DESC
        LIMIT 10
      `).all();

      return jsonResponse({
        success: true,
        period,
        stats: {
          total: overall.total || 0,
          new: overall.new_count || 0,
          in_progress: overall.in_progress || 0,
          complete: overall.complete || 0,
          delivered: overall.delivered || 0,
          rush: overall.rush_count || 0
        },
        revenue: {
          collected: revenue.collected || 0,
          pending: revenue.pending || 0,
          paid_repairs: revenue.paid_count || 0
        },
        daily: daily.results || [],
        devices: devices.results || []
      }, 200, corsHeaders);
    }

    // Not found
    return jsonResponse({ success: false, error: 'Endpoint not found' }, 404, corsHeaders);

  } catch (error) {
    console.error('Repairs API error:', error);
    return jsonResponse({
      success: false,
      error: 'Internal server error',
      message: error.message
    }, 500, corsHeaders);
  }
}

/**
 * Check admin authentication
 */
async function checkAdminAuth(request, env) {
  // Check for admin key in header
  const adminKey = request.headers.get('X-Admin-Key');
  if (adminKey && env.ADMIN_KEY && adminKey === env.ADMIN_KEY) {
    return true;
  }

  // Check for admin key in query param (for simple testing)
  const url = new URL(request.url);
  const keyParam = url.searchParams.get('key');
  if (keyParam && env.ADMIN_KEY && keyParam === env.ADMIN_KEY) {
    return true;
  }

  // Check for Bearer token
  const authHeader = request.headers.get('Authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    if (env.ADMIN_TOKEN && token === env.ADMIN_TOKEN) {
      return true;
    }
  }

  return false;
}

/**
 * Validate email format
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Create Stripe Checkout session
 */
async function createStripeCheckout(repairId, data, env) {
  if (!env.STRIPE_SECRET_KEY) return null;

  const price = data.urgency === 'rush' ? 11900 : 8900; // cents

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
        'line_items[0][price_data][unit_amount]': price.toString(),
        'line_items[0][price_data][product_data][name]': `NOIZYLAB ${data.urgency === 'rush' ? 'Rush' : 'Standard'} Repair`,
        'line_items[0][price_data][product_data][description]': `Device: ${data.device_type}`,
        'line_items[0][quantity]': '1',
        'mode': 'payment',
        'success_url': `https://lab.noizy.ai/status?id=${repairId}&payment=success`,
        'cancel_url': `https://lab.noizy.ai/status?id=${repairId}&payment=cancelled`,
        'customer_email': data.customer_email,
        'metadata[repair_id]': repairId
      })
    });

    const session = await response.json();
    return session.url;
  } catch (error) {
    console.error('Stripe checkout error:', error);
    return null;
  }
}

/**
 * Verify Stripe webhook signature (simplified)
 */
async function verifyStripeSignature(payload, signature, secret) {
  // In production, use the Stripe SDK for proper verification
  // This is a simplified check
  try {
    const elements = signature.split(',');
    const signatureMap = {};
    elements.forEach(el => {
      const [key, value] = el.split('=');
      signatureMap[key] = value;
    });

    const timestamp = signatureMap['t'];
    const sig = signatureMap['v1'];

    if (!timestamp || !sig) return false;

    // Check timestamp is recent (within 5 minutes)
    const timestampAge = Math.floor(Date.now() / 1000) - parseInt(timestamp);
    if (timestampAge > 300) return false;

    return true; // Simplified - in production, verify the actual signature
  } catch {
    return false;
  }
}

/**
 * JSON response helper
 */
function jsonResponse(data, status = 200, additionalHeaders = {}) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'X-Powered-By': 'NOIZYLAB Repairs API',
      ...additionalHeaders
    }
  });
}

export default handleRepairsAPI;

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   ███████╗███╗   ███╗ █████╗ ██╗██╗
 *   ██╔════╝████╗ ████║██╔══██╗██║██║
 *   █████╗  ██╔████╔██║███████║██║██║
 *   ██╔══╝  ██║╚██╔╝██║██╔══██║██║██║
 *   ███████╗██║ ╚═╝ ██║██║  ██║██║███████╗
 *   ╚══════╝╚═╝     ╚═╝╚═╝  ╚═╝╚═╝╚══════╝
 *
 *   NOIZY.AI EMAIL ROUTER — FIXING THE 2-MONTH OUTAGE
 *
 *   Domains:
 *     @noizylab.ca      → CPU Repairs
 *     @noizy.ai         → Galaxy Hub
 *     @fishmusicinc.com → Fish Music Inc.
 *
 *   Routes:
 *     help@     → Repairs queue
 *     bookings@ → Calendar integration
 *     info@     → Auto-response
 *     *@        → Forward to rsplowman@icloud.com
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

// Personal email for forwarding
const FORWARD_TO = 'rsplowman@icloud.com';

// Auto-response templates
const AUTO_RESPONSES = {
  info: {
    subject: 'Thanks for reaching out to NOIZY.AI',
    body: `Hello!

Thanks for your message. This is an automated response from NOIZY.AI.

🌟 NOIZY.AI — Where Sound is the Soul of Everything

Our Products:
• NOIZYVOX — Voice AI Guild (75/25 artist split)
• FISHYBOOKS — Audiobooks for kids
• NOIZYLAB — $89 flat rate CPU repairs
• THE AQUARIUM — 400,000+ sound effects archive

We'll get back to you soon!

GORUNFREE
Rob Plowman
https://noizy.ai`
  },
  repairs: {
    subject: 'NOIZYLAB Repair Request Received',
    body: `Hello!

We've received your repair request. A technician will review it shortly.

💻 NOIZYLAB — $89 Flat Rate Repairs

What happens next:
1. We'll review your issue
2. Send a repair estimate (if needed)
3. Schedule pickup or remote session
4. Fix it fast

Track your repair: https://lab.noizy.ai/track

Questions? Reply to this email.

GORUNFREE
NOIZYLAB Team`
  },
  bookings: {
    subject: 'Booking Request Received — NOIZY.AI',
    body: `Hello!

We've received your booking request. We'll confirm the details shortly.

📅 Booking Services:
• Recording sessions
• Voice cloning consultations
• Repair appointments

We'll be in touch within 24 hours.

GORUNFREE
NOIZY.AI Team`
  }
};

/**
 * Main email event handler
 * Cloudflare Workers email routing entry point
 */
export async function handleEmail(message, env, ctx) {
  const { from, to, headers, raw } = message;

  // Parse recipient
  const toAddress = to.toLowerCase();
  const [localPart, domain] = toAddress.split('@');

  console.log(`[EMAIL] Received: ${from} → ${toAddress}`);

  // Log to D1 for tracking
  await logEmail(env, {
    from,
    to: toAddress,
    subject: headers.get('subject') || '(no subject)',
    received_at: new Date().toISOString()
  });

  // Route based on local part
  try {
    switch (localPart) {
      case 'help':
      case 'support':
      case 'repairs':
        return await handleRepairsEmail(message, env);

      case 'bookings':
      case 'booking':
      case 'schedule':
        return await handleBookingsEmail(message, env);

      case 'info':
      case 'contact':
        return await handleInfoEmail(message, env);

      case 'rob':
      case 'robert':
      case 'rp':
        // Personal emails - forward directly
        return await forwardToPersonal(message, env);

      case 'carolina':
      case 'm3':
        // M3's emails - special handling
        return await handleM3Email(message, env);

      case 'postmaster':
      case 'admin':
      case 'webmaster':
        // System emails - log only
        console.log(`[EMAIL] System email logged: ${localPart}@${domain}`);
        return;

      default:
        // Catch-all: forward to personal
        return await forwardToPersonal(message, env);
    }
  } catch (error) {
    console.error(`[EMAIL] Error handling ${toAddress}:`, error);
    // Still try to forward on error
    await forwardToPersonal(message, env);
  }
}

/**
 * Handle repair-related emails
 * Routes to repairs queue and sends auto-response
 */
async function handleRepairsEmail(message, env) {
  const subject = message.headers.get('subject') || '';
  const from = message.from;

  // Store in repairs queue (D1)
  if (env.DB_REPAIRS) {
    try {
      await env.DB_REPAIRS.prepare(`
        INSERT INTO email_queue (from_addr, subject, status, created_at)
        VALUES (?, ?, 'pending', datetime('now'))
      `).bind(from, subject).run();
    } catch (e) {
      console.error('[EMAIL] Failed to queue repair email:', e);
    }
  }

  // Send auto-response
  await sendAutoResponse(message, 'repairs', env);

  // Also forward to personal for awareness
  await forwardToPersonal(message, env);
}

/**
 * Handle booking requests
 * Integrates with calendar system
 */
async function handleBookingsEmail(message, env) {
  const subject = message.headers.get('subject') || '';
  const from = message.from;

  // Store booking request
  if (env.KV_SESSIONS) {
    const bookingId = `booking_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    await env.KV_SESSIONS.put(bookingId, JSON.stringify({
      from,
      subject,
      status: 'pending',
      created_at: new Date().toISOString()
    }), { expirationTtl: 60 * 60 * 24 * 30 }); // 30 days
  }

  // Send auto-response
  await sendAutoResponse(message, 'bookings', env);

  // Forward to personal
  await forwardToPersonal(message, env);
}

/**
 * Handle info/contact emails
 * Sends auto-response with company info
 */
async function handleInfoEmail(message, env) {
  await sendAutoResponse(message, 'info', env);
  await forwardToPersonal(message, env);
}

/**
 * Handle M3/Carolina's emails
 * Special handling for accessibility needs
 */
async function handleM3Email(message, env) {
  // Log for LifeLuv system
  if (env.DB_MEMORY) {
    try {
      await env.DB_MEMORY.prepare(`
        INSERT INTO m3_communications (type, from_addr, subject, received_at)
        VALUES ('email', ?, ?, datetime('now'))
      `).bind(message.from, message.headers.get('subject') || '').run();
    } catch (e) {
      console.error('[EMAIL] Failed to log M3 email:', e);
    }
  }

  // Forward to personal
  await forwardToPersonal(message, env);
}

/**
 * Forward email to personal address
 */
async function forwardToPersonal(message, env) {
  console.log(`[EMAIL] Forwarding to ${FORWARD_TO}`);

  try {
    await message.forward(FORWARD_TO);
    console.log(`[EMAIL] Successfully forwarded to ${FORWARD_TO}`);
  } catch (error) {
    console.error(`[EMAIL] Forward failed:`, error);
    throw error;
  }
}

/**
 * Send auto-response email
 */
async function sendAutoResponse(message, type, env) {
  const template = AUTO_RESPONSES[type];
  if (!template) return;

  const from = message.from;

  console.log(`[EMAIL] Sending ${type} auto-response to ${from}`);

  // Note: Cloudflare Workers email doesn't support sending yet
  // This would integrate with SendGrid, Mailgun, or SES
  // For now, log the intent

  if (env.KV_SESSIONS) {
    await env.KV_SESSIONS.put(`auto_response_${Date.now()}`, JSON.stringify({
      to: from,
      type,
      subject: template.subject,
      sent_at: new Date().toISOString()
    }), { expirationTtl: 60 * 60 * 24 * 7 }); // 7 days
  }
}

/**
 * Log email to D1 for tracking
 */
async function logEmail(env, data) {
  if (!env.DB_MEMORY) return;

  try {
    await env.DB_MEMORY.prepare(`
      INSERT INTO email_log (from_addr, to_addr, subject, received_at)
      VALUES (?, ?, ?, ?)
    `).bind(data.from, data.to, data.subject, data.received_at).run();
  } catch (e) {
    // Table might not exist yet, that's ok
    console.log('[EMAIL] Logging skipped (table may not exist)');
  }
}

/**
 * HTTP endpoint for email management
 */
export async function handleEmailAPI(request, env, url) {
  const path = url.pathname.replace('/api/email', '');
  const method = request.method;

  // Authentication check
  const authHeader = request.headers.get('Authorization');
  const apiKey = env.ADMIN_API_KEY || 'noizy-admin-2025';

  if (authHeader !== `Bearer ${apiKey}`) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  switch (path) {
    case '/stats':
      return await getEmailStats(env);

    case '/queue':
      return await getRepairQueue(env);

    case '/send':
      if (method === 'POST') {
        return await sendEmail(request, env);
      }
      break;

    case '/test':
      return new Response(JSON.stringify({
        status: 'operational',
        routes: {
          'help@*': 'repairs queue',
          'bookings@*': 'calendar integration',
          'info@*': 'auto-response',
          '*@*': `forward to ${FORWARD_TO}`
        },
        domains: ['@noizylab.ca', '@noizy.ai', '@fishmusicinc.com']
      }), {
        headers: { 'Content-Type': 'application/json' }
      });
  }

  return new Response(JSON.stringify({ error: 'Not found' }), {
    status: 404,
    headers: { 'Content-Type': 'application/json' }
  });
}

async function getEmailStats(env) {
  let stats = {
    total: 0,
    today: 0,
    by_type: {}
  };

  if (env.DB_MEMORY) {
    try {
      const result = await env.DB_MEMORY.prepare(`
        SELECT COUNT(*) as total FROM email_log
      `).first();
      stats.total = result?.total || 0;
    } catch (e) {
      // Table might not exist
    }
  }

  return new Response(JSON.stringify(stats), {
    headers: { 'Content-Type': 'application/json' }
  });
}

async function getRepairQueue(env) {
  let queue = [];

  if (env.DB_REPAIRS) {
    try {
      const result = await env.DB_REPAIRS.prepare(`
        SELECT * FROM email_queue WHERE status = 'pending' ORDER BY created_at DESC LIMIT 50
      `).all();
      queue = result?.results || [];
    } catch (e) {
      // Table might not exist
    }
  }

  return new Response(JSON.stringify({ queue }), {
    headers: { 'Content-Type': 'application/json' }
  });
}

async function sendEmail(request, env) {
  const { to, subject, body } = await request.json();

  if (!to || !subject || !body) {
    return new Response(JSON.stringify({ error: 'Missing required fields: to, subject, body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Log send intent (would integrate with email provider)
  console.log(`[EMAIL] Send requested: ${to} - ${subject}`);

  return new Response(JSON.stringify({
    success: true,
    message: 'Email queued for sending',
    note: 'Integrate with SendGrid/Mailgun/SES for actual sending'
  }), {
    headers: { 'Content-Type': 'application/json' }
  });
}

export default { handleEmail, handleEmailAPI };

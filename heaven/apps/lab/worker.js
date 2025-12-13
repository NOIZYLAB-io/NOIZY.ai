/**
 * ═══════════════════════════════════════════════════════════════════
 *
 *   💻 NOIZYLAB — CPU Repair Service v2.0
 *   "Fast. Fair. Fixed."
 *
 *   $89 flat rate repairs. Mac & PC. Done right.
 *   12 repairs/day = freedom
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════
 */

// ═══════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════

const FLAT_RATE = 89;
const DEVICE_TYPES = ['mac-desktop', 'mac-laptop', 'pc-desktop', 'pc-laptop', 'other'];
const URGENCY_LEVELS = ['normal', 'urgent', 'emergency'];
const REPAIR_STATUSES = ['pending', 'diagnosed', 'in_progress', 'waiting_parts', 'completed', 'cancelled'];

// ═══════════════════════════════════════════════════════════════════
// MAIN HANDLER (Exported for main router)
// ═══════════════════════════════════════════════════════════════════

export async function handleLab(request, env, url, context = {}) {
  const path = url.pathname;
  const method = request.method;

  // Health check
  if (path === '/health') {
    return json({
      service: 'NOIZYLAB',
      status: 'operational',
      tagline: 'Fast. Fair. Fixed.',
      price: `$${FLAT_RATE} flat rate`,
      timestamp: new Date().toISOString(),
    }, context.requestId);
  }

  // API Routes
  if (path.startsWith('/api/')) {
    return handleAPI(path, method, request, env, context);
  }

  // Serve landing page
  return html(getLabHTML());
}

// ═══════════════════════════════════════════════════════════════════
// API HANDLERS
// ═══════════════════════════════════════════════════════════════════

async function handleAPI(path, method, request, env, context) {
  const route = path.replace('/api/', '').split('/')[0];

  switch (route) {
    case 'book':
      if (method !== 'POST') return methodNotAllowed(['POST']);
      return handleBooking(request, env, context);

    case 'repairs':
      return handleRepairs(method, request, env, url, context);

    case 'status':
      return json({
        service: 'NOIZYLAB',
        status: 'operational',
        price: FLAT_RATE,
        currency: 'USD',
        deviceTypes: DEVICE_TYPES,
        urgencyLevels: URGENCY_LEVELS,
        location: 'Montreal, QC',
      }, context.requestId);

    case 'lookup':
      if (method !== 'GET') return methodNotAllowed(['GET']);
      return handleLookup(request, env, url, context);

    case 'quote':
      return json({
        success: true,
        quote: { price: FLAT_RATE, currency: 'USD', includes: ['Diagnosis', 'Labor', 'Basic Parts', '30-day Warranty'] },
        message: `$${FLAT_RATE} flat rate for any repair. No surprises.`,
      }, context.requestId);

    default:
      return json({
        service: 'NOIZYLAB',
        status: 'operational',
        price: `$${FLAT_RATE}`,
        endpoints: [
          'POST /api/book - Book a repair',
          'GET  /api/repairs - List repairs (auth required)',
          'GET  /api/lookup?ticket=XX - Lookup repair status',
          'GET  /api/quote - Get repair quote',
          'GET  /api/status - Service status',
        ],
      }, context.requestId);
  }
}

// ═══════════════════════════════════════════════════════════════════
// BOOKING HANDLER
// ═══════════════════════════════════════════════════════════════════

async function handleBooking(request, env, context) {
  try {
    const body = await request.json();
    const errors = {};

    // Validate required fields
    if (!body.name || body.name.length < 2) {
      errors.name = 'Name must be at least 2 characters';
    }
    if (!body.email || !isValidEmail(body.email)) {
      errors.email = 'Valid email is required';
    }
    if (!body.deviceType || !DEVICE_TYPES.includes(body.deviceType)) {
      errors.deviceType = `Device type must be one of: ${DEVICE_TYPES.join(', ')}`;
    }
    if (!body.issue || body.issue.length < 10) {
      errors.issue = 'Please describe the issue (at least 10 characters)';
    }

    if (Object.keys(errors).length > 0) {
      return json({ success: false, error: 'Validation failed', errors }, context.requestId, 422);
    }

    // Generate ticket number
    const ticketNumber = generateTicketNumber();
    const repairId = `repair_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

    const repair = {
      id: repairId,
      ticketNumber,
      customerName: body.name,
      customerEmail: body.email.toLowerCase(),
      customerPhone: body.phone || null,
      deviceType: body.deviceType,
      deviceBrand: body.brand || null,
      deviceModel: body.model || null,
      issueDescription: body.issue,
      urgency: URGENCY_LEVELS.includes(body.urgency) ? body.urgency : 'normal',
      quotedPrice: FLAT_RATE,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    // Store in KV if available
    if (env.KV_SUBMISSIONS) {
      await env.KV_SUBMISSIONS.put(ticketNumber, JSON.stringify(repair), {
        expirationTtl: 60 * 60 * 24 * 90, // 90 days
      });
    }

    // Store in D1 if available
    if (env.DB_REPAIRS) {
      try {
        await env.DB_REPAIRS.prepare(`
          INSERT INTO lab_repairs (id, ticket_number, customer_name, customer_email, customer_phone,
            device_type, device_brand, device_model, issue_description, urgency, quoted_price, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          repairId, ticketNumber, repair.customerName, repair.customerEmail, repair.customerPhone,
          repair.deviceType, repair.deviceBrand, repair.deviceModel, repair.issueDescription,
          repair.urgency, repair.quotedPrice, repair.status
        ).run();
      } catch (dbError) {
        console.error('D1 insert error:', dbError);
        // Continue - KV is the backup
      }
    }

    return json({
      success: true,
      message: 'Repair booked successfully!',
      ticketNumber,
      repair: {
        ticketNumber,
        device: body.deviceType,
        issue: body.issue.slice(0, 50) + (body.issue.length > 50 ? '...' : ''),
        price: `$${FLAT_RATE}`,
        status: 'pending',
      },
      nextSteps: [
        `Your ticket number is: ${ticketNumber}`,
        'Check your email for confirmation',
        'We\'ll diagnose and contact you within 24 hours',
        `Flat rate: $${FLAT_RATE} - no surprises`,
      ],
    }, context.requestId);
  } catch (error) {
    return json({ success: false, error: 'Invalid request body' }, context.requestId, 400);
  }
}

// ═══════════════════════════════════════════════════════════════════
// REPAIR LOOKUP
// ═══════════════════════════════════════════════════════════════════

async function handleLookup(request, env, url, context) {
  const ticket = url.searchParams.get('ticket');

  if (!ticket) {
    return json({ success: false, error: 'Ticket number required (?ticket=NLXXXXXX)' }, context.requestId, 400);
  }

  // Try KV first
  if (env.KV_SUBMISSIONS) {
    const data = await env.KV_SUBMISSIONS.get(ticket);
    if (data) {
      const repair = JSON.parse(data);
      return json({
        success: true,
        repair: {
          ticketNumber: repair.ticketNumber,
          device: `${repair.deviceBrand || ''} ${repair.deviceType}`.trim(),
          issue: repair.issueDescription.slice(0, 100),
          status: repair.status,
          price: `$${repair.quotedPrice}`,
          createdAt: repair.createdAt,
          diagnosis: repair.diagnosis || null,
          completedAt: repair.completedDate || null,
        },
      }, context.requestId);
    }
  }

  // Try D1 as backup
  if (env.DB_REPAIRS) {
    try {
      const result = await env.DB_REPAIRS.prepare(
        'SELECT * FROM lab_repairs WHERE ticket_number = ?'
      ).bind(ticket).first();

      if (result) {
        return json({
          success: true,
          repair: {
            ticketNumber: result.ticket_number,
            device: `${result.device_brand || ''} ${result.device_type}`.trim(),
            issue: result.issue_description.slice(0, 100),
            status: result.status,
            price: `$${result.quoted_price}`,
            createdAt: result.created_at,
            diagnosis: result.diagnosis || null,
            completedAt: result.completed_date || null,
          },
        }, context.requestId);
      }
    } catch (dbError) {
      console.error('D1 lookup error:', dbError);
    }
  }

  return json({ success: false, error: 'Repair not found', ticketNumber: ticket }, context.requestId, 404);
}

// ═══════════════════════════════════════════════════════════════════
// REPAIRS LIST (Admin)
// ═══════════════════════════════════════════════════════════════════

async function handleRepairs(method, request, env, url, context) {
  if (method !== 'GET') return methodNotAllowed(['GET']);

  // Basic auth check
  const authKey = request.headers.get('X-NOIZY-KEY') || url.searchParams.get('key');
  if (!authKey || authKey !== env.ADMIN_SECRET) {
    return json({ success: false, error: 'Unauthorized' }, context.requestId, 401);
  }

  // Return sample data (would pull from D1 in production)
  const repairs = [
    { ticketNumber: 'NL231213ABC1', device: 'MacBook Pro', status: 'in_progress', created: '2025-12-13' },
    { ticketNumber: 'NL231212XYZ2', device: 'Dell XPS', status: 'completed', created: '2025-12-12' },
    { ticketNumber: 'NL231211DEF3', device: 'iMac', status: 'pending', created: '2025-12-11' },
  ];

  return json({
    success: true,
    repairs,
    total: repairs.length,
    note: 'Connect D1 database for live repair data',
  }, context.requestId);
}

// ═══════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════

function generateTicketNumber() {
  const prefix = 'NL';
  const date = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const random = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}${date}${random}`;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function json(data, requestId, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Request-ID': requestId || 'none',
    },
  });
}

function html(content, status = 200) {
  return new Response(content, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

function methodNotAllowed(allowed) {
  return new Response(JSON.stringify({ success: false, error: 'Method not allowed', allowed }), {
    status: 405,
    headers: { 'Content-Type': 'application/json', 'Allow': allowed.join(', ') },
  });
}

// ═══════════════════════════════════════════════════════════════════
// HTML TEMPLATE
// ═══════════════════════════════════════════════════════════════════

function getLabHTML() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZYLAB — $89 CPU Repairs</title>
  <meta name="description" content="Fast, fair computer repairs. $89 flat rate. Mac & PC. Same-day service available. No hidden fees.">
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    :root{--bg:#0a0a14;--text:#fff;--accent:#00aaff;--accent2:#00ff88;--price:#00ff88}
    body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:var(--bg);color:var(--text);min-height:100vh}
    .bg{position:fixed;inset:0;background:radial-gradient(circle at 50% 50%,rgba(0,170,255,.1) 0%,transparent 50%);pointer-events:none}
    .container{position:relative;z-index:1;max-width:900px;margin:0 auto;padding:2rem}
    .hero{min-height:80vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
    .logo{font-size:clamp(2.5rem,8vw,4rem);font-weight:900;color:var(--accent)}
    .price{font-size:clamp(3rem,10vw,5rem);font-weight:900;background:linear-gradient(135deg,var(--accent),var(--accent2));-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;margin:1rem 0}
    .tagline{font-size:1.3rem;opacity:.8;margin-bottom:2rem}
    .btn{display:inline-block;padding:1rem 3rem;background:var(--accent);color:#000;font-weight:700;border-radius:50px;text-decoration:none;font-size:1.2rem;transition:all .3s;border:none;cursor:pointer}
    .btn:hover{transform:scale(1.05);box-shadow:0 10px 40px -10px var(--accent)}
    .features{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:1.5rem;margin:3rem 0}
    .feat{padding:1.5rem;background:rgba(255,255,255,.03);border-radius:20px;text-align:center;transition:all .3s}
    .feat:hover{background:rgba(255,255,255,.05);transform:translateY(-5px)}
    .feat-icon{font-size:2.5rem;margin-bottom:.5rem}
    .feat p{opacity:.7}
    .book-section{background:rgba(255,255,255,.02);border-radius:30px;padding:3rem;margin:3rem 0}
    .book-section h2{text-align:center;font-size:2rem;margin-bottom:2rem}
    .form-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:1.5rem}
    .form-group{display:flex;flex-direction:column;gap:.5rem}
    .form-group label{font-size:.9rem;opacity:.8}
    .form-group input,.form-group select,.form-group textarea{padding:1rem;border-radius:12px;border:2px solid rgba(255,255,255,.1);background:rgba(0,0,0,.3);color:#fff;font-size:1rem;transition:all .3s}
    .form-group input:focus,.form-group select:focus,.form-group textarea:focus{outline:none;border-color:var(--accent)}
    .form-group.full{grid-column:1/-1}
    .form-submit{text-align:center;margin-top:2rem}
    .form-result{margin-top:1.5rem;padding:1rem;border-radius:12px;text-align:center;display:none}
    .form-result.success{background:rgba(0,255,136,.1);color:var(--accent2);display:block}
    .form-result.error{background:rgba(255,51,102,.1);color:#ff3366;display:block}
    .lookup-section{text-align:center;padding:2rem;background:rgba(255,255,255,.02);border-radius:20px;margin:2rem 0}
    .lookup-section h3{margin-bottom:1rem;color:var(--accent)}
    .lookup-input{display:flex;gap:1rem;justify-content:center;flex-wrap:wrap}
    .lookup-input input{padding:.75rem 1.5rem;border-radius:50px;border:2px solid rgba(255,255,255,.1);background:rgba(0,0,0,.3);color:#fff;font-size:1rem;width:200px}
    .lookup-input button{padding:.75rem 1.5rem;background:var(--accent);color:#000;border:none;border-radius:50px;cursor:pointer;font-weight:600}
    #lookupResult{margin-top:1rem;padding:1rem;display:none}
    footer{text-align:center;padding:2rem;border-top:1px solid rgba(255,255,255,.1)}
    footer a{color:var(--accent);text-decoration:none}
    footer p{opacity:.5;margin:.5rem 0}
  </style>
</head>
<body>
  <div class="bg"></div>
  <div class="container">
    <section class="hero">
      <h1 class="logo">💻 NOIZYLAB</h1>
      <div class="price">$89</div>
      <p class="tagline">Flat rate. Any repair. Done right.</p>
      <a href="#book" class="btn">Book a Repair</a>
    </section>
    <div class="features">
      <div class="feat"><div class="feat-icon">🔧</div><p>Mac & PC</p></div>
      <div class="feat"><div class="feat-icon">🌐</div><p>Remote Fix Available</p></div>
      <div class="feat"><div class="feat-icon">⚡</div><p>Same-Day Service</p></div>
      <div class="feat"><div class="feat-icon">✅</div><p>30-Day Warranty</p></div>
    </div>
    <div class="lookup-section">
      <h3>Track Your Repair</h3>
      <div class="lookup-input">
        <input type="text" id="ticketInput" placeholder="Ticket # (e.g., NL231213ABC)">
        <button onclick="lookupRepair()">Lookup</button>
      </div>
      <div id="lookupResult"></div>
    </div>
    <section id="book" class="book-section">
      <h2>Book a Repair</h2>
      <form id="bookForm">
        <div class="form-grid">
          <div class="form-group"><label for="name">Your Name *</label><input type="text" id="name" name="name" required placeholder="John Doe"></div>
          <div class="form-group"><label for="email">Email *</label><input type="email" id="email" name="email" required placeholder="you@example.com"></div>
          <div class="form-group"><label for="phone">Phone</label><input type="tel" id="phone" name="phone" placeholder="514-555-1234"></div>
          <div class="form-group"><label for="deviceType">Device Type *</label><select id="deviceType" name="deviceType" required><option value="">Select...</option><option value="mac-laptop">MacBook / Mac Laptop</option><option value="mac-desktop">iMac / Mac Desktop</option><option value="pc-laptop">PC Laptop</option><option value="pc-desktop">PC Desktop</option><option value="other">Other</option></select></div>
          <div class="form-group"><label for="brand">Brand</label><input type="text" id="brand" name="brand" placeholder="Apple, Dell, HP, etc."></div>
          <div class="form-group"><label for="model">Model</label><input type="text" id="model" name="model" placeholder="MacBook Pro 2021, XPS 15, etc."></div>
          <div class="form-group full"><label for="issue">Describe the Problem *</label><textarea id="issue" name="issue" rows="4" required placeholder="What's wrong with your device? Be as specific as possible..."></textarea></div>
          <div class="form-group"><label for="urgency">Urgency</label><select id="urgency" name="urgency"><option value="normal">Normal</option><option value="urgent">Urgent (need it soon)</option><option value="emergency">Emergency (critical)</option></select></div>
        </div>
        <div class="form-submit"><button type="submit" class="btn">Book for $89</button></div>
        <div id="formResult" class="form-result"></div>
      </form>
    </section>
    <footer>
      <p>📍 Montreal, QC | <a href="mailto:lab@noizy.ai">lab@noizy.ai</a></p>
      <p>Part of the <a href="https://noizy.ai">NOIZY.AI</a> Galaxy</p>
    </footer>
  </div>
  <script>
    document.getElementById('bookForm').addEventListener('submit',async e=>{e.preventDefault();const r=document.getElementById('formResult'),f=e.target;const d={name:f.name.value,email:f.email.value,phone:f.phone.value||null,deviceType:f.deviceType.value,brand:f.brand.value||null,model:f.model.value||null,issue:f.issue.value,urgency:f.urgency.value};try{r.className='form-result';r.textContent='Submitting...';r.style.display='block';const res=await fetch('/api/book',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});const j=await res.json();if(j.success){r.className='form-result success';r.innerHTML='<strong>Repair Booked!</strong><br>Ticket: '+j.ticketNumber+'<br>Check your email for confirmation.';f.reset()}else{r.className='form-result error';r.textContent=j.error||'Something went wrong.'}}catch(err){r.className='form-result error';r.textContent='Network error. Try again.'}});
    async function lookupRepair(){const t=document.getElementById('ticketInput').value.trim();const r=document.getElementById('lookupResult');if(!t){r.style.display='block';r.style.color='#ff3366';r.textContent='Please enter a ticket number';return}try{r.style.display='block';r.style.color='#fff';r.textContent='Looking up...';const res=await fetch('/api/lookup?ticket='+encodeURIComponent(t));const j=await res.json();if(j.success){r.style.color='#00ff88';r.innerHTML='<strong>'+j.repair.ticketNumber+'</strong><br>Device: '+j.repair.device+'<br>Status: <strong>'+j.repair.status.toUpperCase()+'</strong><br>Price: '+j.repair.price}else{r.style.color='#ff3366';r.textContent=j.error||'Repair not found'}}catch(err){r.style.color='#ff3366';r.textContent='Lookup failed. Try again.'}}
  </script>
</body>
</html>`;
}

// ═══════════════════════════════════════════════════════════════════
// DEFAULT EXPORT (For standalone use)
// ═══════════════════════════════════════════════════════════════════

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    return handleLab(request, env, url, { requestId: `lab_${Date.now()}` });
  },
};

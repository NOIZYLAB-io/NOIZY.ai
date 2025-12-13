/**
 * ═══════════════════════════════════════════════════════════════════
 *
 *   NOIZYLAB — CPU Repair Service
 *   "$89 Flat Rate. Fast. Fair. Fixed."
 *
 *   Part of HEAVEN — The NOIZY.AI Galaxy
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════
 */

import {
  handleSignup,
  handleEmailVerification,
  generateBookingCode,
  sendEmail,
  bookingConfirmationTemplate,
  logEmail
} from '../../packages/email/index.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    // Health check
    if (path === '/health') {
      return jsonResponse({
        service: 'NOIZYLAB',
        status: 'operational',
        tagline: 'Fast. Fair. Fixed.',
        price: '$89 flat rate',
        timestamp: new Date().toISOString()
      });
    }

    // API Routes
    if (path.startsWith('/api/')) {
      return handleAPI(request, env, path);
    }

    // Email confirmation page
    if (path === '/confirm') {
      return handleConfirmPage(request, env, url);
    }

    // Booking status page
    if (path === '/booking') {
      return handleBookingPage(request, env, url);
    }

    // Main landing page
    return new Response(renderLabPage(), {
      headers: { 'Content-Type': 'text/html' }
    });
  }
};

async function handleAPI(request, env, path) {
  const route = path.replace('/api/', '');

  switch (route) {
    case 'book':
      if (request.method === 'POST') {
        return handleBooking(request, env);
      }
      return jsonResponse({ error: 'POST required' }, 405);

    case 'booking-status':
      return handleBookingStatus(request, env);

    case 'repairs':
      return jsonResponse({
        message: 'Repair system ready',
        queue: [],
        price: '$89 flat rate'
      });

    case 'status':
      return jsonResponse({ service: 'NOIZYLAB', status: 'operational' });

    default:
      return jsonResponse({ error: 'Not found' }, 404);
  }
}

async function handleBooking(request, env) {
  try {
    const body = await request.json();
    const { email, name, phone, deviceType, issueDescription, preferredDate } = body;

    if (!email || !email.includes('@')) {
      return jsonResponse({ error: 'Valid email required' }, 400);
    }

    if (!name) {
      return jsonResponse({ error: 'Name required' }, 400);
    }

    // Generate booking code
    const bookingCode = generateBookingCode();

    // Create or get user
    let userId = null;
    try {
      const existingUser = await env.DB_MEMORY.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();

      if (existingUser) {
        userId = existingUser.id;
      } else {
        const result = await env.DB_MEMORY.prepare(`
          INSERT INTO users (email, name, source, metadata)
          VALUES (?, ?, 'lab', '{}')
        `).bind(email, name).run();
        userId = result.meta.last_row_id;
      }
    } catch (e) {
      console.error('User creation error:', e);
    }

    // Create booking
    try {
      await env.DB_MEMORY.prepare(`
        INSERT INTO lab_bookings (user_id, email, name, phone, device_type, issue_description, preferred_date, booking_code)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(userId, email, name, phone || null, deviceType || null, issueDescription || null, preferredDate || null, bookingCode).run();
    } catch (e) {
      console.error('Booking creation error:', e);
      return jsonResponse({ error: 'Failed to create booking' }, 500);
    }

    // Send confirmation email
    const emailContent = bookingConfirmationTemplate({
      name,
      email,
      bookingCode,
      deviceType,
      issueDescription,
      preferredDate,
      price: 89
    });

    const emailResult = await sendEmail({
      to: email,
      toName: name,
      subject: emailContent.subject,
      html: emailContent.html,
      text: emailContent.text
    });

    // Log the email
    await logEmail(env.DB_MEMORY, {
      userId,
      email,
      emailType: 'booking',
      subject: emailContent.subject,
      status: emailResult.success ? 'sent' : 'failed',
      metadata: { bookingCode }
    });

    return jsonResponse({
      success: true,
      message: 'Booking confirmed! Check your email for details.',
      bookingCode,
      email
    });

  } catch (e) {
    console.error('Booking error:', e);
    return jsonResponse({ error: 'Invalid request', details: e.message }, 400);
  }
}

async function handleBookingStatus(request, env) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');

  if (!code) {
    return jsonResponse({ error: 'Booking code required' }, 400);
  }

  try {
    const booking = await env.DB_MEMORY.prepare(`
      SELECT * FROM lab_bookings WHERE booking_code = ?
    `).bind(code).first();

    if (!booking) {
      return jsonResponse({ error: 'Booking not found' }, 404);
    }

    return jsonResponse({
      success: true,
      booking: {
        code: booking.booking_code,
        status: booking.status,
        deviceType: booking.device_type,
        price: booking.price,
        createdAt: booking.created_at
      }
    });
  } catch (e) {
    return jsonResponse({ error: 'Failed to fetch booking' }, 500);
  }
}

async function handleConfirmPage(request, env, url) {
  const token = url.searchParams.get('token');

  if (!token) {
    return new Response(renderConfirmErrorPage('No confirmation token provided'), {
      headers: { 'Content-Type': 'text/html' }
    });
  }

  try {
    const result = await handleEmailVerification(env.DB_MEMORY, token, {
      baseUrl: 'https://lab.noizy.ai'
    });

    if (!result.success) {
      return new Response(renderConfirmErrorPage(result.error), {
        headers: { 'Content-Type': 'text/html' }
      });
    }

    return new Response(renderConfirmSuccessPage(result.user), {
      headers: { 'Content-Type': 'text/html' }
    });
  } catch (e) {
    console.error('Confirm error:', e);
    return new Response(renderConfirmErrorPage('An error occurred. Please try again.'), {
      headers: { 'Content-Type': 'text/html' }
    });
  }
}

async function handleBookingPage(request, env, url) {
  const code = url.searchParams.get('code');

  if (!code) {
    return new Response(renderBookingLookupPage(), {
      headers: { 'Content-Type': 'text/html' }
    });
  }

  try {
    const booking = await env.DB_MEMORY.prepare(`
      SELECT * FROM lab_bookings WHERE booking_code = ?
    `).bind(code).first();

    if (!booking) {
      return new Response(renderBookingNotFoundPage(), {
        headers: { 'Content-Type': 'text/html' }
      });
    }

    return new Response(renderBookingStatusPage(booking), {
      headers: { 'Content-Type': 'text/html' }
    });
  } catch (e) {
    return new Response(renderBookingNotFoundPage(), {
      headers: { 'Content-Type': 'text/html' }
    });
  }
}

function renderConfirmSuccessPage(user) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Email Confirmed — NOIZYLAB</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #0d0d0d;
      color: #ffffff;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 2rem;
    }
    .container { max-width: 500px; }
    .icon { font-size: 5rem; margin-bottom: 1rem; }
    h1 { font-size: 2.5rem; color: #00ff88; margin-bottom: 1rem; }
    p { font-size: 1.2rem; opacity: 0.8; margin-bottom: 2rem; line-height: 1.6; }
    .btn {
      display: inline-block;
      background: #00ff88;
      color: #0d0d0d;
      padding: 1rem 2.5rem;
      font-size: 1.1rem;
      border-radius: 50px;
      text-decoration: none;
      font-weight: 600;
    }
    .btn:hover { background: #00cc6a; }
    .email { color: #00ff88; font-weight: 600; }
  </style>
</head>
<body>
  <div class="container">
    <div class="icon">✅</div>
    <h1>Email Confirmed!</h1>
    <p>Your email <span class="email">${user.email}</span> has been confirmed.</p>
    <p>You can now book repairs and track your service status.</p>
    <a href="/" class="btn">Book a Repair</a>
  </div>
</body>
</html>`;
}

function renderConfirmErrorPage(error) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Confirmation Error — NOIZYLAB</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #0d0d0d;
      color: #ffffff;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 2rem;
    }
    .container { max-width: 500px; }
    .icon { font-size: 5rem; margin-bottom: 1rem; }
    h1 { font-size: 2rem; color: #ff3366; margin-bottom: 1rem; }
    p { font-size: 1.1rem; opacity: 0.8; margin-bottom: 2rem; line-height: 1.6; }
    .btn {
      display: inline-block;
      background: #00ff88;
      color: #0d0d0d;
      padding: 1rem 2rem;
      font-size: 1rem;
      border-radius: 50px;
      text-decoration: none;
      font-weight: 600;
      margin: 0.5rem;
    }
    .btn-secondary {
      background: transparent;
      color: white;
      border: 2px solid rgba(255,255,255,0.3);
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="icon">⚠️</div>
    <h1>Confirmation Failed</h1>
    <p>${error}</p>
    <a href="/" class="btn">Go Home</a>
  </div>
</body>
</html>`;
}

function renderBookingLookupPage() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Track Your Repair — NOIZYLAB</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #0d0d0d;
      color: #ffffff;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 2rem;
    }
    .container { max-width: 500px; width: 100%; }
    .icon { font-size: 4rem; margin-bottom: 1rem; }
    h1 { font-size: 2rem; color: #00aaff; margin-bottom: 1rem; }
    p { font-size: 1.1rem; opacity: 0.8; margin-bottom: 2rem; }
    form { display: flex; gap: 1rem; flex-wrap: wrap; justify-content: center; }
    input {
      flex: 1;
      min-width: 200px;
      padding: 1rem 1.5rem;
      font-size: 1rem;
      border: 2px solid rgba(255,255,255,0.1);
      border-radius: 50px;
      background: rgba(0,0,0,0.5);
      color: white;
    }
    input:focus { outline: none; border-color: #00aaff; }
    .btn {
      background: #00aaff;
      color: #0d0d0d;
      padding: 1rem 2rem;
      font-size: 1rem;
      border-radius: 50px;
      border: none;
      cursor: pointer;
      font-weight: 600;
    }
    .btn:hover { background: #0088cc; }
  </style>
</head>
<body>
  <div class="container">
    <div class="icon">🔍</div>
    <h1>Track Your Repair</h1>
    <p>Enter your booking code to check the status</p>
    <form action="/booking" method="GET">
      <input type="text" name="code" placeholder="NOIZY-XXXXXX" required pattern="NOIZY-[A-Z0-9]{6}">
      <button type="submit" class="btn">Track</button>
    </form>
  </div>
</body>
</html>`;
}

function renderBookingNotFoundPage() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Booking Not Found — NOIZYLAB</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #0d0d0d;
      color: #ffffff;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 2rem;
    }
    .container { max-width: 500px; }
    .icon { font-size: 4rem; margin-bottom: 1rem; }
    h1 { font-size: 2rem; color: #ff3366; margin-bottom: 1rem; }
    p { font-size: 1.1rem; opacity: 0.8; margin-bottom: 2rem; }
    .btn {
      display: inline-block;
      background: #00aaff;
      color: #0d0d0d;
      padding: 1rem 2rem;
      font-size: 1rem;
      border-radius: 50px;
      text-decoration: none;
      font-weight: 600;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="icon">❌</div>
    <h1>Booking Not Found</h1>
    <p>We couldn't find a booking with that code. Please check and try again.</p>
    <a href="/booking" class="btn">Try Again</a>
  </div>
</body>
</html>`;
}

function renderBookingStatusPage(booking) {
  const statusColors = {
    pending: '#ffaa00',
    confirmed: '#00aaff',
    in_progress: '#8855ff',
    completed: '#00ff88',
    cancelled: '#ff3366'
  };

  const statusLabels = {
    pending: 'Pending Confirmation',
    confirmed: 'Confirmed',
    in_progress: 'In Progress',
    completed: 'Completed',
    cancelled: 'Cancelled'
  };

  const color = statusColors[booking.status] || '#00aaff';
  const label = statusLabels[booking.status] || booking.status;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Booking ${booking.booking_code} — NOIZYLAB</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #0d0d0d;
      color: #ffffff;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem;
    }
    .container { max-width: 500px; width: 100%; }
    .card {
      background: rgba(255,255,255,0.05);
      border-radius: 20px;
      padding: 2rem;
    }
    .header {
      text-align: center;
      margin-bottom: 2rem;
      padding-bottom: 1.5rem;
      border-bottom: 1px solid rgba(255,255,255,0.1);
    }
    .icon { font-size: 3rem; margin-bottom: 1rem; }
    .code { font-size: 1.5rem; color: #00aaff; font-weight: 900; }
    .status {
      display: inline-block;
      background: ${color}22;
      color: ${color};
      padding: 0.5rem 1rem;
      border-radius: 20px;
      font-size: 0.9rem;
      font-weight: 600;
      margin-top: 1rem;
    }
    .details { margin-bottom: 1.5rem; }
    .detail {
      display: flex;
      justify-content: space-between;
      padding: 0.75rem 0;
      border-bottom: 1px solid rgba(255,255,255,0.05);
    }
    .detail-label { color: #888; }
    .detail-value { font-weight: 600; }
    .price { color: #00ff88; font-size: 1.5rem; font-weight: 900; }
    .btn {
      display: block;
      text-align: center;
      background: #00aaff;
      color: #0d0d0d;
      padding: 1rem 2rem;
      font-size: 1rem;
      border-radius: 50px;
      text-decoration: none;
      font-weight: 600;
      margin-top: 1.5rem;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="card">
      <div class="header">
        <div class="icon">💻</div>
        <div class="code">${booking.booking_code}</div>
        <div class="status">${label}</div>
      </div>
      <div class="details">
        ${booking.device_type ? `<div class="detail"><span class="detail-label">Device</span><span class="detail-value">${booking.device_type}</span></div>` : ''}
        ${booking.issue_description ? `<div class="detail"><span class="detail-label">Issue</span><span class="detail-value">${booking.issue_description}</span></div>` : ''}
        <div class="detail"><span class="detail-label">Price</span><span class="detail-value price">$${booking.price}</span></div>
        <div class="detail"><span class="detail-label">Booked</span><span class="detail-value">${new Date(booking.created_at).toLocaleDateString()}</span></div>
      </div>
      <a href="/" class="btn">Back to NOIZYLAB</a>
    </div>
  </div>
</body>
</html>`;
}

function renderLabPage() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZYLAB — $89 CPU Repair Service</title>
  <meta name="description" content="Fast, fair, fixed. $89 flat rate CPU repair service. Same-day service. No hidden fees.">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }

    :root {
      --bg: #0d0d0d;
      --text: #ffffff;
      --accent: #00aaff;
      --accent2: #00ff88;
      --gray: #888;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      min-height: 100vh;
    }

    .hero {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 2rem;
      background:
        radial-gradient(circle at 30% 50%, rgba(0,170,255,0.1) 0%, transparent 50%),
        radial-gradient(circle at 70% 50%, rgba(0,255,136,0.1) 0%, transparent 50%);
    }

    .logo {
      font-size: 4rem;
      margin-bottom: 1rem;
    }

    h1 {
      font-size: 3.5rem;
      background: linear-gradient(135deg, var(--accent), var(--accent2));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      margin-bottom: 0.5rem;
    }

    .tagline {
      font-size: 1.5rem;
      color: var(--gray);
      margin-bottom: 2rem;
    }

    .price {
      font-size: 4rem;
      font-weight: 900;
      color: var(--accent2);
      margin-bottom: 0.5rem;
    }

    .price-note {
      color: var(--gray);
      margin-bottom: 3rem;
    }

    .features {
      display: flex;
      gap: 2rem;
      flex-wrap: wrap;
      justify-content: center;
      margin-bottom: 3rem;
    }

    .feature {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 1.1rem;
    }

    .feature-icon {
      font-size: 1.5rem;
    }

    /* Booking Form */
    .booking-section {
      background: rgba(255,255,255,0.03);
      border-radius: 30px;
      padding: 2.5rem;
      max-width: 500px;
      width: 100%;
    }

    .booking-section h2 {
      font-size: 1.8rem;
      margin-bottom: 1.5rem;
      color: var(--accent);
    }

    .form-group {
      margin-bottom: 1rem;
    }

    .form-group label {
      display: block;
      margin-bottom: 0.5rem;
      color: var(--gray);
      font-size: 0.9rem;
    }

    .form-group input,
    .form-group select,
    .form-group textarea {
      width: 100%;
      padding: 1rem;
      border-radius: 15px;
      border: 2px solid rgba(255,255,255,0.1);
      background: rgba(0,0,0,0.5);
      color: white;
      font-size: 1rem;
    }

    .form-group input:focus,
    .form-group select:focus,
    .form-group textarea:focus {
      outline: none;
      border-color: var(--accent);
    }

    .form-group textarea {
      min-height: 100px;
      resize: vertical;
    }

    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
    }

    .btn {
      width: 100%;
      padding: 1rem 2rem;
      font-size: 1.1rem;
      border: none;
      border-radius: 50px;
      cursor: pointer;
      font-weight: 600;
      transition: all 0.3s;
      margin-top: 1rem;
    }

    .btn-primary {
      background: var(--accent2);
      color: var(--bg);
    }

    .btn-primary:hover {
      transform: translateY(-2px);
      box-shadow: 0 10px 40px rgba(0,255,136,0.3);
    }

    .btn-primary:disabled {
      opacity: 0.5;
      cursor: not-allowed;
      transform: none;
    }

    #bookingMessage {
      margin-top: 1rem;
      padding: 1rem;
      border-radius: 10px;
      text-align: center;
      display: none;
    }

    #bookingMessage.success {
      display: block;
      background: rgba(0,255,136,0.1);
      color: #00ff88;
    }

    #bookingMessage.error {
      display: block;
      background: rgba(255,51,102,0.1);
      color: #ff3366;
    }

    .booking-code {
      font-size: 1.5rem;
      font-weight: 900;
      color: var(--accent);
    }

    /* Services */
    .services {
      padding: 5rem 2rem;
      max-width: 1000px;
      margin: 0 auto;
    }

    .services h2 {
      text-align: center;
      font-size: 2.5rem;
      margin-bottom: 3rem;
    }

    .services-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 1.5rem;
    }

    .service-card {
      background: rgba(255,255,255,0.03);
      border-radius: 20px;
      padding: 1.5rem;
      text-align: center;
    }

    .service-card .icon {
      font-size: 2.5rem;
      margin-bottom: 1rem;
    }

    .service-card h3 {
      font-size: 1.2rem;
      margin-bottom: 0.5rem;
    }

    .service-card p {
      color: var(--gray);
      font-size: 0.95rem;
    }

    /* Track Booking */
    .track-section {
      padding: 3rem 2rem;
      text-align: center;
      background: rgba(0,170,255,0.05);
    }

    .track-section a {
      color: var(--accent);
      text-decoration: none;
      font-size: 1.1rem;
    }

    .track-section a:hover {
      text-decoration: underline;
    }

    /* Footer */
    footer {
      padding: 3rem 2rem;
      text-align: center;
      border-top: 1px solid rgba(255,255,255,0.1);
    }

    footer p {
      color: var(--gray);
      margin-bottom: 0.5rem;
    }

    footer a {
      color: var(--accent);
      text-decoration: none;
    }

    .gorunfree {
      font-size: 1.5rem;
      font-weight: 900;
      background: linear-gradient(135deg, var(--accent), var(--accent2));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      margin-top: 1rem;
    }

    @media (max-width: 600px) {
      h1 { font-size: 2.5rem; }
      .price { font-size: 3rem; }
      .form-row { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <section class="hero">
    <div class="logo">💻</div>
    <h1>NOIZYLAB</h1>
    <p class="tagline">Fast. Fair. Fixed.</p>
    <div class="price">$89</div>
    <p class="price-note">Flat rate. No surprises. Ever.</p>

    <div class="features">
      <div class="feature"><span class="feature-icon">⚡</span> Same-Day Service</div>
      <div class="feature"><span class="feature-icon">🔧</span> Mac & PC</div>
      <div class="feature"><span class="feature-icon">🌐</span> Remote Available</div>
      <div class="feature"><span class="feature-icon">✅</span> No Hidden Fees</div>
    </div>

    <div class="booking-section" id="booking">
      <h2>Book Your Repair</h2>
      <form id="bookingForm">
        <div class="form-row">
          <div class="form-group">
            <label for="name">Name *</label>
            <input type="text" id="name" required placeholder="Your name">
          </div>
          <div class="form-group">
            <label for="email">Email *</label>
            <input type="email" id="email" required placeholder="your@email.com">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="phone">Phone</label>
            <input type="tel" id="phone" placeholder="(514) 555-1234">
          </div>
          <div class="form-group">
            <label for="deviceType">Device Type</label>
            <select id="deviceType">
              <option value="">Select...</option>
              <option value="mac-desktop">Mac Desktop</option>
              <option value="mac-laptop">MacBook</option>
              <option value="pc-desktop">PC Desktop</option>
              <option value="pc-laptop">PC Laptop</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label for="issue">Describe the Issue</label>
          <textarea id="issue" placeholder="What's wrong with your device?"></textarea>
        </div>
        <div class="form-group">
          <label for="preferredDate">Preferred Date</label>
          <input type="date" id="preferredDate">
        </div>
        <button type="submit" class="btn btn-primary" id="submitBtn">Book Now — $89</button>
      </form>
      <div id="bookingMessage"></div>
    </div>
  </section>

  <section class="services">
    <h2>What We Fix</h2>
    <div class="services-grid">
      <div class="service-card">
        <div class="icon">🐌</div>
        <h3>Slow Performance</h3>
        <p>Speed up your sluggish computer</p>
      </div>
      <div class="service-card">
        <div class="icon">🦠</div>
        <h3>Virus Removal</h3>
        <p>Clean malware and spyware</p>
      </div>
      <div class="service-card">
        <div class="icon">💾</div>
        <h3>Data Recovery</h3>
        <p>Recover lost files and photos</p>
      </div>
      <div class="service-card">
        <div class="icon">🔌</div>
        <h3>Hardware Issues</h3>
        <p>Fix screens, keyboards, ports</p>
      </div>
      <div class="service-card">
        <div class="icon">📶</div>
        <h3>Network Problems</h3>
        <p>WiFi and connectivity issues</p>
      </div>
      <div class="service-card">
        <div class="icon">💻</div>
        <h3>OS Reinstall</h3>
        <p>Fresh Windows or macOS install</p>
      </div>
    </div>
  </section>

  <section class="track-section">
    <p>Already have a booking?</p>
    <a href="/booking">Track your repair status →</a>
  </section>

  <footer>
    <p>Part of the <a href="https://noizy.ai">NOIZY.AI</a> Galaxy</p>
    <p>📍 Montreal, QC | 📧 help@noizy.ai</p>
    <div class="gorunfree">GORUNFREE</div>
  </footer>

  <script>
    const form = document.getElementById('bookingForm');
    const msg = document.getElementById('bookingMessage');
    const btn = document.getElementById('submitBtn');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const data = {
        name: document.getElementById('name').value,
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value || undefined,
        deviceType: document.getElementById('deviceType').value || undefined,
        issueDescription: document.getElementById('issue').value || undefined,
        preferredDate: document.getElementById('preferredDate').value || undefined
      };

      btn.disabled = true;
      btn.textContent = 'Booking...';
      msg.className = '';
      msg.textContent = '';

      try {
        const res = await fetch('/api/book', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        const result = await res.json();

        if (result.success) {
          msg.className = 'success';
          msg.innerHTML = \`
            <p>✅ Booking confirmed!</p>
            <p class="booking-code">\${result.bookingCode}</p>
            <p>Check your email for confirmation details.</p>
          \`;
          form.reset();
        } else {
          msg.className = 'error';
          msg.textContent = result.error || 'Booking failed. Please try again.';
        }
      } catch (err) {
        msg.className = 'error';
        msg.textContent = 'Error: ' + err.message;
      }

      btn.disabled = false;
      btn.textContent = 'Book Now — $89';
    });
  </script>
</body>
</html>`;
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'X-Powered-By': 'NOIZYLAB by NOIZY.AI'
    }
  });
}

/**
 * ═══════════════════════════════════════════════════════════════════
 *
 *   NOIZYLAB - CPU REPAIR SERVICE
 *
 *   "$89 Flat Rate. Fast. Fair. Fixed."
 *
 *   Features:
 *   - Apple Pay / Google Pay checkout via Stripe
 *   - Card payment fallback
 *   - Repair booking system
 *   - D1 database integration
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════
 */

import { createRepairPayment, getPaymentIntent, verifyWebhookSignature, PaymentError } from '../../packages/payments/stripe.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Health check
    if (url.pathname === '/health') {
      return jsonResponse({ status: 'NOIZYLAB ONLINE', service: 'cpu-repairs', gorunfree: true });
    }

    // API endpoints
    if (url.pathname.startsWith('/api/')) {
      return handleAPI(request, env, url);
    }

    // Landing page with Apple Pay checkout
    return new Response(renderLabPage(env), {
      headers: { 'Content-Type': 'text/html' }
    });
  }
};

/**
 * API Router
 */
async function handleAPI(request, env, url) {
  const path = url.pathname.replace('/api/', '');
  const method = request.method;

  // CORS headers for all API responses
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };

  // Handle preflight
  if (method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    switch (path) {
      case 'status':
        return jsonResponse({ service: 'NOIZYLAB', status: 'operational' }, 200, corsHeaders);

      case 'repairs':
        return jsonResponse({ message: 'Repair system ready', queue: [] }, 200, corsHeaders);

      case 'create-payment':
        if (method !== 'POST') {
          return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
        }
        return handleCreatePayment(request, env, corsHeaders);

      case 'payment-status':
        if (method !== 'GET') {
          return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
        }
        return handlePaymentStatus(url, env, corsHeaders);

      case 'webhook':
        if (method !== 'POST') {
          return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
        }
        return handleWebhook(request, env);

      case 'book':
        if (method !== 'POST') {
          return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
        }
        return handleBooking(request, env, corsHeaders);

      case 'config':
        // Return publishable key for client-side Stripe initialization
        return jsonResponse({
          publishableKey: env.STRIPE_PUBLISHABLE_KEY || 'pk_test_placeholder',
          country: 'CA',
          currency: 'cad',
          amount: 8900,
          label: 'NOIZYLAB Repair',
        }, 200, corsHeaders);

      default:
        return jsonResponse({ error: 'Not found' }, 404, corsHeaders);
    }
  } catch (error) {
    console.error('API Error:', error);
    return jsonResponse({
      error: error.message || 'Internal server error',
      code: error.code || 'internal_error'
    }, error instanceof PaymentError ? 400 : 500, corsHeaders);
  }
}

/**
 * Create Stripe Payment Intent for Apple Pay / Card
 */
async function handleCreatePayment(request, env, corsHeaders) {
  const body = await request.json();
  const { email, name, device, issue } = body;

  if (!email || !name || !device) {
    return jsonResponse({
      error: 'Missing required fields: email, name, device'
    }, 400, corsHeaders);
  }

  const secretKey = env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    return jsonResponse({
      error: 'Payment system not configured'
    }, 503, corsHeaders);
  }

  const paymentIntent = await createRepairPayment(secretKey, {
    customerEmail: email,
    customerName: name,
    deviceType: device,
    issueDescription: issue,
  });

  // Store booking in KV for tracking (payment pending)
  if (env.KV_SESSIONS) {
    await env.KV_SESSIONS.put(
      `booking:${paymentIntent.id}`,
      JSON.stringify({
        email,
        name,
        device,
        issue,
        status: 'payment_pending',
        created: new Date().toISOString(),
      }),
      { expirationTtl: 86400 } // 24 hours
    );
  }

  return jsonResponse({
    clientSecret: paymentIntent.client_secret,
    paymentIntentId: paymentIntent.id,
    amount: paymentIntent.amount,
    currency: paymentIntent.currency,
  }, 200, corsHeaders);
}

/**
 * Check payment status
 */
async function handlePaymentStatus(url, env, corsHeaders) {
  const paymentIntentId = url.searchParams.get('payment_intent');

  if (!paymentIntentId) {
    return jsonResponse({ error: 'Missing payment_intent parameter' }, 400, corsHeaders);
  }

  const secretKey = env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    return jsonResponse({ error: 'Payment system not configured' }, 503, corsHeaders);
  }

  const paymentIntent = await getPaymentIntent(secretKey, paymentIntentId);

  return jsonResponse({
    id: paymentIntent.id,
    status: paymentIntent.status,
    amount: paymentIntent.amount,
    currency: paymentIntent.currency,
  }, 200, corsHeaders);
}

/**
 * Handle Stripe Webhooks
 */
async function handleWebhook(request, env) {
  const signature = request.headers.get('stripe-signature');
  const body = await request.text();

  if (!signature || !env.STRIPE_WEBHOOK_SECRET) {
    return jsonResponse({ error: 'Webhook not configured' }, 400);
  }

  try {
    const event = await verifyWebhookSignature(body, signature, env.STRIPE_WEBHOOK_SECRET);

    switch (event.type) {
      case 'payment_intent.succeeded':
        await handlePaymentSuccess(event.data.object, env);
        break;

      case 'payment_intent.payment_failed':
        await handlePaymentFailed(event.data.object, env);
        break;
    }

    return jsonResponse({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return jsonResponse({ error: error.message }, 400);
  }
}

/**
 * Handle successful payment - create repair booking
 */
async function handlePaymentSuccess(paymentIntent, env) {
  const bookingKey = `booking:${paymentIntent.id}`;

  // Get booking data from KV
  let booking = null;
  if (env.KV_SESSIONS) {
    const data = await env.KV_SESSIONS.get(bookingKey);
    if (data) {
      booking = JSON.parse(data);
    }
  }

  // Save to D1 database
  if (env.DB_REPAIRS) {
    await env.DB_REPAIRS.prepare(`
      INSERT INTO repairs (
        id, payment_intent_id, customer_email, customer_name,
        device_type, issue_description, amount_cents, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      crypto.randomUUID(),
      paymentIntent.id,
      booking?.email || paymentIntent.receipt_email,
      booking?.name || paymentIntent.metadata?.customer_name,
      booking?.device || paymentIntent.metadata?.device_type,
      booking?.issue || paymentIntent.metadata?.issue,
      paymentIntent.amount,
      'confirmed',
      new Date().toISOString()
    ).run();
  }

  // Update KV booking status
  if (env.KV_SESSIONS && booking) {
    await env.KV_SESSIONS.put(bookingKey, JSON.stringify({
      ...booking,
      status: 'confirmed',
      paid_at: new Date().toISOString(),
    }), { expirationTtl: 604800 }); // 7 days
  }

  console.log(`Payment successful: ${paymentIntent.id}`);
}

/**
 * Handle failed payment
 */
async function handlePaymentFailed(paymentIntent, env) {
  const bookingKey = `booking:${paymentIntent.id}`;

  if (env.KV_SESSIONS) {
    const data = await env.KV_SESSIONS.get(bookingKey);
    if (data) {
      const booking = JSON.parse(data);
      await env.KV_SESSIONS.put(bookingKey, JSON.stringify({
        ...booking,
        status: 'payment_failed',
        failed_at: new Date().toISOString(),
      }), { expirationTtl: 86400 });
    }
  }

  console.log(`Payment failed: ${paymentIntent.id}`);
}

/**
 * Handle repair booking (legacy endpoint)
 */
async function handleBooking(request, env, corsHeaders) {
  const body = await request.json();

  return jsonResponse({
    message: 'Please use /api/create-payment to book a repair',
    redirect: '/api/create-payment'
  }, 200, corsHeaders);
}

/**
 * JSON Response Helper
 */
function jsonResponse(data, status = 200, additionalHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'X-Noizy-Empire': 'GORUNFREE',
      ...additionalHeaders
    }
  });
}

/**
 * NOIZYLAB Landing Page with Apple Pay Checkout
 */
function renderLabPage(env) {
  const stripePublishableKey = env?.STRIPE_PUBLISHABLE_KEY || 'pk_test_placeholder';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZYLAB - $89 CPU Repair Service</title>
  <meta name="description" content="Fast, fair CPU repairs. $89 flat rate. Mac & PC. Same-day service available. Apple Pay accepted.">

  <!-- Stripe.js for Apple Pay -->
  <script src="https://js.stripe.com/v3/"></script>

  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }

    :root {
      --bg: #0d0d0d;
      --bg-card: #1a1a1a;
      --accent: #00ff88;
      --accent-dark: #00cc6a;
      --text: #ffffff;
      --text-muted: rgba(255,255,255,0.7);
      --border: rgba(255,255,255,0.1);
      --error: #ff4444;
      --success: #00ff88;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, var(--bg) 0%, #1a1a1a 50%, #2d2d2d 100%);
      color: var(--text);
      min-height: 100vh;
    }

    /* HEADER */
    header {
      text-align: center;
      padding: 3rem 2rem 2rem;
    }

    .logo { font-size: 4rem; margin-bottom: 0.5rem; }

    h1 {
      font-size: 3rem;
      margin-bottom: 0.5rem;
      background: linear-gradient(90deg, var(--accent), var(--accent-dark));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }

    .tagline {
      font-size: 1.3rem;
      color: var(--text-muted);
      margin-bottom: 1rem;
    }

    .price {
      font-size: 3.5rem;
      color: var(--accent);
      font-weight: bold;
    }

    /* FEATURES */
    .features {
      display: flex;
      justify-content: center;
      gap: 2rem;
      flex-wrap: wrap;
      padding: 2rem;
      max-width: 800px;
      margin: 0 auto;
    }

    .feature {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 1.1rem;
    }

    .feature::before {
      content: '✓';
      color: var(--accent);
      font-weight: bold;
    }

    /* CHECKOUT SECTION */
    .checkout-container {
      max-width: 500px;
      margin: 0 auto;
      padding: 2rem;
    }

    .checkout-card {
      background: var(--bg-card);
      border-radius: 20px;
      padding: 2rem;
      border: 1px solid var(--border);
    }

    .checkout-card h2 {
      text-align: center;
      margin-bottom: 1.5rem;
      font-size: 1.5rem;
    }

    /* FORM */
    .form-group {
      margin-bottom: 1.2rem;
    }

    .form-group label {
      display: block;
      margin-bottom: 0.5rem;
      font-size: 0.9rem;
      color: var(--text-muted);
    }

    .form-group input,
    .form-group select,
    .form-group textarea {
      width: 100%;
      padding: 0.8rem 1rem;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: rgba(255,255,255,0.05);
      color: var(--text);
      font-size: 1rem;
      transition: border-color 0.3s;
    }

    .form-group input:focus,
    .form-group select:focus,
    .form-group textarea:focus {
      outline: none;
      border-color: var(--accent);
    }

    .form-group textarea {
      min-height: 80px;
      resize: vertical;
    }

    /* PAYMENT BUTTONS */
    .payment-section {
      margin-top: 1.5rem;
    }

    .payment-section h3 {
      text-align: center;
      font-size: 1rem;
      color: var(--text-muted);
      margin-bottom: 1rem;
    }

    /* Apple Pay / Payment Request Button */
    #payment-request-button {
      margin-bottom: 1rem;
    }

    .divider {
      display: flex;
      align-items: center;
      margin: 1.5rem 0;
      color: var(--text-muted);
      font-size: 0.9rem;
    }

    .divider::before,
    .divider::after {
      content: '';
      flex: 1;
      height: 1px;
      background: var(--border);
    }

    .divider span {
      padding: 0 1rem;
    }

    /* Card Element */
    #card-element {
      padding: 1rem;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: rgba(255,255,255,0.05);
    }

    #card-errors {
      color: var(--error);
      font-size: 0.85rem;
      margin-top: 0.5rem;
      min-height: 1.2rem;
    }

    /* Submit Button */
    .btn-pay {
      width: 100%;
      padding: 1rem;
      margin-top: 1rem;
      border: none;
      border-radius: 10px;
      background: var(--accent);
      color: var(--bg);
      font-size: 1.1rem;
      font-weight: bold;
      cursor: pointer;
      transition: all 0.3s;
    }

    .btn-pay:hover:not(:disabled) {
      background: var(--accent-dark);
      transform: translateY(-2px);
    }

    .btn-pay:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    /* SUCCESS/ERROR STATES */
    .message {
      text-align: center;
      padding: 1rem;
      border-radius: 10px;
      margin-bottom: 1rem;
      display: none;
    }

    .message.success {
      background: rgba(0,255,136,0.1);
      border: 1px solid var(--success);
      color: var(--success);
    }

    .message.error {
      background: rgba(255,68,68,0.1);
      border: 1px solid var(--error);
      color: var(--error);
    }

    .message.show { display: block; }

    /* SUCCESS SCREEN */
    .success-screen {
      display: none;
      text-align: center;
      padding: 2rem;
    }

    .success-screen.show {
      display: block;
    }

    .success-screen .icon {
      font-size: 4rem;
      margin-bottom: 1rem;
    }

    .success-screen h2 {
      color: var(--accent);
      margin-bottom: 1rem;
    }

    .success-screen p {
      color: var(--text-muted);
      margin-bottom: 0.5rem;
    }

    /* SPINNER */
    .spinner {
      display: inline-block;
      width: 20px;
      height: 20px;
      border: 2px solid rgba(0,0,0,0.3);
      border-top-color: var(--bg);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
      margin-right: 0.5rem;
      vertical-align: middle;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    /* FOOTER */
    footer {
      text-align: center;
      padding: 3rem 2rem;
      color: var(--text-muted);
      font-size: 0.9rem;
    }

    footer a {
      color: var(--accent);
      text-decoration: none;
    }

    .payment-badges {
      display: flex;
      justify-content: center;
      gap: 1rem;
      margin-top: 1rem;
      opacity: 0.7;
    }

    .payment-badges img {
      height: 30px;
    }

    /* RESPONSIVE */
    @media (max-width: 600px) {
      h1 { font-size: 2.2rem; }
      .price { font-size: 2.5rem; }
      .features { gap: 1rem; }
      .checkout-container { padding: 1rem; }
      .checkout-card { padding: 1.5rem; }
    }
  </style>
</head>
<body>
  <header>
    <div class="logo">💻</div>
    <h1>NOIZYLAB</h1>
    <p class="tagline">Fast. Fair. Fixed.</p>
    <p class="price">$89 Flat Rate</p>
  </header>

  <section class="features">
    <span class="feature">Mac & PC Repairs</span>
    <span class="feature">Remote Diagnostics</span>
    <span class="feature">Same-Day Service</span>
    <span class="feature">No Hidden Fees</span>
  </section>

  <section class="checkout-container">
    <div class="checkout-card">
      <h2>Book Your Repair</h2>

      <div id="message" class="message"></div>

      <form id="checkout-form">
        <div class="form-group">
          <label for="name">Your Name</label>
          <input type="text" id="name" name="name" required placeholder="John Doe">
        </div>

        <div class="form-group">
          <label for="email">Email Address</label>
          <input type="email" id="email" name="email" required placeholder="you@example.com">
        </div>

        <div class="form-group">
          <label for="device">Device Type</label>
          <select id="device" name="device" required>
            <option value="">Select your device...</option>
            <option value="MacBook Pro">MacBook Pro</option>
            <option value="MacBook Air">MacBook Air</option>
            <option value="iMac">iMac</option>
            <option value="Mac Mini">Mac Mini</option>
            <option value="Mac Studio">Mac Studio</option>
            <option value="Windows Laptop">Windows Laptop</option>
            <option value="Windows Desktop">Windows Desktop</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div class="form-group">
          <label for="issue">What's the issue?</label>
          <textarea id="issue" name="issue" placeholder="Describe what's happening with your device..."></textarea>
        </div>

        <div class="payment-section">
          <h3>Payment Method</h3>

          <!-- Apple Pay / Google Pay Button -->
          <div id="payment-request-button"></div>

          <div class="divider" id="card-divider" style="display: none;">
            <span>or pay with card</span>
          </div>

          <!-- Card Element -->
          <div id="card-element"></div>
          <div id="card-errors" role="alert"></div>

          <button type="submit" class="btn-pay" id="submit-button">
            <span id="button-text">Pay $89.00 CAD</span>
          </button>
        </div>
      </form>

      <div class="success-screen" id="success-screen">
        <div class="icon">✅</div>
        <h2>Booking Confirmed!</h2>
        <p>Your repair has been booked successfully.</p>
        <p>We'll contact you at <strong id="confirm-email"></strong></p>
        <p>within 24 hours to schedule your appointment.</p>
        <p style="margin-top: 1rem; color: var(--accent);">Thank you for choosing NOIZYLAB!</p>
      </div>
    </div>

    <div class="payment-badges">
      <span>🍎 Apple Pay</span>
      <span>💳 Visa</span>
      <span>💳 Mastercard</span>
      <span>💳 Amex</span>
    </div>
  </section>

  <footer>
    <p>📍 Montreal, QC | <a href="mailto:help@noizy.ai">help@noizy.ai</a></p>
    <p style="margin-top: 1rem;">Part of the <a href="https://noizy.ai">NOIZY.AI</a> Galaxy</p>
    <p style="margin-top: 0.5rem; opacity: 0.5;">GORUNFREE</p>
  </footer>

  <script>
    // Initialize Stripe
    const stripe = Stripe('${stripePublishableKey}');
    const elements = stripe.elements();

    // Form elements
    const form = document.getElementById('checkout-form');
    const submitButton = document.getElementById('submit-button');
    const buttonText = document.getElementById('button-text');
    const messageEl = document.getElementById('message');
    const successScreen = document.getElementById('success-screen');
    const cardDivider = document.getElementById('card-divider');

    // Create Card Element
    const cardElement = elements.create('card', {
      style: {
        base: {
          color: '#ffffff',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          fontSize: '16px',
          '::placeholder': { color: 'rgba(255,255,255,0.5)' }
        },
        invalid: { color: '#ff4444' }
      }
    });
    cardElement.mount('#card-element');

    // Handle card errors
    cardElement.on('change', (event) => {
      const errorEl = document.getElementById('card-errors');
      errorEl.textContent = event.error ? event.error.message : '';
    });

    // Payment Request (Apple Pay / Google Pay)
    const paymentRequest = stripe.paymentRequest({
      country: 'CA',
      currency: 'cad',
      total: {
        label: 'NOIZYLAB Repair',
        amount: 8900, // $89.00
      },
      requestPayerName: true,
      requestPayerEmail: true,
    });

    const prButton = elements.create('paymentRequestButton', {
      paymentRequest,
      style: {
        paymentRequestButton: {
          type: 'default',
          theme: 'dark',
          height: '48px',
        },
      },
    });

    // Check if Apple Pay / Google Pay is available
    paymentRequest.canMakePayment().then((result) => {
      if (result) {
        prButton.mount('#payment-request-button');
        cardDivider.style.display = 'flex';
      }
    });

    // Handle Apple Pay / Google Pay payment
    paymentRequest.on('paymentmethod', async (ev) => {
      const name = document.getElementById('name').value || ev.payerName;
      const email = document.getElementById('email').value || ev.payerEmail;
      const device = document.getElementById('device').value || 'Not specified';
      const issue = document.getElementById('issue').value;

      try {
        // Create payment intent on server
        const response = await fetch('/api/create-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, device, issue }),
        });

        const { clientSecret, error: serverError } = await response.json();

        if (serverError) {
          ev.complete('fail');
          showMessage(serverError, 'error');
          return;
        }

        // Confirm the payment
        const { error, paymentIntent } = await stripe.confirmCardPayment(
          clientSecret,
          { payment_method: ev.paymentMethod.id },
          { handleActions: false }
        );

        if (error) {
          ev.complete('fail');
          showMessage(error.message, 'error');
        } else if (paymentIntent.status === 'succeeded') {
          ev.complete('success');
          showSuccess(email);
        } else if (paymentIntent.status === 'requires_action') {
          ev.complete('success');
          const { error: confirmError } = await stripe.confirmCardPayment(clientSecret);
          if (confirmError) {
            showMessage(confirmError.message, 'error');
          } else {
            showSuccess(email);
          }
        }
      } catch (err) {
        ev.complete('fail');
        showMessage('Payment failed. Please try again.', 'error');
      }
    });

    // Handle form submission (card payment)
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const name = document.getElementById('name').value;
      const email = document.getElementById('email').value;
      const device = document.getElementById('device').value;
      const issue = document.getElementById('issue').value;

      if (!name || !email || !device) {
        showMessage('Please fill in all required fields.', 'error');
        return;
      }

      setLoading(true);

      try {
        // Create payment intent
        const response = await fetch('/api/create-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, device, issue }),
        });

        const data = await response.json();

        if (data.error) {
          throw new Error(data.error);
        }

        // Confirm card payment
        const { error, paymentIntent } = await stripe.confirmCardPayment(data.clientSecret, {
          payment_method: {
            card: cardElement,
            billing_details: { name, email },
          },
        });

        if (error) {
          throw new Error(error.message);
        }

        if (paymentIntent.status === 'succeeded') {
          showSuccess(email);
        }
      } catch (err) {
        showMessage(err.message || 'Payment failed. Please try again.', 'error');
      } finally {
        setLoading(false);
      }
    });

    function setLoading(isLoading) {
      submitButton.disabled = isLoading;
      buttonText.innerHTML = isLoading
        ? '<span class="spinner"></span>Processing...'
        : 'Pay $89.00 CAD';
    }

    function showMessage(text, type) {
      messageEl.textContent = text;
      messageEl.className = 'message ' + type + ' show';
      setTimeout(() => { messageEl.classList.remove('show'); }, 5000);
    }

    function showSuccess(email) {
      form.style.display = 'none';
      document.getElementById('confirm-email').textContent = email;
      successScreen.classList.add('show');
    }
  </script>
</body>
</html>`;
}

/**
 * ═══════════════════════════════════════════════════════════════════
 *
 *   NOIZYVOX — The Voice AI Guild
 *   "Your Voice. Your Rules. Your Future."
 *
 *   75/25 Revenue Split — Artists First
 *
 *   Part of HEAVEN — The NOIZY.AI Galaxy
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════
 */

import { handleSignup, handleEmailVerification } from '../../packages/email/index.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    // Health check
    if (path === '/health') {
      return jsonResponse({
        service: 'NOIZYVOX',
        status: 'operational',
        tagline: 'Your Voice. Your Rules. Your Future.',
        split: '75/25 - Artists First',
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

    // Main landing page
    return new Response(renderVoxPage(), {
      headers: { 'Content-Type': 'text/html' }
    });
  }
};

async function handleAPI(request, env, path) {
  const route = path.replace('/api/', '');

  switch (route) {
    case 'artists':
      return jsonResponse({
        message: 'Artist catalog',
        artists: [],
        note: 'Connect D1 for live data'
      });

    case 'join':
      if (request.method === 'POST') {
        try {
          const body = await request.json();
          const { email, name } = body;

          if (!email || !email.includes('@')) {
            return jsonResponse({ error: 'Valid email required' }, 400);
          }

          // Use the email service to handle signup
          const result = await handleSignup(env.DB_MEMORY, {
            email,
            name: name || null,
            source: 'vox',
            baseUrl: 'https://vox.noizy.ai'
          });

          if (!result.success) {
            return jsonResponse({
              success: false,
              error: result.error
            }, 400);
          }

          return jsonResponse({
            success: true,
            message: result.message || 'Welcome to the guild! Check your email to confirm.',
            email: email
          });
        } catch (e) {
          console.error('Join error:', e);
          return jsonResponse({ error: 'Invalid request', details: e.message }, 400);
        }
      }
      return jsonResponse({ error: 'POST required' }, 405);

    case 'voices':
      return jsonResponse({
        voices: [],
        categories: ['narration', 'character', 'commercial', 'audiobook'],
        note: 'Voice catalog coming soon'
      });

    case 'status':
      return jsonResponse({ service: 'NOIZYVOX', status: 'operational' });

    case 'resend':
      if (request.method === 'POST') {
        try {
          const body = await request.json();
          const { email } = body;

          if (!email || !email.includes('@')) {
            return jsonResponse({ error: 'Valid email required' }, 400);
          }

          const result = await handleSignup(env.DB_MEMORY, {
            email,
            source: 'vox',
            baseUrl: 'https://vox.noizy.ai'
          });

          return jsonResponse({
            success: true,
            message: 'If this email exists, a new confirmation link has been sent.'
          });
        } catch (e) {
          return jsonResponse({ error: 'Invalid request' }, 400);
        }
      }
      return jsonResponse({ error: 'POST required' }, 405);

    default:
      return jsonResponse({ error: 'Not found' }, 404);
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
      baseUrl: 'https://vox.noizy.ai'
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

function renderConfirmSuccessPage(user) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Email Confirmed — NOIZYVOX</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #0a0a12;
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
      background: #ff3366;
      color: white;
      padding: 1rem 2.5rem;
      font-size: 1.1rem;
      border-radius: 50px;
      text-decoration: none;
      font-weight: 600;
    }
    .btn:hover { background: #ff4477; }
    .email { color: #ff3366; font-weight: 600; }
  </style>
</head>
<body>
  <div class="container">
    <div class="icon">✅</div>
    <h1>You're In!</h1>
    <p>Welcome to the Voice AI Guild${user.name ? `, ${user.name}` : ''}!</p>
    <p>Your email <span class="email">${user.email}</span> has been confirmed.</p>
    <p>You're now part of the world's first artist-owned voice AI guild. 75/25 revenue split — artists first!</p>
    <a href="/" class="btn">Go to NOIZYVOX</a>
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
  <title>Confirmation Error — NOIZYVOX</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #0a0a12;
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
      background: #ff3366;
      color: white;
      padding: 1rem 2rem;
      font-size: 1rem;
      border-radius: 50px;
      text-decoration: none;
      font-weight: 600;
      margin: 0.5rem;
    }
    .btn-secondary {
      background: transparent;
      border: 2px solid rgba(255,255,255,0.3);
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="icon">⚠️</div>
    <h1>Confirmation Failed</h1>
    <p>${error}</p>
    <p>The link may have expired or already been used.</p>
    <a href="/#join" class="btn">Try Again</a>
    <a href="/" class="btn btn-secondary">Go Home</a>
  </div>
</body>
</html>`;
}

function renderVoxPage() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZYVOX — The Voice AI Guild</title>
  <meta name="description" content="The world's first artist-owned voice AI guild. 75/25 revenue split. Your voice, your rules, your future.">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }

    :root {
      --bg: #0a0a12;
      --text: #ffffff;
      --accent: #ff3366;
      --accent2: #ff6b6b;
      --gold: #ffd700;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      min-height: 100vh;
      overflow-x: hidden;
    }

    /* Animated background */
    .bg-animation {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      background:
        radial-gradient(circle at 20% 30%, rgba(255,51,102,0.15) 0%, transparent 50%),
        radial-gradient(circle at 80% 70%, rgba(255,107,107,0.1) 0%, transparent 50%);
    }

    /* Sound waves animation */
    .sound-waves {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 600px;
      height: 600px;
      pointer-events: none;
      opacity: 0.1;
    }

    .wave {
      position: absolute;
      border: 2px solid var(--accent);
      border-radius: 50%;
      animation: wave 3s ease-out infinite;
    }

    .wave:nth-child(1) { width: 200px; height: 200px; top: 200px; left: 200px; animation-delay: 0s; }
    .wave:nth-child(2) { width: 300px; height: 300px; top: 150px; left: 150px; animation-delay: 0.5s; }
    .wave:nth-child(3) { width: 400px; height: 400px; top: 100px; left: 100px; animation-delay: 1s; }
    .wave:nth-child(4) { width: 500px; height: 500px; top: 50px; left: 50px; animation-delay: 1.5s; }

    @keyframes wave {
      0% { opacity: 1; transform: scale(1); }
      100% { opacity: 0; transform: scale(1.5); }
    }

    .container {
      position: relative;
      z-index: 1;
      max-width: 1200px;
      margin: 0 auto;
      padding: 2rem;
    }

    /* Hero */
    .hero {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
    }

    .logo {
      font-size: 5rem;
      font-weight: 900;
      letter-spacing: -0.05em;
      background: linear-gradient(135deg, var(--accent), var(--accent2));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      margin-bottom: 1rem;
    }

    .tagline {
      font-size: 1.8rem;
      opacity: 0.9;
      margin-bottom: 2rem;
    }

    .split-badge {
      display: inline-block;
      background: linear-gradient(135deg, var(--gold), #ffaa00);
      color: #000;
      padding: 1rem 2rem;
      border-radius: 50px;
      font-size: 1.5rem;
      font-weight: 900;
      margin-bottom: 2rem;
    }

    .subtitle {
      font-size: 1.2rem;
      opacity: 0.7;
      max-width: 600px;
      margin-bottom: 3rem;
    }

    .cta-buttons {
      display: flex;
      gap: 1rem;
      flex-wrap: wrap;
      justify-content: center;
    }

    .btn {
      padding: 1rem 2.5rem;
      font-size: 1.1rem;
      border: none;
      border-radius: 50px;
      cursor: pointer;
      font-weight: 600;
      text-decoration: none;
      transition: all 0.3s;
    }

    .btn-primary {
      background: var(--accent);
      color: white;
    }

    .btn-primary:hover {
      transform: translateY(-3px);
      box-shadow: 0 10px 40px rgba(255,51,102,0.4);
    }

    .btn-secondary {
      background: transparent;
      color: white;
      border: 2px solid rgba(255,255,255,0.3);
    }

    .btn-secondary:hover {
      border-color: var(--accent);
      color: var(--accent);
    }

    /* Features */
    .features {
      padding: 5rem 0;
    }

    .features h2 {
      text-align: center;
      font-size: 2.5rem;
      margin-bottom: 3rem;
    }

    .features-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 2rem;
    }

    .feature {
      background: rgba(255,255,255,0.03);
      border-radius: 20px;
      padding: 2rem;
      text-align: center;
      border: 1px solid rgba(255,255,255,0.05);
    }

    .feature-icon {
      font-size: 3rem;
      margin-bottom: 1rem;
    }

    .feature h3 {
      font-size: 1.3rem;
      margin-bottom: 0.5rem;
      color: var(--accent);
    }

    .feature p {
      opacity: 0.7;
    }

    /* How it works */
    .how-it-works {
      padding: 5rem 0;
      text-align: center;
    }

    .how-it-works h2 {
      font-size: 2.5rem;
      margin-bottom: 3rem;
    }

    .steps {
      display: flex;
      justify-content: center;
      gap: 2rem;
      flex-wrap: wrap;
    }

    .step {
      background: rgba(255,51,102,0.1);
      border-radius: 20px;
      padding: 2rem;
      width: 250px;
    }

    .step-number {
      font-size: 3rem;
      font-weight: 900;
      color: var(--accent);
      margin-bottom: 1rem;
    }

    .step h3 {
      margin-bottom: 0.5rem;
    }

    /* Join form */
    .join {
      padding: 5rem 0;
      text-align: center;
    }

    .join h2 {
      font-size: 2.5rem;
      margin-bottom: 1rem;
    }

    .join > p {
      opacity: 0.7;
      margin-bottom: 2rem;
    }

    .join-form {
      display: flex;
      gap: 1rem;
      justify-content: center;
      flex-wrap: wrap;
      max-width: 600px;
      margin: 0 auto;
    }

    .join-form input {
      flex: 1;
      min-width: 200px;
      padding: 1rem 1.5rem;
      border-radius: 50px;
      border: 2px solid rgba(255,255,255,0.1);
      background: rgba(0,0,0,0.3);
      color: white;
      font-size: 1rem;
    }

    .join-form input:focus {
      outline: none;
      border-color: var(--accent);
    }

    .join-form input::placeholder {
      color: rgba(255,255,255,0.5);
    }

    #joinMessage {
      margin-top: 1rem;
      font-size: 1.1rem;
    }

    #joinMessage.success { color: #00ff88; }
    #joinMessage.error { color: #ff3366; }

    /* Email confirmation notice */
    .email-notice {
      background: rgba(0,255,136,0.1);
      border: 1px solid rgba(0,255,136,0.3);
      border-radius: 15px;
      padding: 1rem 2rem;
      margin-top: 2rem;
      display: none;
    }

    .email-notice.show { display: block; }

    .email-notice p {
      color: #00ff88;
      font-size: 0.95rem;
    }

    /* Footer */
    footer {
      padding: 3rem 2rem;
      text-align: center;
      border-top: 1px solid rgba(255,255,255,0.1);
    }

    footer p {
      opacity: 0.5;
      margin-bottom: 0.5rem;
    }

    footer a {
      color: var(--accent);
      text-decoration: none;
    }

    .gorunfree {
      font-size: 1.5rem;
      font-weight: 900;
      background: linear-gradient(135deg, var(--accent), var(--gold));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      margin-top: 1rem;
    }

    @media (max-width: 600px) {
      .logo { font-size: 3rem; }
      .tagline { font-size: 1.3rem; }
      .split-badge { font-size: 1.2rem; padding: 0.8rem 1.5rem; }
    }
  </style>
</head>
<body>
  <div class="bg-animation"></div>

  <div class="sound-waves">
    <div class="wave"></div>
    <div class="wave"></div>
    <div class="wave"></div>
    <div class="wave"></div>
  </div>

  <div class="container">
    <!-- Hero -->
    <section class="hero">
      <h1 class="logo">🎤 NOIZYVOX</h1>
      <p class="tagline">The Voice AI Guild</p>
      <div class="split-badge">75/25 — Artists First</div>
      <p class="subtitle">The world's first artist-owned voice AI guild. Your voice, your rules, your future. Every use pays you.</p>
      <div class="cta-buttons">
        <a href="#join" class="btn btn-primary">Join the Guild</a>
        <a href="#how" class="btn btn-secondary">How It Works</a>
      </div>
    </section>

    <!-- Features -->
    <section class="features">
      <h2>Why NOIZYVOX?</h2>
      <div class="features-grid">
        <div class="feature">
          <div class="feature-icon">💰</div>
          <h3>75% to Artists</h3>
          <p>Industry-leading revenue split. You keep the majority of every use.</p>
        </div>
        <div class="feature">
          <div class="feature-icon">🔐</div>
          <h3>You Own Your Voice</h3>
          <p>Your voice data stays yours. Opt out anytime. Full control.</p>
        </div>
        <div class="feature">
          <div class="feature-icon">🌍</div>
          <h3>Global Reach</h3>
          <p>Your voice in apps, games, audiobooks, assistants worldwide.</p>
        </div>
        <div class="feature">
          <div class="feature-icon">📊</div>
          <h3>Transparent Tracking</h3>
          <p>Real-time dashboard shows every use and every penny earned.</p>
        </div>
        <div class="feature">
          <div class="feature-icon">🎭</div>
          <h3>Creative Control</h3>
          <p>Approve uses. Block categories. Your boundaries, respected.</p>
        </div>
        <div class="feature">
          <div class="feature-icon">🐟</div>
          <h3>Backed by Pros</h3>
          <p>40 years of Fish Music Inc. expertise behind the tech.</p>
        </div>
      </div>
    </section>

    <!-- How it works -->
    <section class="how-it-works" id="how">
      <h2>How It Works</h2>
      <div class="steps">
        <div class="step">
          <div class="step-number">1</div>
          <h3>Join</h3>
          <p>Sign up and confirm your email</p>
        </div>
        <div class="step">
          <div class="step-number">2</div>
          <h3>Record</h3>
          <p>Submit your voice samples for AI training</p>
        </div>
        <div class="step">
          <div class="step-number">3</div>
          <h3>Approve</h3>
          <p>Review and approve your AI voice model</p>
        </div>
        <div class="step">
          <div class="step-number">4</div>
          <h3>Earn</h3>
          <p>Get paid 75% every time your voice is used</p>
        </div>
      </div>
    </section>

    <!-- Join -->
    <section class="join" id="join">
      <h2>Join the Guild</h2>
      <p>Be part of the voice AI revolution — on your terms.</p>
      <form class="join-form" id="joinForm">
        <input type="text" placeholder="Your name (optional)" id="nameInput">
        <input type="email" placeholder="your@email.com" required id="emailInput">
        <button type="submit" class="btn btn-primary">Join Waitlist</button>
      </form>
      <p id="joinMessage"></p>
      <div class="email-notice" id="emailNotice">
        <p>📧 Check your email! We've sent you a confirmation link. Click it to complete your registration.</p>
      </div>
    </section>

    <!-- Footer -->
    <footer>
      <p>Part of the <a href="https://noizy.ai">NOIZY.AI</a> Galaxy</p>
      <p>Powered by 40 years of <a href="https://fishmusicinc.com">Fish Music Inc.</a></p>
      <div class="gorunfree">GORUNFREE</div>
    </footer>
  </div>

  <script>
    document.getElementById('joinForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('emailInput').value;
      const name = document.getElementById('nameInput').value;
      const msg = document.getElementById('joinMessage');
      const notice = document.getElementById('emailNotice');
      const btn = e.target.querySelector('button');

      btn.disabled = true;
      btn.textContent = 'Joining...';
      msg.textContent = '';
      msg.className = '';
      notice.classList.remove('show');

      try {
        const res = await fetch('/api/join', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, name: name || undefined })
        });
        const data = await res.json();

        if (data.success) {
          msg.textContent = data.message;
          msg.className = 'success';
          notice.classList.add('show');
          document.getElementById('emailInput').value = '';
          document.getElementById('nameInput').value = '';
        } else {
          msg.textContent = data.error || 'Something went wrong';
          msg.className = 'error';
        }
      } catch (err) {
        msg.textContent = 'Error: ' + err.message;
        msg.className = 'error';
      }

      btn.disabled = false;
      btn.textContent = 'Join Waitlist';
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
      'X-Powered-By': 'NOIZYVOX by NOIZY.AI'
    }
  });
}

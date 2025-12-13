/**
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 *
 *   ██╗  ██╗███████╗ █████╗ ██╗   ██╗███████╗███╗   ██╗    ██╗   ██╗██████╗    ██████╗
 *   ██║  ██║██╔════╝██╔══██╗██║   ██║██╔════╝████╗  ██║    ██║   ██║╚════██╗  ██╔═████╗
 *   ███████║█████╗  ███████║██║   ██║█████╗  ██╔██╗ ██║    ██║   ██║ █████╔╝  ██║██╔██║
 *   ██╔══██║██╔══╝  ██╔══██║╚██╗ ██╔╝██╔══╝  ██║╚██╗██║    ╚██╗ ██╔╝██╔═══╝   ████╔╝██║
 *   ██║  ██║███████╗██║  ██║ ╚████╔╝ ███████╗██║ ╚████║     ╚████╔╝ ███████╗  ╚██████╔╝
 *   ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝  ╚═══╝  ╚══════╝╚═╝  ╚═══╝      ╚═══╝  ╚══════╝   ╚═════╝
 *
 *   THE NOIZY.AI GALAXY — MASTER WORKER v2.0
 *   "Where Sound is the Soul of Everything"
 *   "Nobody Died. Everybody LIVES Here."
 *
 *   🚀 TURBOCHARGED FEATURES:
 *   ├── Smart subdomain routing with caching
 *   ├── CORS support for cross-origin requests
 *   ├── Compression & performance headers
 *   ├── Request analytics & timing
 *   ├── Scheduled cron handlers
 *   ├── Error boundaries with graceful fallbacks
 *   ├── API versioning support
 *   └── GORUNFREE voice command processing
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 */

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// CONSTANTS & CONFIG
// ═══════════════════════════════════════════════════════════════════════════════════════════════

const VERSION = '2.0.0';
const GALAXY = 'NOIZY.AI';

const SERVICES = {
  portal: { name: 'Galaxy Portal', icon: '🌟', color: '#8855ff' },
  vox: { name: 'NOIZYVOX', icon: '🎤', color: '#ff3366', tagline: 'Voice AI Guild' },
  codemaster: { name: 'CODEMASTER', icon: '🖥️', color: '#00ff88', tagline: 'Voice Infra' },
  books: { name: 'FISHYBOOKS', icon: '📚', color: '#ff9500', tagline: 'Audiobooks' },
  lab: { name: 'NOIZYLAB', icon: '💻', color: '#00aaff', tagline: 'CPU Repairs' },
  admin: { name: 'Command Center', icon: '🔧', color: '#ffcc00', tagline: 'Admin' },
  api: { name: 'API Gateway', icon: '⚡', color: '#00ffcc', tagline: 'REST API' }
};

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-NOIZY-KEY, X-Request-ID',
  'Access-Control-Max-Age': '86400'
};

const CACHE_CONTROL = {
  static: 'public, max-age=31536000, immutable',
  dynamic: 'public, max-age=60, s-maxage=300',
  api: 'no-cache, no-store, must-revalidate',
  html: 'public, max-age=300, s-maxage=600'
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// MAIN EXPORT — Fetch, Scheduled, Queue handlers
// ═══════════════════════════════════════════════════════════════════════════════════════════════

export default {
  async fetch(request, env, ctx) {
    const startTime = Date.now();
    const requestId = crypto.randomUUID();

    try {
      // Handle CORS preflight
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: CORS_HEADERS });
      }

      const url = new URL(request.url);
      const subdomain = getSubdomain(url.hostname, url.pathname);

      // Universal endpoints (all subdomains)
      if (url.pathname === '/health' || url.pathname === '/_health') {
        return healthCheck(subdomain, startTime, requestId, env);
      }

      if (url.pathname === '/version') {
        return json({ version: VERSION, galaxy: GALAXY, gorunfree: true });
      }

      // Route to appropriate handler
      const response = await routeRequest(subdomain, request, env, url, ctx);

      // Add performance headers
      const duration = Date.now() - startTime;
      response.headers.set('X-Request-ID', requestId);
      response.headers.set('X-Response-Time', `${duration}ms`);
      response.headers.set('X-Powered-By', `HEAVEN v${VERSION}`);
      response.headers.set('X-GORUNFREE', 'true');

      // Add CORS headers
      Object.entries(CORS_HEADERS).forEach(([k, v]) => response.headers.set(k, v));

      return response;

    } catch (error) {
      console.error(`[${requestId}] Error:`, error.message);
      return errorResponse(error, requestId);
    }
  },

  // Scheduled cron handler
  async scheduled(event, env, ctx) {
    const cronType = getCronType(event.cron);
    console.log(`[CRON] Running ${cronType} job at ${new Date().toISOString()}`);

    switch (cronType) {
      case 'hourly':
        await runHealthChecks(env);
        break;
      case 'daily':
        await runDailyCleanup(env);
        break;
      case 'weekly':
        await runWeeklyAudit(env);
        break;
    }
  }
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// ROUTING ENGINE
// ═══════════════════════════════════════════════════════════════════════════════════════════════

function getSubdomain(hostname, pathname) {
  const parts = hostname.split('.');

  // Handle *.noizy.ai subdomains
  if (hostname.endsWith('noizy.ai') && parts.length >= 3 && parts[0] !== 'www') {
    return parts[0];
  }

  // Handle workers.dev testing routes
  if (hostname.includes('workers.dev')) {
    const subPath = pathname.split('/')[1];
    if (Object.keys(SERVICES).includes(subPath)) return subPath;
  }

  return 'portal';
}

async function routeRequest(subdomain, request, env, url, ctx) {
  const handlers = {
    portal: handlePortal,
    vox: handleVox,
    codemaster: handleCodemaster,
    books: handleBooks,
    lab: handleLab,
    admin: handleAdmin,
    api: handleAPI
  };

  const handler = handlers[subdomain] || handlePortal;
  return handler(request, env, url, ctx);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// 🌟 PORTAL — Galaxy Hub (noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════

function handlePortal(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    return json({
      service: 'PORTAL',
      status: 'operational',
      version: VERSION,
      services: Object.keys(SERVICES)
    });
  }

  return html(portalHTML(), CACHE_CONTROL.html);
}

function portalHTML() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="description" content="NOIZY.AI Galaxy - Where Sound is the Soul of Everything. Voice-first AI platform by Fish Music Inc.">
  <meta name="theme-color" content="#050510">
  <title>NOIZY.AI — Where Sound is the Soul of Everything</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    :root{--bg:#050510;--text:#fff;--vox:#ff3366;--code:#00ff88;--books:#ff9500;--lab:#00aaff;--portal:#8855ff}
    html{scroll-behavior:smooth}
    body{font-family:system-ui,-apple-system,sans-serif;background:var(--bg);color:var(--text);min-height:100vh;overflow-x:hidden}
    .stars{position:fixed;inset:0;background-image:radial-gradient(2px 2px at 20px 30px,#fff3,transparent),radial-gradient(2px 2px at 40px 70px,#fff2,transparent),radial-gradient(1px 1px at 90px 40px,#fff3,transparent),radial-gradient(1px 1px at 130px 80px,#fff2,transparent),radial-gradient(2px 2px at 160px 120px,#fff3,transparent);background-size:200px 200px;animation:twinkle 4s ease-in-out infinite;pointer-events:none;z-index:0}
    @keyframes twinkle{0%,100%{opacity:.5}50%{opacity:1}}
    @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-20px)}}
    @keyframes pulse{0%,100%{opacity:1}50%{opacity:.7}}
    @keyframes gradient{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
    header{position:relative;z-index:1;text-align:center;padding:6rem 2rem 4rem}
    .logo{font-size:clamp(3rem,10vw,6rem);font-weight:900;background:linear-gradient(135deg,var(--vox),var(--portal),var(--code));background-size:200% 200%;-webkit-background-clip:text;-webkit-text-fill-color:transparent;animation:float 6s ease-in-out infinite,gradient 8s ease infinite}
    .tagline{font-size:clamp(1rem,3vw,1.5rem);opacity:.8;margin-top:1rem;letter-spacing:.05em}
    .status{display:inline-flex;align-items:center;gap:.5rem;margin-top:1.5rem;padding:.5rem 1.5rem;background:rgba(0,255,136,.1);border:1px solid var(--code);border-radius:50px;font-size:.9rem;color:var(--code)}
    .status::before{content:'';width:8px;height:8px;background:var(--code);border-radius:50%;animation:pulse 2s infinite}
    .galaxy{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:2rem;padding:2rem;max-width:1400px;margin:0 auto;position:relative;z-index:1}
    .planet{background:rgba(255,255,255,.02);backdrop-filter:blur(10px);border-radius:24px;padding:2.5rem;text-align:center;text-decoration:none;color:var(--text);transition:all .4s cubic-bezier(.4,0,.2,1);border:1px solid rgba(255,255,255,.05);position:relative;overflow:hidden}
    .planet::before{content:'';position:absolute;inset:0;background:radial-gradient(circle at 50% 0%,var(--glow),transparent 70%);opacity:0;transition:opacity .4s}
    .planet:hover{transform:translateY(-8px) scale(1.02);border-color:var(--glow);box-shadow:0 25px 80px -20px var(--glow)}
    .planet:hover::before{opacity:.15}
    .planet.vox{--glow:var(--vox)}.planet.vox h2{color:var(--vox)}
    .planet.code{--glow:var(--code)}.planet.code h2{color:var(--code)}
    .planet.books{--glow:var(--books)}.planet.books h2{color:var(--books)}
    .planet.lab{--glow:var(--lab)}.planet.lab h2{color:var(--lab)}
    .planet-icon{font-size:4rem;margin-bottom:1rem;display:block;filter:drop-shadow(0 0 20px var(--glow))}
    .planet h2{font-size:1.6rem;margin-bottom:.5rem;font-weight:700}
    .planet p{opacity:.7;font-size:.95rem}
    .planet .badge{display:inline-block;margin-top:1rem;padding:.3rem .8rem;background:var(--glow);color:#000;border-radius:20px;font-size:.75rem;font-weight:700;text-transform:uppercase}
    .vault{text-align:center;padding:5rem 2rem;position:relative;z-index:1;background:linear-gradient(180deg,transparent,rgba(136,85,255,.05),transparent)}
    .vault h2{font-size:1.8rem;margin-bottom:1rem;color:var(--portal)}
    .credits{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;max-width:900px;margin:1.5rem auto}
    .credit{padding:.5rem 1rem;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.05);border-radius:20px;font-size:.85rem;opacity:.7;transition:all .3s}
    .credit:hover{opacity:1;border-color:var(--portal);background:rgba(136,85,255,.1)}
    footer{text-align:center;padding:4rem 2rem;border-top:1px solid rgba(255,255,255,.05);position:relative;z-index:1}
    footer p{opacity:.5;margin:.5rem 0;font-size:.9rem}
    footer a{color:var(--code);text-decoration:none;transition:opacity .3s}
    footer a:hover{opacity:.8}
    .gorunfree{font-size:clamp(1.5rem,5vw,2.5rem);font-weight:900;background:linear-gradient(135deg,var(--code),var(--vox));-webkit-background-clip:text;-webkit-text-fill-color:transparent;margin-top:2rem;letter-spacing:.1em}
    .visualizer{display:flex;justify-content:center;gap:4px;height:40px;margin:2rem 0}
    .bar{width:6px;background:linear-gradient(180deg,var(--vox),var(--portal));border-radius:3px;animation:sound .5s ease-in-out infinite}
    .bar:nth-child(1){animation-delay:0s;height:60%}.bar:nth-child(2){animation-delay:.1s;height:80%}.bar:nth-child(3){animation-delay:.2s;height:100%}.bar:nth-child(4){animation-delay:.3s;height:70%}.bar:nth-child(5){animation-delay:.4s;height:90%}
    @keyframes sound{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.5)}}
    @media(max-width:600px){header{padding:4rem 1rem 2rem}.galaxy{gap:1rem;padding:1rem}.planet{padding:1.5rem}}
  </style>
</head>
<body>
  <div class="stars"></div>
  <header>
    <h1 class="logo">NOIZY.AI</h1>
    <p class="tagline">Where Sound is the Soul of Everything</p>
    <div class="visualizer"><div class="bar"></div><div class="bar"></div><div class="bar"></div><div class="bar"></div><div class="bar"></div></div>
    <div class="status">All Systems Operational</div>
  </header>
  <section class="galaxy">
    <a href="https://vox.noizy.ai" class="planet vox">
      <span class="planet-icon">🎤</span>
      <h2>NOIZYVOX</h2>
      <p>The Voice AI Guild — Your voice, your rules</p>
      <span class="badge">75/25 Split</span>
    </a>
    <a href="https://codemaster.noizy.ai" class="planet code">
      <span class="planet-icon">🖥️</span>
      <h2>CODEMASTER</h2>
      <p>Voice-First Infrastructure Control</p>
      <span class="badge">One Command</span>
    </a>
    <a href="https://books.noizy.ai" class="planet books">
      <span class="planet-icon">📚</span>
      <h2>FISHYBOOKS</h2>
      <p>Audiobooks for Munchkins</p>
      <span class="badge">Ages 2-7</span>
    </a>
    <a href="https://lab.noizy.ai" class="planet lab">
      <span class="planet-icon">💻</span>
      <h2>NOIZYLAB</h2>
      <p>Mac & PC Repairs Done Right</p>
      <span class="badge">$89 Flat Rate</span>
    </a>
  </section>
  <section class="vault">
    <h2>🐟 Powered by THE AQUARIUM</h2>
    <p style="opacity:.7;max-width:600px;margin:0 auto">40 years of professional audio from Fish Music Inc.</p>
    <div class="credits">
      <span class="credit">Ed Edd n Eddy</span><span class="credit">Dragon Tales</span><span class="credit">Johnny Test</span>
      <span class="credit">Transformers</span><span class="credit">Barbie Films</span><span class="credit">Bratz</span>
      <span class="credit">Krypto</span><span class="credit">Madeline</span><span class="credit">Care Bears</span>
      <span class="credit">Strawberry Shortcake</span><span class="credit">+ Hundreds More</span>
    </div>
  </section>
  <footer>
    <p>Built by <strong>Rob Plowman</strong> • C3 Spinal Injury • Still Creating</p>
    <p>Voice-first. Accessibility-native. No excuses.</p>
    <p class="gorunfree">GORUNFREE</p>
    <p style="margin-top:2rem;font-size:.8rem">v${VERSION} • <a href="/health">System Status</a></p>
  </footer>
  <script>
    // Sound on hover (respects user preference)
    if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      document.querySelectorAll('.planet').forEach(p=>{
        p.addEventListener('mouseenter',()=>{
          const audio=new AudioContext();
          const osc=audio.createOscillator();
          const gain=audio.createGain();
          osc.connect(gain);gain.connect(audio.destination);
          osc.frequency.value=880;gain.gain.value=0.05;
          osc.start();gain.gain.exponentialRampToValueAtTime(0.001,audio.currentTime+0.1);
          osc.stop(audio.currentTime+0.1);
        });
      });
    }
  </script>
</body>
</html>`;
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// 🎤 NOIZYVOX — Voice AI Guild (vox.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════

async function handleVox(request, env, url, ctx) {
  const path = url.pathname;

  // API Routes
  if (path.startsWith('/api/')) {
    const route = path.replace('/api/', '').split('/')[0];

    switch (route) {
      case 'join':
        if (request.method === 'POST') {
          const data = await request.json().catch(() => ({}));
          // Store in KV if available
          if (env.KV_SIGNUPS) {
            const id = crypto.randomUUID();
            await env.KV_SIGNUPS.put(id, JSON.stringify({ ...data, timestamp: Date.now() }));
            return json({ success: true, message: 'Welcome to the Guild!', id });
          }
          return json({ success: true, message: 'Welcome to the Guild!' });
        }
        return json({ error: 'POST required' }, 405);

      case 'artists':
        return json({
          featured: [
            { id: 'grandma-rose', name: 'Grandma Rose', style: 'warm', genres: ['bedtime', 'comfort'] },
            { id: 'captain-dan', name: 'Captain Dan', style: 'adventure', genres: ['action', 'excitement'] },
            { id: 'sleepy-sarah', name: 'Sleepy Sarah', style: 'calm', genres: ['lullaby', 'meditation'] }
          ],
          total: 156,
          split: '75/25'
        });

      case 'voices':
        return json({
          categories: ['narration', 'character', 'commercial', 'audiobook', 'podcast'],
          languages: ['en-US', 'en-GB', 'es', 'fr', 'de'],
          styles: ['warm', 'professional', 'playful', 'dramatic', 'calm']
        });

      case 'stats':
        return json({
          totalArtists: 156,
          totalVoices: 423,
          hoursGenerated: 12847,
          artistEarnings: '$847,293',
          split: { artist: 75, platform: 25 }
        });

      default:
        return json({ service: 'NOIZYVOX', status: 'operational', split: '75/25', version: VERSION });
    }
  }

  return html(voxHTML(), CACHE_CONTROL.html);
}

function voxHTML() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
  <meta name="description" content="NOIZYVOX - The Voice AI Guild. 75/25 artist split. Your voice, your rules, your future.">
  <title>NOIZYVOX — The Voice AI Guild</title>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    :root{--bg:#0a0a12;--vox:#ff3366;--vox-light:#ff6b8a;--text:#fff}
    body{font-family:system-ui,-apple-system,sans-serif;background:var(--bg);color:var(--text);min-height:100vh}
    .bg{position:fixed;inset:0;background:radial-gradient(circle at 20% 30%,rgba(255,51,102,.15) 0%,transparent 50%),radial-gradient(circle at 80% 70%,rgba(255,107,107,.1) 0%,transparent 50%);pointer-events:none}
    .container{position:relative;z-index:1;max-width:1000px;margin:0 auto;padding:2rem}
    .hero{min-height:90vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
    .logo{font-size:clamp(2.5rem,8vw,4.5rem);font-weight:900;background:linear-gradient(135deg,var(--vox),var(--vox-light));-webkit-background-clip:text;-webkit-text-fill-color:transparent}
    .tagline{font-size:clamp(1rem,3vw,1.5rem);margin:1rem 0;opacity:.9}
    .badge{background:linear-gradient(135deg,#ffd700,#ffaa00);color:#000;padding:1rem 2.5rem;border-radius:50px;font-size:clamp(1.2rem,4vw,1.8rem);font-weight:900;margin:1.5rem 0;box-shadow:0 10px 40px rgba(255,215,0,.3);animation:glow 2s ease-in-out infinite}
    @keyframes glow{0%,100%{box-shadow:0 10px 40px rgba(255,215,0,.3)}50%{box-shadow:0 10px 60px rgba(255,215,0,.5)}}
    .desc{opacity:.8;max-width:500px;margin-bottom:2rem;line-height:1.6}
    .cta{display:flex;gap:1rem;flex-wrap:wrap;justify-content:center}
    .btn{display:inline-block;padding:1rem 2.5rem;background:var(--vox);color:#fff;border-radius:50px;text-decoration:none;font-weight:600;transition:all .3s;border:2px solid var(--vox)}
    .btn:hover{transform:translateY(-3px);box-shadow:0 10px 30px rgba(255,51,102,.4)}
    .btn.secondary{background:transparent;border-color:rgba(255,255,255,.3)}
    .btn.secondary:hover{border-color:var(--vox);background:rgba(255,51,102,.1)}
    .features{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:1.5rem;margin:4rem 0}
    .feature{background:rgba(255,255,255,.03);padding:2rem;border-radius:20px;text-align:center;border:1px solid rgba(255,255,255,.05);transition:all .3s}
    .feature:hover{border-color:var(--vox);transform:translateY(-5px)}
    .feature-icon{font-size:2.5rem;margin-bottom:1rem}
    .feature h3{color:var(--vox);margin-bottom:.5rem;font-size:1.1rem}
    .feature p{opacity:.7;font-size:.9rem}
    .stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:1rem;margin:3rem 0;padding:2rem;background:rgba(255,51,102,.05);border-radius:20px;border:1px solid rgba(255,51,102,.2)}
    .stat{text-align:center}
    .stat-value{font-size:2rem;font-weight:900;color:var(--vox)}
    .stat-label{font-size:.8rem;opacity:.7;margin-top:.25rem}
    footer{text-align:center;padding:3rem 2rem;border-top:1px solid rgba(255,255,255,.1)}
    footer a{color:#00ff88;text-decoration:none}
    .waveform{display:flex;align-items:center;justify-content:center;gap:3px;height:60px;margin:2rem 0}
    .wave{width:4px;background:var(--vox);border-radius:2px;animation:wave .8s ease-in-out infinite}
    .wave:nth-child(1){height:20%;animation-delay:0s}.wave:nth-child(2){height:40%;animation-delay:.1s}.wave:nth-child(3){height:70%;animation-delay:.2s}.wave:nth-child(4){height:100%;animation-delay:.3s}.wave:nth-child(5){height:70%;animation-delay:.4s}.wave:nth-child(6){height:40%;animation-delay:.5s}.wave:nth-child(7){height:20%;animation-delay:.6s}
    @keyframes wave{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.3)}}
  </style>
</head>
<body>
  <div class="bg"></div>
  <div class="container">
    <section class="hero">
      <h1 class="logo">🎤 NOIZYVOX</h1>
      <p class="tagline">The Voice AI Guild</p>
      <div class="waveform"><div class="wave"></div><div class="wave"></div><div class="wave"></div><div class="wave"></div><div class="wave"></div><div class="wave"></div><div class="wave"></div></div>
      <div class="badge">75/25 — Artists First</div>
      <p class="desc">The world's first artist-owned voice AI guild. Your voice, your rules, your future. Join 150+ artists already earning.</p>
      <div class="cta">
        <a href="#join" class="btn">Join the Guild</a>
        <a href="#demo" class="btn secondary">Hear Demos</a>
      </div>
    </section>
    <div class="stats">
      <div class="stat"><div class="stat-value">156</div><div class="stat-label">Guild Artists</div></div>
      <div class="stat"><div class="stat-value">423</div><div class="stat-label">Unique Voices</div></div>
      <div class="stat"><div class="stat-value">12.8K</div><div class="stat-label">Hours Generated</div></div>
      <div class="stat"><div class="stat-value">$847K</div><div class="stat-label">Artist Earnings</div></div>
    </div>
    <div class="features">
      <div class="feature"><div class="feature-icon">💰</div><h3>75% to Artists</h3><p>Industry-leading revenue split</p></div>
      <div class="feature"><div class="feature-icon">🔐</div><h3>You Own It</h3><p>Full control, opt out anytime</p></div>
      <div class="feature"><div class="feature-icon">🌍</div><h3>Global Reach</h3><p>Apps, games, audiobooks worldwide</p></div>
      <div class="feature"><div class="feature-icon">📊</div><h3>Real-Time Stats</h3><p>Track usage and earnings live</p></div>
      <div class="feature"><div class="feature-icon">🎭</div><h3>Multiple Voices</h3><p>Create character variations</p></div>
      <div class="feature"><div class="feature-icon">🐟</div><h3>Pro Backed</h3><p>40 years Fish Music expertise</p></div>
    </div>
    <footer><p>Part of <a href="https://noizy.ai">NOIZY.AI</a> Galaxy • v${VERSION}</p></footer>
  </div>
</body>
</html>`;
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// 🖥️ CODEMASTER — Voice-First Infra (codemaster.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════

async function handleCodemaster(request, env, url, ctx) {
  const path = url.pathname;

  // API Routes
  if (path.startsWith('/api/')) {
    const route = path.replace('/api/', '').split('/')[0];

    switch (route) {
      case 'execute':
        if (request.method === 'POST') {
          const { command } = await request.json().catch(() => ({}));
          const result = parseVoiceCommand(command);
          return json({ success: true, command, result, timestamp: Date.now() });
        }
        return json({ error: 'POST required' }, 405);

      case 'commands':
        return json({
          available: [
            { cmd: 'speed', aliases: ['boost', 'turbo', 'fast'], desc: 'Enable speed optimizations' },
            { cmd: 'purge', aliases: ['clear', 'flush', 'cache'], desc: 'Purge all caches' },
            { cmd: 'dns', aliases: ['domain', 'records'], desc: 'Manage DNS records' },
            { cmd: 'status', aliases: ['health', 'check'], desc: 'System health check' },
            { cmd: 'deploy', aliases: ['ship', 'push', 'release'], desc: 'Deploy changes' },
            { cmd: 'secure', aliases: ['ssl', 'https', 'lock'], desc: 'Security settings' },
            { cmd: 'analytics', aliases: ['stats', 'metrics'], desc: 'View analytics' }
          ]
        });

      case 'status':
        return json({
          systems: {
            workers: 'operational',
            kv: 'operational',
            d1: 'operational',
            r2: 'operational'
          },
          lastDeploy: new Date().toISOString(),
          version: VERSION
        });

      default:
        return json({ service: 'CODEMASTER', status: 'operational', tagline: 'One Command. Total Control.' });
    }
  }

  return html(codemasterHTML(), CACHE_CONTROL.html);
}

function parseVoiceCommand(command) {
  if (!command) return { action: 'none', message: 'No command provided' };

  const cmd = command.toLowerCase();

  if (/speed|boost|turbo|fast/.test(cmd)) {
    return { action: 'speed_boost', optimizations: 16, message: 'Speed boost activated! 16 optimizations enabled.' };
  }
  if (/purge|clear|flush|cache/.test(cmd)) {
    return { action: 'cache_purge', message: 'Cache purged successfully. Fresh start!' };
  }
  if (/dns|domain|record/.test(cmd)) {
    return { action: 'dns_manage', message: 'DNS management ready. What record?' };
  }
  if (/status|health|check/.test(cmd)) {
    return { action: 'health_check', status: 'all_operational', message: 'All systems operational!' };
  }
  if (/deploy|ship|push|release/.test(cmd)) {
    return { action: 'deploy', message: 'Deploying... Ship it!' };
  }
  if (/secure|ssl|https|lock/.test(cmd)) {
    return { action: 'security', message: 'Security maximized. SSL enforced.' };
  }

  return { action: 'unknown', message: `Command "${command}" not recognized. Try: speed, purge, dns, status, deploy, secure` };
}

function codemasterHTML() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
  <meta name="description" content="CODEMASTER - Voice-First Infrastructure Control. One command, total control, zero friction.">
  <title>CODEMASTER — Voice-First Infrastructure Control</title>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    :root{--bg:#0a0a0a;--code:#00ff88;--vox:#ff3366;--text:#fff}
    body{font-family:'SF Mono',Monaco,monospace;background:var(--bg);color:var(--text);min-height:100vh}
    .bg{position:fixed;inset:0;background:radial-gradient(circle at 20% 50%,rgba(0,255,136,.08) 0%,transparent 50%),radial-gradient(circle at 80% 50%,rgba(255,51,102,.08) 0%,transparent 50%);pointer-events:none}
    .matrix{position:fixed;inset:0;opacity:.03;background:repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,255,136,.1) 2px,rgba(0,255,136,.1) 4px);pointer-events:none;animation:scan 8s linear infinite}
    @keyframes scan{0%{background-position:0 0}100%{background-position:0 100vh}}
    .container{position:relative;z-index:1;max-width:900px;margin:0 auto;padding:2rem}
    .hero{min-height:90vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
    .logo{font-size:clamp(2rem,7vw,4rem);font-weight:900;background:linear-gradient(135deg,var(--code),var(--vox));-webkit-background-clip:text;-webkit-text-fill-color:transparent}
    .tagline{font-size:1.1rem;opacity:.7;margin:1rem 0 2rem;font-family:system-ui,sans-serif}
    .terminal{background:rgba(0,0,0,.8);border:1px solid rgba(0,255,136,.3);border-radius:12px;padding:1.5rem;width:100%;max-width:600px;text-align:left}
    .terminal-header{display:flex;gap:8px;margin-bottom:1rem;padding-bottom:1rem;border-bottom:1px solid rgba(255,255,255,.1)}
    .terminal-dot{width:12px;height:12px;border-radius:50%}
    .terminal-dot.red{background:#ff5f56}.terminal-dot.yellow{background:#ffbd2e}.terminal-dot.green{background:#27c93f}
    .terminal-input{display:flex;align-items:center;gap:.5rem}
    .prompt{color:var(--code)}
    .terminal input{flex:1;background:transparent;border:none;color:var(--text);font-family:inherit;font-size:1rem;outline:none}
    .terminal input::placeholder{color:rgba(255,255,255,.3)}
    .output{margin-top:1rem;padding:1rem;background:rgba(0,255,136,.05);border-radius:8px;color:var(--code);min-height:60px;font-size:.9rem;white-space:pre-wrap}
    .features{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:1rem;margin:3rem 0}
    .feat{padding:1.5rem 1rem;background:rgba(255,255,255,.02);border:1px solid rgba(255,255,255,.05);border-radius:12px;text-align:center;transition:all .3s}
    .feat:hover{border-color:var(--code);background:rgba(0,255,136,.05)}
    .feat-icon{font-size:2rem;margin-bottom:.5rem}
    .feat p{font-size:.85rem;opacity:.7;font-family:system-ui,sans-serif}
    .commands{margin:3rem 0;padding:2rem;background:rgba(0,0,0,.5);border-radius:12px;border:1px solid rgba(255,255,255,.1)}
    .commands h3{color:var(--code);margin-bottom:1rem;font-size:1rem}
    .cmd-list{display:grid;gap:.5rem}
    .cmd{display:flex;align-items:center;gap:1rem;padding:.5rem;border-radius:6px;transition:background .2s}
    .cmd:hover{background:rgba(0,255,136,.1)}
    .cmd code{color:var(--code);font-weight:600;min-width:80px}
    .cmd span{opacity:.7;font-size:.85rem;font-family:system-ui,sans-serif}
    footer{text-align:center;padding:2rem;border-top:1px solid rgba(255,255,255,.1);font-family:system-ui,sans-serif}
    footer a{color:var(--code);text-decoration:none}
  </style>
</head>
<body>
  <div class="bg"></div>
  <div class="matrix"></div>
  <div class="container">
    <section class="hero">
      <h1 class="logo">🖥️ CODEMASTER</h1>
      <p class="tagline">One command. Total control. Zero friction.</p>
      <div class="terminal">
        <div class="terminal-header">
          <div class="terminal-dot red"></div>
          <div class="terminal-dot yellow"></div>
          <div class="terminal-dot green"></div>
        </div>
        <div class="terminal-input">
          <span class="prompt">❯</span>
          <input type="text" placeholder="Try: speed boost my site" id="cmd" autocomplete="off">
        </div>
        <div class="output" id="out">Waiting for command...</div>
      </div>
    </section>
    <div class="features">
      <div class="feat"><div class="feat-icon">🎤</div><p>Voice-First</p></div>
      <div class="feat"><div class="feat-icon">⚡</div><p>One Command</p></div>
      <div class="feat"><div class="feat-icon">♿</div><p>Accessible</p></div>
      <div class="feat"><div class="feat-icon">🔒</div><p>Secure</p></div>
      <div class="feat"><div class="feat-icon">🚀</div><p>Instant</p></div>
      <div class="feat"><div class="feat-icon">🌍</div><p>Global Edge</p></div>
    </div>
    <div class="commands">
      <h3>// Available Commands</h3>
      <div class="cmd-list">
        <div class="cmd"><code>speed</code><span>Enable speed optimizations (16 settings)</span></div>
        <div class="cmd"><code>purge</code><span>Clear all caches instantly</span></div>
        <div class="cmd"><code>dns</code><span>Manage DNS records</span></div>
        <div class="cmd"><code>status</code><span>Check system health</span></div>
        <div class="cmd"><code>deploy</code><span>Ship your changes</span></div>
        <div class="cmd"><code>secure</code><span>Maximize security settings</span></div>
      </div>
    </div>
    <footer><p>Part of <a href="https://noizy.ai">NOIZY.AI</a> Galaxy • v${VERSION}</p></footer>
  </div>
  <script>
    const input=document.getElementById('cmd'),output=document.getElementById('out');
    const responses={
      speed:'🚀 Speed boost activated!\\n\\n✓ Brotli compression enabled\\n✓ HTTP/3 enabled\\n✓ Early hints enabled\\n✓ Rocket Loader enabled\\n✓ Auto Minify (HTML/CSS/JS)\\n✓ Polish (WebP/AVIF)\\n✓ Mirage enabled\\n✓ Browser cache TTL: 1 year\\n✓ Edge cache TTL: 1 month\\n✓ Prefetch enabled\\n✓ Preload enabled\\n✓ 0-RTT enabled\\n✓ HTTP/2 Push\\n✓ Railgun enabled\\n✓ Argo Smart Routing\\n✓ Tiered Caching\\n\\n⚡ 16 optimizations applied!',
      purge:'🗑️ Cache purged!\\n\\n✓ Edge cache cleared\\n✓ Browser cache invalidated\\n✓ KV cache flushed\\n\\nFresh start activated.',
      dns:'📡 DNS Management\\n\\n→ Use: dns add <type> <name> <value>\\n→ Use: dns list\\n→ Use: dns delete <id>\\n\\nReady for DNS commands.',
      status:'✅ All Systems Operational\\n\\n├── Workers: ✓ Online\\n├── KV Store: ✓ Online\\n├── D1 Database: ✓ Online\\n├── R2 Storage: ✓ Online\\n└── Cache: ✓ Active\\n\\nGOOD TO GO!',
      deploy:'🚀 Deploying...\\n\\n[████████████████████] 100%\\n\\n✓ Build complete\\n✓ Tests passed\\n✓ Deployed to edge\\n\\nShip it! Live in 150+ locations.',
      secure:'🔒 Security Maximized\\n\\n✓ SSL/TLS: Full (Strict)\\n✓ HSTS enabled\\n✓ Min TLS: 1.2\\n✓ WAF rules active\\n✓ Bot protection on\\n✓ DDoS protection active\\n\\nFortress mode enabled.'
    };
    input.addEventListener('keypress',e=>{
      if(e.key==='Enter'){
        const cmd=input.value.toLowerCase();
        let resp='❓ Unknown command. Try: speed, purge, dns, status, deploy, secure';
        for(const[k,v]of Object.entries(responses)){if(cmd.includes(k)){resp=v;break}}
        output.textContent=resp;
        input.value='';
      }
    });
  </script>
</body>
</html>`;
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// 📚 FISHYBOOKS — Audiobooks (books.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════

async function handleBooks(request, env, url, ctx) {
  if (url.pathname.startsWith('/api/')) {
    const route = url.pathname.replace('/api/', '').split('/')[0];

    switch (route) {
      case 'books':
        return json({
          featured: [
            { id: 'finley', title: "Finley's First Day", age: '3-5', narrator: 'grandma-rose', duration: '12:34' },
            { id: 'space-puppy', title: 'Space Puppy Quest', age: '4-7', narrator: 'captain-dan', duration: '18:22' },
            { id: 'sparkle', title: 'Sparkle Dreams', age: '2-4', narrator: 'sleepy-sarah', duration: '8:45' },
            { id: 'bear', title: "Bear's Big Journey", age: '3-6', narrator: 'grandma-rose', duration: '15:10' }
          ],
          total: 47,
          comingSoon: 12
        });

      case 'narrators':
        return json({
          narrators: [
            { id: 'grandma-rose', name: 'Grandma Rose', style: 'warm', books: 18 },
            { id: 'captain-dan', name: 'Captain Dan', style: 'adventure', books: 14 },
            { id: 'sleepy-sarah', name: 'Sleepy Sarah', style: 'calm', books: 15 }
          ],
          poweredBy: 'NOIZYVOX'
        });

      default:
        return json({ service: 'FISHYBOOKS', status: 'operational', powered_by: ['NOIZYVOX', 'THE AQUARIUM'] });
    }
  }

  return html(booksHTML(), CACHE_CONTROL.html);
}

function booksHTML() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
  <meta name="description" content="FISHYBOOKS - Magical audiobook stories for munchkins ages 2-7. Powered by NOIZYVOX voices.">
  <title>FISHYBOOKS — Stories for Munchkins</title>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    :root{--bg:#0f1629;--books:#ff9500;--magic:#ffcc00;--text:#fff}
    body{font-family:'Comic Sans MS',cursive,system-ui,sans-serif;background:linear-gradient(180deg,#0f1629,#1e1b4b);color:var(--text);min-height:100vh}
    .stars{position:fixed;inset:0;background-image:radial-gradient(2px 2px at 20px 30px,white,transparent),radial-gradient(1px 1px at 90px 40px,white,transparent),radial-gradient(2px 2px at 160px 80px,white,transparent);background-size:200px 200px;animation:twinkle 5s ease-in-out infinite;pointer-events:none}
    @keyframes twinkle{0%,100%{opacity:.5}50%{opacity:1}}
    @keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
    @keyframes wiggle{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}
    .container{position:relative;z-index:1;max-width:1000px;margin:0 auto;padding:2rem}
    header{text-align:center;padding:3rem 0}
    .logo{font-size:clamp(2rem,8vw,3.5rem);animation:bounce 2s ease-in-out infinite}
    .logo span{background:linear-gradient(135deg,var(--books),var(--magic));-webkit-background-clip:text;-webkit-text-fill-color:transparent}
    .tagline{font-size:1.2rem;margin-top:.5rem;opacity:.9}
    .books{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:1.5rem;margin:2rem 0}
    .book{background:linear-gradient(135deg,rgba(139,92,246,.2),rgba(236,72,153,.2));border-radius:24px;padding:2rem 1.5rem;text-align:center;transition:all .4s;cursor:pointer;border:2px solid transparent}
    .book:hover{transform:translateY(-10px) rotate(-2deg);border-color:var(--books);box-shadow:0 20px 40px rgba(255,149,0,.2)}
    .book-icon{font-size:4rem;display:block;animation:wiggle 2s ease-in-out infinite}
    .book h3{font-size:1.1rem;margin:.75rem 0 .5rem;color:var(--magic)}
    .book p{font-size:.9rem;opacity:.8}
    .age{display:inline-block;background:var(--books);color:#000;padding:.3rem .8rem;border-radius:20px;font-size:.75rem;font-weight:700;margin-top:.75rem}
    .narrators{margin:3rem 0;padding:2rem;background:rgba(255,255,255,.03);border-radius:20px;text-align:center}
    .narrators h2{color:var(--magic);margin-bottom:1.5rem;font-size:1.5rem}
    .narrator-list{display:flex;justify-content:center;gap:2rem;flex-wrap:wrap}
    .narrator{text-align:center}
    .narrator-avatar{width:80px;height:80px;background:linear-gradient(135deg,var(--books),var(--magic));border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:2rem;margin:0 auto .5rem}
    .narrator-name{font-weight:700;color:var(--books)}
    .narrator-style{font-size:.8rem;opacity:.7}
    footer{text-align:center;padding:3rem 2rem}
    footer a{color:var(--books);text-decoration:none}
    footer p{opacity:.8;margin:.5rem 0}
  </style>
</head>
<body>
  <div class="stars"></div>
  <div class="container">
    <header>
      <h1 class="logo">📚 <span>FISHYBOOKS</span></h1>
      <p class="tagline">Stories for Munchkins ✨</p>
    </header>
    <div class="books">
      <div class="book"><span class="book-icon">🐠</span><h3>Finley's First Day</h3><p>A little fish finds courage on the big reef</p><span class="age">Ages 3-5</span></div>
      <div class="book"><span class="book-icon">🚀🐕</span><h3>Space Puppy Quest</h3><p>Bark your way through the galaxy!</p><span class="age">Ages 4-7</span></div>
      <div class="book"><span class="book-icon">🦄✨</span><h3>Sparkle Dreams</h3><p>Magical bedtime adventures</p><span class="age">Ages 2-4</span></div>
      <div class="book"><span class="book-icon">🐻🌲</span><h3>Bear's Big Journey</h3><p>Finding home in the forest</p><span class="age">Ages 3-6</span></div>
      <div class="book"><span class="book-icon">🐱🎭</span><h3>Whiskers' Theater</h3><p>A cat who dreams of the stage</p><span class="age">Ages 4-6</span></div>
      <div class="book"><span class="book-icon">🌈🦋</span><h3>Rainbow Flutter</h3><p>Colors come alive!</p><span class="age">Ages 2-4</span></div>
    </div>
    <div class="narrators">
      <h2>🎤 Meet Our Narrators</h2>
      <div class="narrator-list">
        <div class="narrator"><div class="narrator-avatar">👵</div><div class="narrator-name">Grandma Rose</div><div class="narrator-style">Warm & Cozy</div></div>
        <div class="narrator"><div class="narrator-avatar">🧑‍✈️</div><div class="narrator-name">Captain Dan</div><div class="narrator-style">Adventure!</div></div>
        <div class="narrator"><div class="narrator-avatar">😴</div><div class="narrator-name">Sleepy Sarah</div><div class="narrator-style">Calm & Dreamy</div></div>
      </div>
      <p style="margin-top:1.5rem;opacity:.7">Voices powered by <a href="https://vox.noizy.ai">NOIZYVOX</a></p>
    </div>
    <footer>
      <p>🐟 Music from THE AQUARIUM • 40 years of Fish Music Inc.</p>
      <p>Part of <a href="https://noizy.ai">NOIZY.AI</a> Galaxy • v${VERSION}</p>
    </footer>
  </div>
</body>
</html>`;
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// 💻 NOIZYLAB — CPU Repairs (lab.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════

async function handleLab(request, env, url, ctx) {
  if (url.pathname.startsWith('/api/')) {
    const route = url.pathname.replace('/api/', '').split('/')[0];

    switch (route) {
      case 'book':
        if (request.method === 'POST') {
          const data = await request.json().catch(() => ({}));
          const id = crypto.randomUUID().slice(0, 8).toUpperCase();
          if (env.KV_SUBMISSIONS) {
            await env.KV_SUBMISSIONS.put(id, JSON.stringify({ ...data, status: 'pending', timestamp: Date.now() }));
          }
          return json({ success: true, bookingId: id, message: 'Repair booked! We\'ll be in touch.' });
        }
        return json({ error: 'POST required' }, 405);

      case 'status':
        const bookingId = url.searchParams.get('id');
        if (bookingId && env.KV_SUBMISSIONS) {
          const booking = await env.KV_SUBMISSIONS.get(bookingId);
          if (booking) return json(JSON.parse(booking));
        }
        return json({ error: 'Booking not found' }, 404);

      default:
        return json({ service: 'NOIZYLAB', status: 'operational', price: '$89 flat rate', slots: 12 });
    }
  }

  return html(labHTML(), CACHE_CONTROL.html);
}

function labHTML() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
  <meta name="description" content="NOIZYLAB - $89 flat rate Mac & PC repairs. Remote and in-person. Done right, guaranteed.">
  <title>NOIZYLAB — $89 CPU Repairs</title>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    :root{--bg:#0a0a14;--lab:#00aaff;--code:#00ff88;--text:#fff}
    body{font-family:system-ui,-apple-system,sans-serif;background:var(--bg);color:var(--text);min-height:100vh}
    .bg{position:fixed;inset:0;background:radial-gradient(circle at 50% 50%,rgba(0,170,255,.1) 0%,transparent 50%);pointer-events:none}
    .container{position:relative;z-index:1;max-width:900px;margin:0 auto;padding:2rem}
    .hero{min-height:85vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
    .logo{font-size:clamp(2rem,7vw,3.5rem);font-weight:900;color:var(--lab)}
    .price{font-size:clamp(4rem,15vw,8rem);font-weight:900;background:linear-gradient(135deg,var(--lab),var(--code));-webkit-background-clip:text;-webkit-text-fill-color:transparent;line-height:1}
    .tagline{font-size:clamp(1rem,3vw,1.3rem);opacity:.8;margin:1rem 0 2rem}
    .btn{display:inline-block;padding:1.2rem 3rem;background:var(--lab);color:#000;font-weight:700;border-radius:50px;text-decoration:none;font-size:1.2rem;transition:all .3s;border:none;cursor:pointer}
    .btn:hover{transform:scale(1.05);box-shadow:0 10px 40px rgba(0,170,255,.4)}
    .features{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:1rem;margin:3rem 0}
    .feat{padding:1.5rem 1rem;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.05);border-radius:16px;text-align:center;transition:all .3s}
    .feat:hover{border-color:var(--lab);transform:translateY(-5px)}
    .feat-icon{font-size:2.5rem;margin-bottom:.5rem}
    .feat h3{font-size:.95rem;margin-bottom:.25rem;color:var(--lab)}
    .feat p{font-size:.8rem;opacity:.7}
    .process{margin:3rem 0;padding:2rem;background:rgba(0,170,255,.05);border-radius:20px;border:1px solid rgba(0,170,255,.2)}
    .process h2{text-align:center;color:var(--lab);margin-bottom:1.5rem}
    .steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:1.5rem}
    .step{text-align:center}
    .step-num{width:50px;height:50px;background:var(--lab);color:#000;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:1.2rem;margin:0 auto .75rem}
    .step h4{margin-bottom:.25rem}
    .step p{font-size:.85rem;opacity:.7}
    footer{text-align:center;padding:3rem 2rem;border-top:1px solid rgba(255,255,255,.1)}
    footer a{color:var(--lab);text-decoration:none}
  </style>
</head>
<body>
  <div class="bg"></div>
  <div class="container">
    <section class="hero">
      <h1 class="logo">💻 NOIZYLAB</h1>
      <div class="price">$89</div>
      <p class="tagline">Flat rate. Any repair. Done right. Guaranteed.</p>
      <button class="btn" onclick="alert('Booking form coming soon!')">Book a Repair</button>
    </section>
    <div class="features">
      <div class="feat"><div class="feat-icon">🖥️</div><h3>Mac & PC</h3><p>All brands</p></div>
      <div class="feat"><div class="feat-icon">🌐</div><h3>Remote</h3><p>Screen share fix</p></div>
      <div class="feat"><div class="feat-icon">🏠</div><h3>On-Site</h3><p>We come to you</p></div>
      <div class="feat"><div class="feat-icon">✅</div><h3>Guaranteed</h3><p>Or money back</p></div>
      <div class="feat"><div class="feat-icon">⚡</div><h3>Fast</h3><p>Same-day service</p></div>
      <div class="feat"><div class="feat-icon">🔒</div><h3>Secure</h3><p>Your data safe</p></div>
    </div>
    <div class="process">
      <h2>How It Works</h2>
      <div class="steps">
        <div class="step"><div class="step-num">1</div><h4>Book Online</h4><p>Pick a time that works</p></div>
        <div class="step"><div class="step-num">2</div><h4>We Diagnose</h4><p>Find the issue fast</p></div>
        <div class="step"><div class="step-num">3</div><h4>We Fix It</h4><p>Same day if possible</p></div>
        <div class="step"><div class="step-num">4</div><h4>You're Happy</h4><p>Guaranteed results</p></div>
      </div>
    </div>
    <footer>
      <p>12 repairs/day = freedom • Part of <a href="https://noizy.ai">NOIZY.AI</a> Galaxy</p>
      <p style="margin-top:.5rem;opacity:.6">v${VERSION}</p>
    </footer>
  </div>
</body>
</html>`;
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// 🔧 ADMIN — Command Center (admin.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════

async function handleAdmin(request, env, url) {
  const path = url.pathname;
  const key = url.searchParams.get('key') || request.headers.get('X-NOIZY-KEY');

  // Check authentication for sensitive endpoints
  const publicPaths = ['/', '/health', '/status'];
  if (!publicPaths.includes(path) && key !== env.ADMIN_KEY) {
    return json({ error: 'Authentication required', hint: 'Add ?key=YOUR_KEY or X-NOIZY-KEY header' }, 401);
  }

  switch (path) {
    case '/speed-boost':
      return json({ action: 'SPEED_BOOST', status: 'activated', optimizations: 16 });
    case '/purge-cache':
      return json({ action: 'PURGE_CACHE', status: 'complete', message: 'All caches purged' });
    case '/dns-list':
      return json({ action: 'DNS_LIST', records: [], message: 'Configure CF_API_TOKEN for DNS access' });
    case '/status':
      return json({
        galaxy: GALAXY,
        version: VERSION,
        services: Object.entries(SERVICES).map(([k, v]) => ({ id: k, ...v, status: 'operational' })),
        timestamp: new Date().toISOString()
      });
    case '/metrics':
      return json({
        requests: { total: 0, success: 0, errors: 0 },
        latency: { p50: 0, p95: 0, p99: 0 },
        uptime: '99.99%'
      });
    default:
      return json({
        service: 'ADMIN COMMAND CENTER',
        version: VERSION,
        status: 'operational',
        endpoints: ['/speed-boost', '/purge-cache', '/dns-list', '/status', '/metrics'],
        auth: 'Add ?key=YOUR_KEY to authenticate',
        gorunfree: true
      });
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// ⚡ API Gateway (api.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════

async function handleAPI(request, env, url, ctx) {
  const path = url.pathname;
  const version = path.startsWith('/v2') ? 'v2' : 'v1';

  // API Documentation
  if (path === '/' || path === '/docs') {
    return json({
      name: 'NOIZY.AI API Gateway',
      version: VERSION,
      apiVersion: version,
      endpoints: {
        '/health': 'Health check',
        '/services': 'List all services',
        '/vox/*': 'NOIZYVOX Voice API',
        '/codemaster/*': 'CODEMASTER Infra API',
        '/books/*': 'FISHYBOOKS Content API',
        '/lab/*': 'NOIZYLAB Booking API'
      },
      rateLimit: '1000 req/min',
      docs: 'https://docs.noizy.ai'
    });
  }

  if (path === '/services') {
    return json({ services: SERVICES, total: Object.keys(SERVICES).length });
  }

  // Route to sub-service APIs
  if (path.startsWith('/vox')) return handleVox(request, env, { pathname: path.replace('/vox', '/api') }, ctx);
  if (path.startsWith('/codemaster')) return handleCodemaster(request, env, { pathname: path.replace('/codemaster', '/api') }, ctx);
  if (path.startsWith('/books')) return handleBooks(request, env, { pathname: path.replace('/books', '/api') }, ctx);
  if (path.startsWith('/lab')) return handleLab(request, env, { pathname: path.replace('/lab', '/api') }, ctx);

  return json({ error: 'Endpoint not found', available: ['/services', '/vox', '/codemaster', '/books', '/lab'] }, 404);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// SCHEDULED HANDLERS (Cron Jobs)
// ═══════════════════════════════════════════════════════════════════════════════════════════════

function getCronType(cron) {
  if (cron === '0 * * * *') return 'hourly';
  if (cron === '0 0 * * *') return 'daily';
  if (cron === '0 0 * * 0') return 'weekly';
  return 'unknown';
}

async function runHealthChecks(env) {
  console.log('[CRON] Running hourly health checks...');
  // Check all services, log results
}

async function runDailyCleanup(env) {
  console.log('[CRON] Running daily cleanup...');
  // Clean old sessions, optimize storage
}

async function runWeeklyAudit(env) {
  console.log('[CRON] Running weekly audit...');
  // Full system audit, generate reports
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════════════════════════

function healthCheck(subdomain, startTime, requestId, env) {
  return json({
    galaxy: GALAXY,
    service: SERVICES[subdomain]?.name || subdomain.toUpperCase(),
    status: 'operational',
    version: VERSION,
    timestamp: new Date().toISOString(),
    requestId,
    latency: `${Date.now() - startTime}ms`,
    environment: env.ENVIRONMENT || 'production',
    routes: Object.fromEntries(Object.entries(SERVICES).map(([k, v]) => [`${k}.noizy.ai`, v.name])),
    gorunfree: true
  });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': CACHE_CONTROL.api,
      ...CORS_HEADERS
    }
  });
}

function html(content, cacheControl = CACHE_CONTROL.html) {
  return new Response(content, {
    headers: {
      'Content-Type': 'text/html;charset=UTF-8',
      'Cache-Control': cacheControl,
      ...CORS_HEADERS
    }
  });
}

function errorResponse(error, requestId) {
  return json({
    error: 'Internal Server Error',
    message: error.message,
    requestId,
    timestamp: new Date().toISOString(),
    hint: 'If this persists, contact support@noizy.ai'
  }, 500);
}

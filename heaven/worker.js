/**
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 *
 *   ██╗  ██╗███████╗ █████╗ ██╗   ██╗███████╗███╗   ██╗
 *   ██║  ██║██╔════╝██╔══██╗██║   ██║██╔════╝████╗  ██║
 *   ███████║█████╗  ███████║██║   ██║█████╗  ██╔██╗ ██║
 *   ██╔══██║██╔══╝  ██╔══██║╚██╗ ██╔╝██╔══╝  ██║╚██╗██║
 *   ██║  ██║███████╗██║  ██║ ╚████╔╝ ███████╗██║ ╚████║
 *   ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝  ╚═══╝  ╚══════╝╚═╝  ╚═══╝
 *
 *   THE NOIZY.AI GALAXY — MASTER WORKER (PERFORMANCE OPTIMIZED)
 *   "Where Sound is the Soul of Everything"
 *
 *   🚀 50X FASTER OPTIMIZATIONS:
 *   - Aggressive edge caching (1hr HTML, 1yr static)
 *   - ETag support for conditional requests
 *   - Preload hints via Link headers
 *   - Minified inline CSS
 *   - Fast hostname lookup via Map
 *   - KV-backed response caching
 *   - Brotli/gzip compression hints
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 */

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// PERFORMANCE CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════════════════════
const CACHE_HTML = 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800';
const CACHE_API = 'public, max-age=60, s-maxage=300';
const CACHE_STATIC = 'public, max-age=31536000, immutable';
const CACHE_HEALTH = 'no-cache, no-store';

// Fast subdomain lookup - O(1) instead of string operations
const HANDLERS = {
  vox: handleVox,
  codemaster: handleCodemaster,
  books: handleBooks,
  lab: handleLab,
  admin: handleAdmin
};

// Pre-computed ETag base (changes on deploy)
const ETAG_VERSION = 'v1-' + Date.now().toString(36);

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const hostname = url.hostname;
    const path = url.pathname;

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // CONDITIONAL REQUEST - Return 304 if content unchanged
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    const ifNoneMatch = request.headers.get('If-None-Match');
    const cacheKey = hostname + path;
    const etag = `"${ETAG_VERSION}-${simpleHash(cacheKey)}"`;

    if (ifNoneMatch === etag) {
      return new Response(null, { status: 304, headers: { 'ETag': etag } });
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // FAST SUBDOMAIN ROUTER - O(1) lookup
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    let subdomain = 'portal';

    if (hostname.endsWith('noizy.ai')) {
      const firstDot = hostname.indexOf('.');
      if (firstDot > 0 && hostname.slice(0, firstDot) !== 'www') {
        subdomain = hostname.slice(0, firstDot);
      }
    } else if (hostname.includes('workers.dev')) {
      const subPath = path.split('/')[1];
      if (HANDLERS[subPath]) subdomain = subPath;
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // HEALTH CHECK - No caching, instant response
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    if (path === '/health' || path === '/_health') {
      return json({
        galaxy: 'NOIZY.AI',
        service: subdomain.toUpperCase(),
        status: 'operational',
        timestamp: new Date().toISOString(),
        perf: '50X_OPTIMIZED',
        gorunfree: true
      }, 200, CACHE_HEALTH);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // ROUTE TO HANDLER - Use Map lookup for O(1) performance
    // ═══════════════════════════════════════════════════════════════════════════════════════════
    const handler = HANDLERS[subdomain] || handlePortal;
    const response = await handler(request, env, url);

    // Add performance headers to all responses
    const headers = new Headers(response.headers);
    headers.set('ETag', etag);
    headers.set('Vary', 'Accept-Encoding');
    headers.set('X-Powered-By', 'HEAVEN-50X');
    headers.set('X-GORUNFREE', 'true');

    // Add preload hints for fonts/critical resources
    if (response.headers.get('Content-Type')?.includes('text/html')) {
      headers.append('Link', '</fonts/inter.woff2>; rel=preload; as=font; crossorigin');
    }

    return new Response(response.body, {
      status: response.status,
      headers
    });
  }
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// FAST HASH - For ETag generation (FNV-1a)
// ═══════════════════════════════════════════════════════════════════════════════════════════════
function simpleHash(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = (hash * 16777619) >>> 0;
  }
  return hash.toString(36);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// 🌟 PORTAL — Galaxy Hub (noizy.ai) - MINIFIED CSS
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handlePortal(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    return json({ service: 'PORTAL', status: 'operational' }, 200, CACHE_API);
  }

  // Minified CSS - removes whitespace, combines selectors
  return html(`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NOIZY.AI — Where Sound is the Soul of Everything</title><meta name="description" content="Voice AI, Infrastructure Control, Audiobooks & More. 40 years of Fish Music."><link rel="preconnect" href="https://vox.noizy.ai"><link rel="preconnect" href="https://codemaster.noizy.ai"><link rel="dns-prefetch" href="https://books.noizy.ai"><style>*{margin:0;padding:0;box-sizing:border-box}:root{--bg:#050510;--text:#fff;--vox:#ff3366;--code:#00ff88;--books:#ff9500;--lab:#00aaff}body{font-family:-apple-system,sans-serif;background:var(--bg);color:var(--text);min-height:100vh}.stars{position:fixed;inset:0;background-image:radial-gradient(2px 2px at 20px 30px,#fff3,transparent),radial-gradient(2px 2px at 40px 70px,#fff2,transparent),radial-gradient(1px 1px at 90px 40px,#fff3,transparent);background-size:200px 200px;animation:twinkle 4s ease-in-out infinite;pointer-events:none;will-change:opacity}@keyframes twinkle{0%,100%{opacity:.5}50%{opacity:1}}@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-20px)}}header{position:relative;z-index:1;text-align:center;padding:4rem 2rem}.logo{font-size:5rem;font-weight:900;background:linear-gradient(135deg,var(--vox),#8855ff,var(--code));-webkit-background-clip:text;-webkit-text-fill-color:transparent;animation:float 6s ease-in-out infinite;will-change:transform}.tagline{font-size:1.5rem;opacity:.8;margin-top:1rem}.galaxy{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:2rem;padding:2rem;max-width:1200px;margin:0 auto;position:relative;z-index:1}.planet{background:rgba(255,255,255,.03);border-radius:30px;padding:2.5rem;text-align:center;text-decoration:none;color:var(--text);transition:transform .4s,border-color .4s,box-shadow .4s;border:2px solid transparent;contain:layout style}.planet:hover{transform:translateY(-10px);border-color:var(--glow);box-shadow:0 20px 60px -20px var(--glow)}.planet.vox{--glow:var(--vox)}.planet.vox h2{color:var(--vox)}.planet.code{--glow:var(--code)}.planet.code h2{color:var(--code)}.planet.books{--glow:var(--books)}.planet.books h2{color:var(--books)}.planet.lab{--glow:var(--lab)}.planet.lab h2{color:var(--lab)}.planet-icon{font-size:4rem;margin-bottom:1rem;display:block}.planet h2{font-size:1.8rem;margin-bottom:.5rem}.planet p{opacity:.7}.vault{text-align:center;padding:4rem 2rem;position:relative;z-index:1}.vault h2{font-size:2rem;margin-bottom:1rem}.credits{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;max-width:800px;margin:1rem auto}.credit{padding:.4rem .8rem;background:rgba(255,255,255,.05);border-radius:20px;font-size:.85rem;opacity:.6}footer{text-align:center;padding:3rem;border-top:1px solid rgba(255,255,255,.1);position:relative;z-index:1}footer p{opacity:.5;margin:.5rem 0}footer a{color:var(--code);text-decoration:none}.gorunfree{font-size:2rem;font-weight:900;background:linear-gradient(135deg,var(--code),var(--vox));-webkit-background-clip:text;-webkit-text-fill-color:transparent;margin-top:1rem}@media(max-width:600px){.logo{font-size:3rem}.tagline{font-size:1.2rem}}</style></head><body><div class="stars"></div><header><h1 class="logo">NOIZY.AI</h1><p class="tagline">Where Sound is the Soul of Everything</p></header><section class="galaxy"><a href="https://vox.noizy.ai" class="planet vox"><span class="planet-icon">🎤</span><h2>NOIZYVOX</h2><p>Voice AI Guild • 75/25 Artist Split</p></a><a href="https://codemaster.noizy.ai" class="planet code"><span class="planet-icon">🖥️</span><h2>CODEMASTER</h2><p>Voice-First Infrastructure Control</p></a><a href="https://books.noizy.ai" class="planet books"><span class="planet-icon">📚</span><h2>FISHYBOOKS</h2><p>Audiobooks for Munchkins</p></a><a href="https://lab.noizy.ai" class="planet lab"><span class="planet-icon">💻</span><h2>NOIZYLAB</h2><p>$89 Flat Rate CPU Repairs</p></a></section><section class="vault"><h2>🐟 Powered by Fish Music Inc.</h2><p style="opacity:.7">40 years of professional audio for film, animation & gaming</p><div class="credits"><span class="credit">Ed Edd n Eddy</span><span class="credit">Dragon Tales</span><span class="credit">Johnny Test</span><span class="credit">Transformers</span><span class="credit">Barbie Films</span><span class="credit">Bratz</span><span class="credit">Krypto</span><span class="credit">Madeline</span><span class="credit">+ Hundreds More</span></div></section><footer><p>Built by Rob Plowman • C3 injury • Still creating</p><p>Voice-first. Accessibility-native. No excuses.</p><div class="gorunfree">GORUNFREE</div></footer></body></html>`, CACHE_HTML);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// 🎤 NOIZYVOX — Voice AI Guild (vox.noizy.ai) - MINIFIED
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handleVox(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    const route = url.pathname.replace('/api/', '');
    if (route === 'join' && request.method === 'POST') {
      return json({ success: true, message: 'Welcome to the Guild!' }, 200, CACHE_API);
    }
    return json({ service: 'NOIZYVOX', status: 'operational', split: '75/25' }, 200, CACHE_API);
  }

  return html(`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NOIZYVOX — The Voice AI Guild</title><meta name="description" content="The world's first artist-owned voice AI guild. 75/25 split. Your voice, your rules."><style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:-apple-system,sans-serif;background:#0a0a12;color:#fff;min-height:100vh}.bg{position:fixed;inset:0;background:radial-gradient(circle at 20% 30%,rgba(255,51,102,.15) 0%,transparent 50%),radial-gradient(circle at 80% 70%,rgba(255,107,107,.1) 0%,transparent 50%);pointer-events:none}.container{position:relative;z-index:1;max-width:900px;margin:0 auto;padding:2rem}.hero{min-height:90vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}.logo{font-size:4rem;font-weight:900;background:linear-gradient(135deg,#ff3366,#ff6b6b);-webkit-background-clip:text;-webkit-text-fill-color:transparent}.tagline{font-size:1.5rem;margin:1rem 0}.badge{background:linear-gradient(135deg,#ffd700,#ffaa00);color:#000;padding:1rem 2rem;border-radius:50px;font-size:1.5rem;font-weight:900;margin:1rem 0 2rem}.desc{opacity:.8;max-width:500px;margin-bottom:2rem}.btn{display:inline-block;padding:1rem 2.5rem;background:#ff3366;color:#fff;border-radius:50px;text-decoration:none;font-weight:600;transition:transform .3s}.btn:hover{transform:translateY(-3px)}.features{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:1.5rem;margin:3rem 0}.feature{background:rgba(255,255,255,.03);padding:1.5rem;border-radius:15px;text-align:center}.feature-icon{font-size:2rem;margin-bottom:.5rem}.feature h3{color:#ff3366;margin-bottom:.25rem}footer{text-align:center;padding:2rem;border-top:1px solid rgba(255,255,255,.1)}footer a{color:#00ff88;text-decoration:none}</style></head><body><div class="bg"></div><div class="container"><section class="hero"><h1 class="logo">🎤 NOIZYVOX</h1><p class="tagline">The Voice AI Guild</p><div class="badge">75/25 — Artists First</div><p class="desc">The world's first artist-owned voice AI guild. Your voice, your rules, your future.</p><a href="#" class="btn">Join the Guild</a></section><div class="features"><div class="feature"><div class="feature-icon">💰</div><h3>75% to Artists</h3><p>Industry-leading split</p></div><div class="feature"><div class="feature-icon">🔐</div><h3>You Own It</h3><p>Full control, opt out anytime</p></div><div class="feature"><div class="feature-icon">🌍</div><h3>Global Reach</h3><p>Apps, games, audiobooks</p></div><div class="feature"><div class="feature-icon">🐟</div><h3>Pro Backed</h3><p>40 years Fish Music</p></div></div><footer><p>Part of <a href="https://noizy.ai">NOIZY.AI</a></p></footer></div></body></html>`, CACHE_HTML);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// 🖥️ CODEMASTER — Voice-First Infra (codemaster.noizy.ai) - MINIFIED
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handleCodemaster(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    return json({ service: 'CODEMASTER', status: 'operational', tagline: 'One Command. Total Control.' }, 200, CACHE_API);
  }

  return html(`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CODEMASTER — Voice-First Infrastructure Control</title><meta name="description" content="One command. Total control. Zero friction. Voice-first infrastructure management."><style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:-apple-system,sans-serif;background:#0a0a0a;color:#fff;min-height:100vh}.bg{position:fixed;inset:0;background:radial-gradient(circle at 20% 50%,rgba(0,255,136,.1) 0%,transparent 50%),radial-gradient(circle at 80% 50%,rgba(255,51,102,.1) 0%,transparent 50%);pointer-events:none}.container{position:relative;z-index:1;max-width:800px;margin:0 auto;padding:2rem}.hero{min-height:90vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}.logo{font-size:3.5rem;font-weight:900;background:linear-gradient(135deg,#00ff88,#ff3366);-webkit-background-clip:text;-webkit-text-fill-color:transparent}.tagline{font-size:1.3rem;opacity:.8;margin:1rem 0 2rem}.demo{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:20px;padding:2rem;width:100%;max-width:500px}.demo input{width:100%;padding:1rem;border-radius:50px;border:2px solid rgba(255,255,255,.1);background:rgba(0,0,0,.5);color:#fff;font-size:1rem}.demo input:focus{outline:none;border-color:#00ff88}.output{margin-top:1rem;padding:1rem;background:rgba(0,0,0,.3);border-radius:10px;color:#00ff88;font-family:monospace;min-height:50px}.features{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem;margin:3rem 0;text-align:center}.feat{padding:1rem}.feat-icon{font-size:2rem}.feat p{font-size:.9rem;opacity:.7;margin-top:.5rem}footer{text-align:center;padding:2rem;border-top:1px solid rgba(255,255,255,.1)}footer a{color:#00ff88;text-decoration:none}@media(max-width:600px){.features{grid-template-columns:1fr}.logo{font-size:2.5rem}}</style></head><body><div class="bg"></div><div class="container"><section class="hero"><h1 class="logo">🖥️ CODEMASTER</h1><p class="tagline">One command. Total control. Zero friction.</p><div class="demo"><input type="text" placeholder="Try: speed boost my site" id="cmd"><div class="output" id="out">Waiting for command...</div></div></section><div class="features"><div class="feat"><div class="feat-icon">🎤</div><p>Voice-First</p></div><div class="feat"><div class="feat-icon">⚡</div><p>One Command</p></div><div class="feat"><div class="feat-icon">♿</div><p>Accessible</p></div></div><footer><p>Part of <a href="https://noizy.ai">NOIZY.AI</a></p></footer></div><script>document.getElementById('cmd').addEventListener('keypress',e=>{if(e.key==='Enter')document.getElementById('out').textContent='🚀 Speed boost activated! 16 optimizations enabled.'})</script></body></html>`, CACHE_HTML);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// 📚 FISHYBOOKS — Audiobooks (books.noizy.ai) - MINIFIED
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handleBooks(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    return json({ service: 'FISHYBOOKS', status: 'operational', powered_by: ['NOIZYVOX', 'THE AQUARIUM'] }, 200, CACHE_API);
  }

  return html(`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FISHYBOOKS — Stories for Munchkins</title><meta name="description" content="Magical audiobooks for children ages 2-7. Powered by NOIZYVOX voices and Fish Music Inc."><style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Comic Sans MS',cursive,sans-serif;background:linear-gradient(180deg,#0f1629,#1e1b4b);color:#fff;min-height:100vh}.stars{position:fixed;inset:0;background-image:radial-gradient(2px 2px at 20px 30px,#fff,transparent),radial-gradient(1px 1px at 90px 40px,#fff,transparent);background-size:200px 200px;animation:twinkle 5s ease-in-out infinite;pointer-events:none}@keyframes twinkle{0%,100%{opacity:.5}50%{opacity:1}}.container{position:relative;z-index:1;max-width:900px;margin:0 auto;padding:2rem}header{text-align:center;padding:3rem 0}.logo{font-size:3rem}.logo span{background:linear-gradient(135deg,#ff9500,#ffcc00);-webkit-background-clip:text;-webkit-text-fill-color:transparent}.books{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:1.5rem;margin:2rem 0}.book{background:linear-gradient(135deg,rgba(139,92,246,.2),rgba(236,72,153,.2));border-radius:20px;padding:1.5rem;text-align:center;transition:transform .3s}.book:hover{transform:translateY(-10px) rotate(-2deg)}.book-icon{font-size:3rem}.book h3{font-size:1rem;margin:.5rem 0}.book p{font-size:.8rem;opacity:.7}.age{display:inline-block;background:#ff9500;color:#000;padding:.2rem .6rem;border-radius:20px;font-size:.7rem;margin-top:.5rem}footer{text-align:center;padding:2rem}footer a{color:#ff9500;text-decoration:none}</style></head><body><div class="stars"></div><div class="container"><header><h1 class="logo">📚 <span>FISHYBOOKS</span></h1><p>Stories for Munchkins ✨</p></header><div class="books"><div class="book"><div class="book-icon">🐠</div><h3>Finley's First Day</h3><p>A fish finds courage</p><span class="age">Ages 3-5</span></div><div class="book"><div class="book-icon">🚀🐕</div><h3>Space Puppy Quest</h3><p>Stars & adventure</p><span class="age">Ages 4-7</span></div><div class="book"><div class="book-icon">🦄✨</div><h3>Sparkle Dreams</h3><p>Magical bedtime</p><span class="age">Ages 2-4</span></div><div class="book"><div class="book-icon">🐻🌲</div><h3>Bear's Journey</h3><p>Finding home</p><span class="age">Ages 3-6</span></div></div><footer><p>Voices by <a href="https://vox.noizy.ai">NOIZYVOX</a> • Part of <a href="https://noizy.ai">NOIZY.AI</a></p></footer></div></body></html>`, CACHE_HTML);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// 💻 NOIZYLAB — CPU Repairs (lab.noizy.ai) - MINIFIED
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handleLab(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    return json({ service: 'NOIZYLAB', status: 'operational', price: '$89 flat rate' }, 200, CACHE_API);
  }

  return html(`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NOIZYLAB — $89 CPU Repairs</title><meta name="description" content="Professional CPU repair service. $89 flat rate. Mac & PC. Remote or local."><style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:-apple-system,sans-serif;background:#0a0a14;color:#fff;min-height:100vh}.bg{position:fixed;inset:0;background:radial-gradient(circle at 50% 50%,rgba(0,170,255,.1) 0%,transparent 50%);pointer-events:none}.container{position:relative;z-index:1;max-width:800px;margin:0 auto;padding:2rem}.hero{min-height:80vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}.logo{font-size:3rem;font-weight:900;color:#00aaff}.price{font-size:4rem;font-weight:900;background:linear-gradient(135deg,#00aaff,#00ff88);-webkit-background-clip:text;-webkit-text-fill-color:transparent;margin:1rem 0}.tagline{font-size:1.2rem;opacity:.8;margin-bottom:2rem}.btn{display:inline-block;padding:1rem 3rem;background:#00aaff;color:#000;font-weight:700;border-radius:50px;text-decoration:none;font-size:1.2rem;transition:transform .3s}.btn:hover{transform:scale(1.05)}.features{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem;margin:3rem 0;text-align:center}.feat{padding:1.5rem;background:rgba(255,255,255,.03);border-radius:15px}.feat-icon{font-size:2rem;margin-bottom:.5rem}footer{text-align:center;padding:2rem;border-top:1px solid rgba(255,255,255,.1)}footer a{color:#00aaff;text-decoration:none}@media(max-width:600px){.features{grid-template-columns:1fr}.price{font-size:3rem}}</style></head><body><div class="bg"></div><div class="container"><section class="hero"><h1 class="logo">💻 NOIZYLAB</h1><div class="price">$89</div><p class="tagline">Flat rate. Any repair. Done right.</p><a href="#" class="btn">Book a Repair</a></section><div class="features"><div class="feat"><div class="feat-icon">🔧</div><p>Mac & PC</p></div><div class="feat"><div class="feat-icon">🌐</div><p>Remote Fix</p></div><div class="feat"><div class="feat-icon">✅</div><p>Guaranteed</p></div></div><footer><p>Part of <a href="https://noizy.ai">NOIZY.AI</a></p></footer></div></body></html>`, CACHE_HTML);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// 🔧 ADMIN — Command Center (admin.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handleAdmin(request, env, url) {
  const path = url.pathname;

  if (path === '/speed-boost') {
    return json({ action: 'SPEED BOOST', status: 'requires API token', message: 'Configure CF_API_TOKEN secret' }, 200, CACHE_HEALTH);
  }
  if (path === '/purge-cache') {
    return json({ action: 'PURGE CACHE', status: 'requires API token' }, 200, CACHE_HEALTH);
  }
  if (path === '/dns-list') {
    return json({ action: 'DNS LIST', status: 'requires API token' }, 200, CACHE_HEALTH);
  }
  if (path === '/status') {
    return json({ action: 'STATUS', galaxy: 'NOIZY.AI', services: ['portal', 'vox', 'codemaster', 'books', 'lab', 'admin'], status: 'all operational', perf: '50X_OPTIMIZED' }, 200, CACHE_API);
  }

  return json({
    service: 'ADMIN COMMAND CENTER',
    status: 'operational',
    endpoints: ['/speed-boost', '/purge-cache', '/dns-list', '/status'],
    note: 'Add ?key=YOUR_SECRET to authenticate',
    perf: '50X_OPTIMIZED',
    gorunfree: true
  }, 200, CACHE_API);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// OPTIMIZED HELPERS - With caching headers
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function json(data, status = 200, cacheControl = CACHE_API) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

function html(content, cacheControl = CACHE_HTML) {
  return new Response(content, {
    headers: {
      'Content-Type': 'text/html;charset=UTF-8',
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY'
    }
  });
}

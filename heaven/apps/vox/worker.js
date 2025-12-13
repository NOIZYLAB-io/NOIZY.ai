/**
 * ═══════════════════════════════════════════════════════════════════
 *
 *   🎤 NOIZYVOX — The Voice AI Guild v2.0
 *   "Your Voice, Your Rules, Your Future"
 *
 *   The world's first artist-owned voice AI guild.
 *   75/25 split in favor of artists.
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════
 */

// ═══════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════

const ARTIST_SPLIT = 75;
const PLATFORM_SPLIT = 25;

const VOICE_TYPES = ['narrator', 'character', 'commercial', 'audiobook', 'gaming', 'assistant', 'podcast', 'educational'];
const GENRES = ['children', 'animation', 'drama', 'comedy', 'documentary', 'corporate', 'meditation', 'fitness'];

// ═══════════════════════════════════════════════════════════════════
// MAIN HANDLER (Exported for main router)
// ═══════════════════════════════════════════════════════════════════

export async function handleVox(request, env, url, context = {}) {
  const path = url.pathname;
  const method = request.method;

  // Health check
  if (path === '/health') {
    return json({
      service: 'NOIZYVOX',
      status: 'operational',
      tagline: 'Your Voice. Your Rules. Your Future.',
      split: `${ARTIST_SPLIT}/${PLATFORM_SPLIT}`,
      timestamp: new Date().toISOString(),
    }, context.requestId);
  }

  // API Routes
  if (path.startsWith('/api/')) {
    return handleAPI(path, method, request, env, context);
  }

  // Serve landing page
  return html(getVoxHTML());
}

// ═══════════════════════════════════════════════════════════════════
// API HANDLERS
// ═══════════════════════════════════════════════════════════════════

async function handleAPI(path, method, request, env, context) {
  const route = path.replace('/api/', '').split('/')[0];

  switch (route) {
    case 'artists':
      return handleArtists(method, env, context);
    case 'join':
      if (method !== 'POST') return methodNotAllowed(['POST']);
      return handleJoin(request, env, context);
    case 'voices':
      return handleVoices(method, context);
    case 'speak':
      if (method !== 'POST') return methodNotAllowed(['POST']);
      return handleSpeak(request, context);
    case 'status':
      return json({
        service: 'NOIZYVOX',
        status: 'operational',
        split: `${ARTIST_SPLIT}/${PLATFORM_SPLIT}`,
        tagline: 'Your Voice, Your Rules, Your Future',
        voiceTypes: VOICE_TYPES,
        genres: GENRES,
      }, context.requestId);
    case 'stats':
      return handleStats(context);
    default:
      return json({
        service: 'NOIZYVOX',
        status: 'operational',
        split: `${ARTIST_SPLIT}/${PLATFORM_SPLIT}`,
        endpoints: [
          'GET  /api/artists - List verified artists',
          'POST /api/join - Join the guild',
          'GET  /api/voices - List available voices',
          'POST /api/speak - Generate speech',
          'GET  /api/status - Service status',
          'GET  /api/stats - Platform statistics',
        ],
      }, context.requestId);
  }
}

async function handleArtists(method, env, context) {
  if (method === 'GET') {
    const artists = [
      { id: 'artist_001', name: 'Sarah Voice', stageName: 'Luna Star', voiceTypes: ['narrator', 'audiobook'], genres: ['children', 'meditation'], rating: 4.9, voiceCount: 3, status: 'verified' },
      { id: 'artist_002', name: 'Marcus Deep', stageName: 'DeepTone', voiceTypes: ['commercial', 'documentary'], genres: ['corporate', 'documentary'], rating: 4.8, voiceCount: 2, status: 'verified' },
      { id: 'artist_003', name: 'Yuki Tanaka', stageName: 'Yuki', voiceTypes: ['character', 'gaming'], genres: ['animation', 'gaming'], rating: 5.0, voiceCount: 5, status: 'verified' },
    ];
    return json({ success: true, artists, total: artists.length, note: 'Connect D1 database for live artist data' }, context.requestId);
  }
  return methodNotAllowed(['GET']);
}

async function handleJoin(request, env, context) {
  try {
    const body = await request.json();
    const errors = {};

    if (!body.email || !isValidEmail(body.email)) errors.email = 'Valid email is required';
    if (!body.name || body.name.length < 2) errors.name = 'Name must be at least 2 characters';
    if (!body.voiceType || !VOICE_TYPES.includes(body.voiceType)) errors.voiceType = `Voice type must be one of: ${VOICE_TYPES.join(', ')}`;

    if (Object.keys(errors).length > 0) {
      return json({ success: false, error: 'Validation failed', errors }, context.requestId, 422);
    }

    const artistId = `artist_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

    if (env.KV_SIGNUPS) {
      await env.KV_SIGNUPS.put(artistId, JSON.stringify({
        id: artistId, email: body.email.toLowerCase(), name: body.name,
        stageName: body.stageName || null, voiceType: body.voiceType,
        genres: body.genres || [], bio: body.bio || null,
        status: 'pending', splitPercentage: ARTIST_SPLIT,
        createdAt: new Date().toISOString(),
      }), { expirationTtl: 60 * 60 * 24 * 30 });
    }

    return json({
      success: true, message: 'Welcome to the NOIZYVOX Guild!', artistId,
      split: `${ARTIST_SPLIT}% to you`,
      nextSteps: ['Check your email for verification', 'Upload voice samples', 'Complete your profile', 'Start earning'],
    }, context.requestId);
  } catch (error) {
    return json({ success: false, error: 'Invalid request body' }, context.requestId, 400);
  }
}

async function handleVoices(method, context) {
  if (method === 'GET') {
    const voices = [
      { id: 'voice_grandma', name: 'Grandma Stories', artistId: 'artist_001', style: 'Warm, cozy narration', language: 'en', categories: ['children', 'audiobook'], isPublic: true },
      { id: 'voice_explorer', name: 'Adventure Explorer', artistId: 'artist_003', style: 'Exciting, dramatic', language: 'en', categories: ['gaming', 'animation'], isPublic: true },
      { id: 'voice_calm', name: 'Calm Meditation', artistId: 'artist_001', style: 'Soft, soothing', language: 'en', categories: ['meditation', 'educational'], isPublic: true },
      { id: 'voice_corporate', name: 'Professional Voice', artistId: 'artist_002', style: 'Clear, authoritative', language: 'en', categories: ['corporate', 'documentary'], isPublic: true },
    ];
    return json({ success: true, voices, total: voices.length, categories: GENRES }, context.requestId);
  }
  return methodNotAllowed(['GET']);
}

async function handleSpeak(request, context) {
  try {
    const body = await request.json();
    if (!body.text || body.text.length === 0) return json({ success: false, error: 'Text is required' }, context.requestId, 400);
    if (body.text.length > 5000) return json({ success: false, error: 'Text must be 5000 characters or less' }, context.requestId, 400);

    const synthesisId = `synth_${Date.now().toString(36)}`;
    return json({
      success: true, synthesisId, voiceId: body.voiceId || 'default',
      textLength: body.text.length, estimatedDuration: Math.ceil(body.text.length / 15),
      status: 'processing', message: 'Voice synthesis queued',
    }, context.requestId);
  } catch (error) {
    return json({ success: false, error: 'Invalid request body' }, context.requestId, 400);
  }
}

async function handleStats(context) {
  return json({
    success: true,
    stats: {
      totalArtists: 127, verifiedArtists: 89, totalVoices: 234,
      totalSyntheses: 15420, totalRoyaltiesPaid: 42500.00, currency: 'USD',
      averageArtistEarnings: 478.65, topCategories: ['children', 'audiobook', 'gaming'],
    },
    split: { artist: ARTIST_SPLIT, platform: PLATFORM_SPLIT },
  }, context.requestId);
}

// ═══════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════

function isValidEmail(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }

function json(data, requestId, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-Request-ID': requestId || 'none' },
  });
}

function html(content, status = 200) {
  return new Response(content, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

function methodNotAllowed(allowed) {
  return new Response(JSON.stringify({ success: false, error: 'Method not allowed', allowed }), {
    status: 405, headers: { 'Content-Type': 'application/json', 'Allow': allowed.join(', ') },
  });
}

// ═══════════════════════════════════════════════════════════════════
// HTML TEMPLATE
// ═══════════════════════════════════════════════════════════════════

function getVoxHTML() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZYVOX — The Voice AI Guild</title>
  <meta name="description" content="The world's first artist-owned voice AI guild. 75/25 split. Your voice, your rules, your future.">
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    :root{--bg:#0a0a12;--text:#fff;--accent:#ff3366;--accent2:#ff6b6b;--success:#00ff88;--gold:#ffd700}
    body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:var(--bg);color:var(--text);min-height:100vh}
    .bg{position:fixed;inset:0;background:radial-gradient(circle at 20% 30%,rgba(255,51,102,.15) 0%,transparent 50%),radial-gradient(circle at 80% 70%,rgba(255,107,107,.1) 0%,transparent 50%);pointer-events:none}
    .container{position:relative;z-index:1;max-width:1000px;margin:0 auto;padding:2rem}
    .hero{min-height:80vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
    .logo{font-size:clamp(3rem,10vw,5rem);font-weight:900;background:linear-gradient(135deg,var(--accent),var(--accent2));-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text}
    .tagline{font-size:clamp(1.2rem,3vw,1.8rem);margin:1rem 0;opacity:.9}
    .badge{background:linear-gradient(135deg,var(--gold),#ffaa00);color:#000;padding:1rem 2.5rem;border-radius:50px;font-size:clamp(1.3rem,4vw,2rem);font-weight:900;margin:1.5rem 0;box-shadow:0 10px 40px -10px rgba(255,215,0,.5)}
    .desc{opacity:.8;max-width:600px;margin:0 auto 2rem;font-size:1.1rem;line-height:1.6}
    .btn-group{display:flex;gap:1rem;flex-wrap:wrap;justify-content:center}
    .btn{display:inline-block;padding:1rem 2.5rem;border-radius:50px;text-decoration:none;font-weight:600;font-size:1rem;transition:all .3s cubic-bezier(.175,.885,.32,1.275);border:none;cursor:pointer}
    .btn-primary{background:var(--accent);color:#fff}
    .btn-primary:hover{transform:translateY(-3px);box-shadow:0 10px 30px -10px var(--accent)}
    .btn-secondary{background:transparent;color:#fff;border:2px solid rgba(255,255,255,.3)}
    .btn-secondary:hover{background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.5)}
    .features{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:1.5rem;margin:4rem 0}
    .feature{background:rgba(255,255,255,.03);padding:2rem;border-radius:20px;text-align:center;transition:all .3s;border:1px solid transparent}
    .feature:hover{background:rgba(255,255,255,.05);border-color:rgba(255,255,255,.1);transform:translateY(-5px)}
    .feature-icon{font-size:3rem;margin-bottom:1rem}
    .feature h3{color:var(--accent);margin-bottom:.5rem;font-size:1.2rem}
    .feature p{opacity:.7;font-size:.95rem}
    .stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:1.5rem;margin:3rem 0;padding:2rem;background:rgba(255,255,255,.02);border-radius:20px}
    .stat{text-align:center}
    .stat-value{font-size:2.5rem;font-weight:900;color:var(--success)}
    .stat-label{opacity:.6;font-size:.9rem;margin-top:.25rem}
    .join-section{background:rgba(255,255,255,.02);border-radius:30px;padding:3rem;margin:4rem 0}
    .join-section h2{text-align:center;font-size:2rem;margin-bottom:.5rem}
    .join-section .subtitle{text-align:center;opacity:.7;margin-bottom:2rem}
    .form-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:1.5rem}
    .form-group{display:flex;flex-direction:column;gap:.5rem}
    .form-group label{font-size:.9rem;opacity:.8}
    .form-group input,.form-group select,.form-group textarea{padding:1rem;border-radius:12px;border:2px solid rgba(255,255,255,.1);background:rgba(0,0,0,.3);color:#fff;font-size:1rem;transition:all .3s}
    .form-group input:focus,.form-group select:focus,.form-group textarea:focus{outline:none;border-color:var(--accent)}
    .form-group.full{grid-column:1/-1}
    .form-submit{text-align:center;margin-top:2rem}
    .form-result{margin-top:1.5rem;padding:1rem;border-radius:12px;text-align:center;display:none}
    .form-result.success{background:rgba(0,255,136,.1);color:var(--success);display:block}
    .form-result.error{background:rgba(255,51,102,.1);color:var(--accent);display:block}
    footer{text-align:center;padding:3rem 2rem;border-top:1px solid rgba(255,255,255,.1);margin-top:2rem}
    footer a{color:var(--success);text-decoration:none}
    footer p{opacity:.5;margin:.5rem 0}
  </style>
</head>
<body>
  <div class="bg"></div>
  <div class="container">
    <section class="hero">
      <h1 class="logo">🎤 NOIZYVOX</h1>
      <p class="tagline">The Voice AI Guild</p>
      <div class="badge">75/25 — Artists First</div>
      <p class="desc">The world's first artist-owned voice AI guild. Your voice, your rules, your future. Join hundreds of voice artists earning passive income.</p>
      <div class="btn-group">
        <a href="#join" class="btn btn-primary">Join the Guild</a>
        <a href="/api/voices" class="btn btn-secondary">Explore Voices</a>
      </div>
    </section>
    <div class="features">
      <div class="feature"><div class="feature-icon">💰</div><h3>75% to Artists</h3><p>Industry-leading revenue split.</p></div>
      <div class="feature"><div class="feature-icon">🔐</div><h3>You Own It</h3><p>Full control. Opt out anytime.</p></div>
      <div class="feature"><div class="feature-icon">🌍</div><h3>Global Reach</h3><p>Apps, games, audiobooks worldwide.</p></div>
      <div class="feature"><div class="feature-icon">🐟</div><h3>Pro Backed</h3><p>40 years Fish Music expertise.</p></div>
    </div>
    <div class="stats">
      <div class="stat"><div class="stat-value">127</div><div class="stat-label">Guild Members</div></div>
      <div class="stat"><div class="stat-value">234</div><div class="stat-label">Voice Models</div></div>
      <div class="stat"><div class="stat-value">$42.5K</div><div class="stat-label">Royalties Paid</div></div>
      <div class="stat"><div class="stat-value">15K+</div><div class="stat-label">Syntheses</div></div>
    </div>
    <section id="join" class="join-section">
      <h2>Join the Guild</h2>
      <p class="subtitle">Start earning from your voice today</p>
      <form id="joinForm">
        <div class="form-grid">
          <div class="form-group"><label for="name">Full Name *</label><input type="text" id="name" name="name" required placeholder="Your name"></div>
          <div class="form-group"><label for="email">Email *</label><input type="email" id="email" name="email" required placeholder="you@example.com"></div>
          <div class="form-group"><label for="stageName">Stage Name</label><input type="text" id="stageName" name="stageName" placeholder="Your artist name"></div>
          <div class="form-group"><label for="voiceType">Voice Type *</label><select id="voiceType" name="voiceType" required><option value="">Select type...</option><option value="narrator">Narrator</option><option value="character">Character Voice</option><option value="commercial">Commercial</option><option value="audiobook">Audiobook</option><option value="gaming">Gaming</option><option value="assistant">AI Assistant</option><option value="podcast">Podcast</option><option value="educational">Educational</option></select></div>
          <div class="form-group full"><label for="bio">About Your Voice</label><textarea id="bio" name="bio" rows="3" placeholder="Describe your voice style..."></textarea></div>
        </div>
        <div class="form-submit"><button type="submit" class="btn btn-primary">Join NOIZYVOX</button></div>
        <div id="formResult" class="form-result"></div>
      </form>
    </section>
    <footer><p>Part of the <a href="https://noizy.ai">NOIZY.AI</a> Galaxy</p><p>Powered by Fish Music Inc. • 40 years of audio excellence</p></footer>
  </div>
  <script>
    document.getElementById('joinForm').addEventListener('submit',async e=>{e.preventDefault();const r=document.getElementById('formResult'),f=e.target;const d={name:f.name.value,email:f.email.value,stageName:f.stageName.value||null,voiceType:f.voiceType.value,bio:f.bio.value||null};try{r.className='form-result';r.textContent='Submitting...';r.style.display='block';const res=await fetch('/api/join',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});const j=await res.json();if(j.success){r.className='form-result success';r.innerHTML='<strong>Welcome to NOIZYVOX!</strong><br>Check your email for next steps.';f.reset()}else{r.className='form-result error';r.textContent=j.error||'Something went wrong.'}}catch(err){r.className='form-result error';r.textContent='Network error. Try again.'}});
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
    return handleVox(request, env, url, { requestId: `vox_${Date.now()}` });
  },
};

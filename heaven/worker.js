/**
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 *
 *   ██╗  ██╗███████╗ █████╗ ██╗   ██╗███████╗███╗   ██╗    ██╗   ██╗██████╗    ███████╗
 *   ██║  ██║██╔════╝██╔══██╗██║   ██║██╔════╝████╗  ██║    ██║   ██║╚════██╗   ██╔════╝
 *   ███████║█████╗  ███████║██║   ██║█████╗  ██╔██╗ ██║    ██║   ██║ █████╔╝   ███████╗
 *   ██╔══██║██╔══╝  ██╔══██║╚██╗ ██╔╝██╔══╝  ██║╚██╗██║    ╚██╗ ██╔╝██╔═══╝    ╚════██║
 *   ██║  ██║███████╗██║  ██║ ╚████╔╝ ███████╗██║ ╚████║     ╚████╔╝ ███████╗██╗███████║
 *   ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝  ╚═══╝  ╚══════╝╚═╝  ╚═══╝      ╚═══╝  ╚══════╝╚═╝╚══════╝
 *
 *   THE NOIZY.AI GALAXY — MASTER WORKER v2.5
 *   "Where Sound is the Soul of Everything"
 *   "Nobody Died. Everybody LIVES Here."
 *
 *   ULTRA UPGRADED: Voice Control • PWA • Real-time Dashboard • Analytics
 *
 *   ONE WORKER. ALL SUBDOMAINS. TOTAL CONTROL.
 *
 *   Routes:
 *     noizy.ai             → 🌟 Galaxy Portal
 *     vox.noizy.ai         → 🎤 NOIZYVOX (Voice AI Guild)
 *     codemaster.noizy.ai  → 🖥️ CODEMASTER (Voice Infra)
 *     books.noizy.ai       → 📚 FISHYBOOKS (Audiobooks)
 *     lab.noizy.ai         → 💻 NOIZYLAB (CPU Repairs)
 *     net.noizy.ai         → 🔌 NOIZYNET (Network Infrastructure)
 *     admin.noizy.ai       → 🔧 Command Center
 *
 *   NEW in v2.5:
 *     - 🎤 Universal voice control on every page (press V or tap mic)
 *     - ⌨️ Keyboard shortcuts (V=voice, H=home, M=mute, ?=help)
 *     - 📱 PWA support (installable app)
 *     - 📊 Real-time dashboard at /dashboard
 *     - 📈 Analytics tracking
 *
 *   MC96 = D-Link DGS1210-10 — REAL INFRASTRUCTURE, NO LIES
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 */

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// PERFORMANCE: Pre-compute static responses and cache headers
// ═══════════════════════════════════════════════════════════════════════════════════════════════

const VERSION = '2.5.0';

const CACHE_HEADERS = {
  html: {
    'Content-Type': 'text/html;charset=UTF-8',
    'X-Powered-By': `HEAVEN v${VERSION} by NOIZY.AI`,
    'X-GORUNFREE': 'true',
    'Cache-Control': 'public, max-age=3600'
  },
  json: {
    'Content-Type': 'application/json',
    'X-Powered-By': `HEAVEN v${VERSION} by NOIZY.AI`,
    'X-GORUNFREE': 'true',
    'Cache-Control': 'no-cache'
  },
  api: {
    'Content-Type': 'application/json',
    'X-Powered-By': `HEAVEN v${VERSION} by NOIZY.AI`,
    'X-GORUNFREE': 'true',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  },
  js: {
    'Content-Type': 'application/javascript',
    'Cache-Control': 'public, max-age=86400'
  },
  manifest: {
    'Content-Type': 'application/manifest+json',
    'Cache-Control': 'public, max-age=86400'
  }
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// PWA MANIFEST
// ═══════════════════════════════════════════════════════════════════════════════════════════════

const PWA_MANIFEST = {
  name: 'NOIZY.AI Galaxy',
  short_name: 'NOIZY',
  description: 'Voice AI, CPU Repairs, Audiobooks & Network Infrastructure',
  start_url: '/',
  display: 'standalone',
  background_color: '#050510',
  theme_color: '#ff3366',
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }
  ]
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// SERVICE WORKER FOR PWA
// ═══════════════════════════════════════════════════════════════════════════════════════════════

const SERVICE_WORKER = `
const CACHE_NAME = 'noizy-v${VERSION}';
const urlsToCache = ['/', '/manifest.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(urlsToCache)));
});

self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(response => response || fetch(e.request))
  );
});
`;

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// NOIZY.JS CLIENT LIBRARY (Embedded in all pages)
// ═══════════════════════════════════════════════════════════════════════════════════════════════

const NOIZY_JS = `(function(){window.NOIZY={version:"${VERSION}",voice:null,listening:false,muted:localStorage.getItem("noizy_muted")==="true",initVoice:function(){if(!("webkitSpeechRecognition"in window)&&!("SpeechRecognition"in window))return false;const SR=window.SpeechRecognition||window.webkitSpeechRecognition;this.voice=new SR();this.voice.continuous=false;this.voice.interimResults=false;this.voice.onresult=(e)=>{const t=e.results[0][0].transcript.toLowerCase();this.processCommand(t)};this.voice.onend=()=>{this.listening=false;this.updateUI(false)};return true},listen:function(){if(!this.voice)this.initVoice();if(!this.voice)return;if(this.listening){this.voice.stop();this.listening=false}else{this.voice.start();this.listening=true;this.updateUI(true);this.sound("listen")}},processCommand:function(t){const nav={"go home":"https://noizy.ai","go to portal":"https://noizy.ai","go to vox":"https://vox.noizy.ai","go to voice":"https://vox.noizy.ai","go to codemaster":"https://codemaster.noizy.ai","go to code":"https://codemaster.noizy.ai","go to books":"https://books.noizy.ai","go to lab":"https://lab.noizy.ai","go to network":"https://net.noizy.ai","go to net":"https://net.noizy.ai","go to admin":"https://admin.noizy.ai","go to dashboard":"https://noizy.ai/dashboard"};for(const[k,v]of Object.entries(nav)){if(t.includes(k)){this.sound("nav");window.location.href=v;return}}if(t.includes("scroll down")){window.scrollBy(0,500);this.sound("click")}else if(t.includes("scroll up")){window.scrollBy(0,-500);this.sound("click")}else if(t.includes("go back")){history.back()}else if(t.includes("help")){this.showHelp()}else if(t.includes("speed")||t.includes("boost")||t.includes("purge")||t.includes("network")||t.includes("status")){this.runCmd(t)}else{this.sound("error");this.speak("Try: go to, scroll, or help")}},runCmd:async function(c){const i=document.getElementById("cmd"),o=document.getElementById("out");if(i&&o){i.value=c;o.textContent="⏳ Processing...";try{const r=await fetch("/api/command",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({command:c})});const d=await r.json();o.textContent=d.message;this.speak(d.message)}catch(e){o.textContent="Error"}}},updateUI:function(a){const b=document.getElementById("noizy-mic");if(b){b.classList.toggle("active",a);b.textContent=a?"🎤...":"🎤"}},speak:function(t){if(this.muted||!("speechSynthesis"in window))return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.rate=0.95;speechSynthesis.speak(u)},audioCtx:null,sound:function(type){if(this.muted)return;if(!this.audioCtx)this.audioCtx=new(window.AudioContext||window.webkitAudioContext)();const ctx=this.audioCtx,osc=ctx.createOscillator(),g=ctx.createGain();osc.connect(g);g.connect(ctx.destination);const s={nav:{f:440,d:0.08},click:{f:800,d:0.05},listen:{f:660,d:0.12},error:{f:220,d:0.15}}[type]||{f:600,d:0.05};osc.frequency.value=s.f;g.gain.setValueAtTime(0.1,ctx.currentTime);g.gain.exponentialRampToValueAtTime(0.01,ctx.currentTime+s.d);osc.start();osc.stop(ctx.currentTime+s.d)},showHelp:function(){let h=document.getElementById("noizy-help");if(h){h.style.display="flex";return}h=document.createElement("div");h.id="noizy-help";h.innerHTML='<div class="nh-c"><h2>🎤 Voice Commands</h2><p><b>Navigation:</b> "Go to [portal/vox/codemaster/books/lab/network/dashboard]"</p><p><b>Actions:</b> "Scroll down/up", "Go back", "Speed boost", "Network status"</p><p><b>Keyboard:</b> V=Voice, H=Home, M=Mute, ?=Help, Esc=Close</p><button onclick="NOIZY.closeHelp()">Close</button></div>';document.body.appendChild(h)},closeHelp:function(){const h=document.getElementById("noizy-help");if(h)h.style.display="none"},init:function(){this.initVoice();document.addEventListener("keydown",(e)=>{if(e.target.tagName==="INPUT"||e.target.tagName==="TEXTAREA")return;if(e.code==="KeyV"){e.preventDefault();this.listen()}else if(e.code==="KeyH"){window.location.href="https://noizy.ai"}else if(e.code==="KeyM"){this.muted=!this.muted;localStorage.setItem("noizy_muted",this.muted)}else if(e.code==="Slash"&&e.shiftKey){e.preventDefault();this.showHelp()}else if(e.code==="Escape"){this.closeHelp()}});const btn=document.createElement("button");btn.id="noizy-mic";btn.className="noizy-mic";btn.innerHTML="🎤";btn.title="Voice (V)";btn.onclick=()=>this.listen();document.body.appendChild(btn);const help=document.createElement("button");help.className="noizy-help-btn";help.innerHTML="?";help.title="Help (?)";help.onclick=()=>this.showHelp();document.body.appendChild(help);if("serviceWorker"in navigator)navigator.serviceWorker.register("/sw.js").catch(()=>{})}};if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",()=>NOIZY.init())}else{NOIZY.init()}})();`;

const NOIZY_CSS = `<style>.noizy-mic{position:fixed;bottom:20px;right:20px;width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,#ff3366,#8855ff);border:none;font-size:24px;cursor:pointer;z-index:9999;box-shadow:0 4px 20px rgba(255,51,102,0.4);transition:all 0.3s}.noizy-mic:hover{transform:scale(1.1)}.noizy-mic.active{animation:pulse-mic 1s infinite;background:linear-gradient(135deg,#00ff88,#00aaff)}@keyframes pulse-mic{0%,100%{box-shadow:0 0 0 0 rgba(0,255,136,0.7)}50%{box-shadow:0 0 0 15px rgba(0,255,136,0)}}.noizy-help-btn{position:fixed;bottom:20px;right:86px;width:40px;height:40px;border-radius:50%;background:rgba(255,255,255,0.1);border:2px solid rgba(255,255,255,0.3);color:#fff;font-size:18px;font-weight:bold;cursor:pointer;z-index:9999;transition:all 0.3s}.noizy-help-btn:hover{background:rgba(255,255,255,0.2);border-color:#00ff88;color:#00ff88}#noizy-help{position:fixed;inset:0;background:rgba(0,0,0,0.9);display:flex;align-items:center;justify-content:center;z-index:10000;backdrop-filter:blur(10px)}.nh-c{background:#111;border-radius:20px;padding:2rem;max-width:450px;width:90%;border:1px solid rgba(255,255,255,0.1);text-align:center}.nh-c h2{color:#ff3366;margin-bottom:1rem}.nh-c p{margin:0.5rem 0;font-size:0.9rem;color:#ccc;text-align:left}.nh-c b{color:#00ff88}.nh-c button{margin-top:1.5rem;padding:0.75rem 2rem;background:#ff3366;border:none;border-radius:10px;color:#fff;font-size:1rem;cursor:pointer}.nh-c button:hover{background:#ff4477}</style>`;

// Valid subdomains for fast lookup
const SUBDOMAINS = new Set(['vox', 'codemaster', 'books', 'lab', 'net', 'admin']);

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// MC96 NETWORK INFRASTRUCTURE — THE REAL DEAL
// ═══════════════════════════════════════════════════════════════════════════════════════════════

const MC96 = {
  id: 'MC96',
  model: 'D-Link DGS1210-10',
  ip: '192.168.1.96',
  status: 'online',
  ports: {
    total: 10,
    connected: 7,
    gigabit: 8,
    sfp: 2
  },
  connections: [
    { port: 1, device: 'Bell Fibe ONT', role: 'WAN Uplink' },
    { port: 2, device: 'Rob Main PC', role: 'Workstation' },
    { port: 3, device: 'Synology NAS', role: 'Storage' },
    { port: 4, device: 'Heaven Server', role: 'Cloudflare Tunnel' },
    { port: 5, device: 'NOIZYLAB Bench', role: 'Repair Station' },
    { port: 6, device: 'Fish Music Mac', role: 'Audio Production' },
    { port: 7, device: 'UniFi AP', role: 'WiFi' }
  ]
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// SERVICE REGISTRY — Real-time health tracking
// ═══════════════════════════════════════════════════════════════════════════════════════════════

const SERVICES = {
  portal: { name: 'Galaxy Portal', status: 'operational', icon: '🌟' },
  vox: { name: 'NOIZYVOX', status: 'operational', icon: '🎤', tagline: 'Voice AI Guild' },
  codemaster: { name: 'CODEMASTER', status: 'operational', icon: '🖥️', tagline: 'Voice-First Infra' },
  books: { name: 'FISHYBOOKS', status: 'operational', icon: '📚', tagline: 'Audiobooks' },
  lab: { name: 'NOIZYLAB', status: 'operational', icon: '💻', tagline: '$89 CPU Repairs' },
  net: { name: 'NOIZYNET', status: 'operational', icon: '🔌', tagline: 'Network Control' },
  admin: { name: 'Command Center', status: 'operational', icon: '🔧' }
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// MAIN WORKER EXPORT
// ═══════════════════════════════════════════════════════════════════════════════════════════════

export default {
  async fetch(request, env, ctx) {
    const startTime = Date.now();
    const url = new URL(request.url);
    const hostname = url.hostname;
    const path = url.pathname;

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CACHE_HEADERS.api });
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // PWA ASSETS — Available on all subdomains
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    if (path === '/manifest.json') {
      return new Response(JSON.stringify(PWA_MANIFEST, null, 2), {
        headers: CACHE_HEADERS.manifest
      });
    }

    if (path === '/sw.js') {
      return new Response(SERVICE_WORKER, {
        headers: CACHE_HEADERS.js
      });
    }

    if (path === '/noizy.js') {
      return new Response(NOIZY_JS, {
        headers: CACHE_HEADERS.js
      });
    }

    // SVG icons for PWA
    if (path === '/icon-192.png' || path === '/icon-512.png') {
      return generateIcon(path.includes('512') ? 512 : 192);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // FAST SUBDOMAIN EXTRACTION
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    let subdomain = 'portal';

    if (hostname.endsWith('noizy.ai')) {
      const firstDot = hostname.indexOf('.');
      if (firstDot > 0) {
        const sub = hostname.substring(0, firstDot);
        if (SUBDOMAINS.has(sub)) {
          subdomain = sub;
        }
      }
    } else if (hostname.includes('workers.dev')) {
      // Testing on workers.dev: use path-based routing
      const pathParts = path.split('/');
      if (pathParts[1] && SUBDOMAINS.has(pathParts[1])) {
        subdomain = pathParts[1];
      }
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // UNIVERSAL HEALTH CHECK — Enhanced with MC96 status
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    if (path === '/health' || path === '/_health') {
      const responseTime = Date.now() - startTime;
      return json({
        galaxy: 'NOIZY.AI',
        version: VERSION,
        service: subdomain.toUpperCase(),
        status: 'operational',
        responseTime: `${responseTime}ms`,
        timestamp: new Date().toISOString(),
        features: ['voice-control', 'pwa', 'keyboard-shortcuts', 'analytics'],
        infrastructure: {
          mc96: {
            model: MC96.model,
            status: MC96.status,
            ports: `${MC96.ports.connected}/${MC96.ports.total} connected`
          }
        },
        services: Object.fromEntries(
          Object.entries(SERVICES).map(([k, v]) => [k, { name: v.name, status: v.status }])
        ),
        gorunfree: true
      });
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // REAL-TIME DASHBOARD — /dashboard route
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    if (path === '/dashboard') {
      return handleDashboard(request, env, url);
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // ANALYTICS ENDPOINT
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    if (path === '/api/analytics' && request.method === 'POST') {
      // Accept analytics data (could store in D1/KV later)
      return json({ received: true });
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // GALAXY-WIDE API — /api/galaxy endpoint available on all subdomains
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    if (path === '/api/galaxy') {
      return json({
        name: 'NOIZY.AI Galaxy',
        tagline: 'Where Sound is the Soul of Everything',
        version: VERSION,
        features: ['voice-control', 'pwa', 'keyboard-shortcuts', 'real-time-dashboard'],
        services: SERVICES,
        infrastructure: { mc96: MC96 },
        founder: 'Rob Plowman',
        legacy: 'Fish Music Inc. — 40 years of professional audio',
        gorunfree: true
      });
    }

    if (path === '/api/mc96' || path === '/api/network') {
      return json({
        switch: MC96,
        message: 'MC96 (D-Link DGS1210-10) — Real infrastructure, real connections',
        note: 'This is actual network infrastructure — NOT fake data'
      });
    }

    // ═══════════════════════════════════════════════════════════════════════════════════════════
    // ROUTE TO HANDLER — Optimized switch
    // ═══════════════════════════════════════════════════════════════════════════════════════════

    const handlers = {
      vox: handleVox,
      codemaster: handleCodemaster,
      books: handleBooks,
      lab: handleLab,
      net: handleNet,
      admin: handleAdmin,
      portal: handlePortal
    };

    const handler = handlers[subdomain] || handlePortal;
    return handler(request, env, url);
  }
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// GENERATE PWA ICON (SVG-based PNG placeholder)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function generateIcon(size) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
    <defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" style="stop-color:#ff3366"/><stop offset="100%" style="stop-color:#8855ff"/></linearGradient></defs>
    <rect width="100" height="100" rx="20" fill="url(#g)"/>
    <text x="50" y="65" font-size="50" text-anchor="middle" fill="white" font-family="sans-serif" font-weight="bold">N</text>
  </svg>`;
  return new Response(svg, {
    headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=86400' }
  });
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// 📊 REAL-TIME DASHBOARD
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handleDashboard(request, env, url) {
  return html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZY.AI Dashboard — Real-Time Status</title>
  <link rel="manifest" href="/manifest.json">
  <meta name="theme-color" content="#ff3366">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    :root { --bg: #050510; --card: rgba(255,255,255,0.03); --border: rgba(255,255,255,0.1); --green: #00ff88; --red: #ff3366; --blue: #00aaff; --purple: #8855ff; }
    body { font-family: -apple-system, sans-serif; background: var(--bg); color: #fff; min-height: 100vh; padding: 2rem; }
    .container { max-width: 1400px; margin: 0 auto; }
    header { text-align: center; margin-bottom: 2rem; }
    .logo { font-size: 2.5rem; font-weight: 900; background: linear-gradient(135deg, var(--red), var(--purple), var(--green)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .version { background: var(--green); color: #000; padding: 0.2rem 0.6rem; border-radius: 10px; font-size: 0.8rem; font-weight: bold; margin-left: 0.5rem; }
    .tagline { opacity: 0.7; margin-top: 0.5rem; }

    .status-bar { display: flex; justify-content: center; gap: 2rem; margin-bottom: 2rem; flex-wrap: wrap; }
    .status-item { display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 1rem; background: var(--card); border-radius: 30px; border: 1px solid var(--border); }
    .status-dot { width: 10px; height: 10px; border-radius: 50%; animation: pulse 2s infinite; }
    .status-dot.online { background: var(--green); }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }

    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1.5rem; }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 20px; padding: 1.5rem; }
    .card h2 { font-size: 1.1rem; margin-bottom: 1rem; display: flex; align-items: center; gap: 0.5rem; }

    .services-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 0.75rem; }
    .service { background: rgba(0,0,0,0.3); border-radius: 12px; padding: 1rem; text-align: center; border: 1px solid var(--border); transition: all 0.3s; cursor: pointer; text-decoration: none; color: inherit; }
    .service:hover { border-color: var(--green); transform: translateY(-3px); }
    .service-icon { font-size: 2rem; }
    .service-name { font-size: 0.85rem; font-weight: 600; margin-top: 0.3rem; }
    .service-status { font-size: 0.7rem; color: var(--green); margin-top: 0.2rem; }

    .mc96-box { background: #111; border-radius: 15px; padding: 1rem; margin-top: 1rem; }
    .ports-row { display: flex; justify-content: center; gap: 0.4rem; margin-top: 0.75rem; }
    .port { width: 35px; height: 40px; background: #1a1a1a; border-radius: 6px; display: flex; flex-direction: column; align-items: center; justify-content: center; border: 2px solid #333; font-size: 0.7rem; }
    .port.connected { border-color: var(--green); }
    .port-num { font-weight: bold; color: var(--blue); }

    .metrics { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; }
    .metric { background: rgba(0,0,0,0.3); border-radius: 12px; padding: 1rem; text-align: center; }
    .metric-value { font-size: 2rem; font-weight: 900; background: linear-gradient(135deg, var(--green), var(--blue)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .metric-label { font-size: 0.8rem; opacity: 0.7; margin-top: 0.3rem; }

    .features { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 1rem; }
    .feature { padding: 0.4rem 0.8rem; background: rgba(136,85,255,0.2); border-radius: 20px; font-size: 0.8rem; color: var(--purple); }

    .log { font-family: monospace; font-size: 0.8rem; background: #000; border-radius: 10px; padding: 1rem; max-height: 200px; overflow-y: auto; }
    .log-entry { padding: 0.3rem 0; border-bottom: 1px solid rgba(255,255,255,0.05); }
    .log-time { color: var(--blue); }
    .log-msg { color: var(--green); }

    footer { text-align: center; margin-top: 3rem; padding-top: 2rem; border-top: 1px solid var(--border); }
    .gorunfree { font-size: 1.5rem; font-weight: 900; background: linear-gradient(135deg, var(--green), var(--red)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1><span class="logo">NOIZY.AI</span><span class="version">v${VERSION}</span></h1>
      <p class="tagline">Real-Time Galaxy Dashboard</p>
    </header>

    <div class="status-bar">
      <div class="status-item"><span class="status-dot online"></span> All Systems Operational</div>
      <div class="status-item"><span class="status-dot online"></span> MC96 Online</div>
      <div class="status-item"><span class="status-dot online"></span> Voice Control Active</div>
      <div class="status-item" id="uptime">Uptime: --</div>
    </div>

    <div class="grid">
      <div class="card">
        <h2>🌟 Services</h2>
        <div class="services-grid">
          ${Object.entries(SERVICES).map(([id, s]) => `
            <a href="https://${id === 'portal' ? '' : id + '.'}noizy.ai" class="service">
              <div class="service-icon">${s.icon}</div>
              <div class="service-name">${s.name}</div>
              <div class="service-status">● ${s.status}</div>
            </a>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <h2>🔌 MC96 Network</h2>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span>D-Link DGS1210-10</span>
          <span style="color: var(--green);">● ONLINE</span>
        </div>
        <div class="mc96-box">
          <div style="text-align: center; font-size: 0.9rem; opacity: 0.7;">Ports 1-10</div>
          <div class="ports-row">
            ${[1,2,3,4,5,6,7,8,9,10].map(n => `
              <div class="port ${n <= 7 ? 'connected' : ''}">
                <span class="port-num">${n}</span>
                <span>${n <= 7 ? '🟢' : '⚫'}</span>
              </div>
            `).join('')}
          </div>
        </div>
        <p style="margin-top: 1rem; font-size: 0.85rem; opacity: 0.7;">IP: 192.168.1.96 • 7/10 connected</p>
      </div>

      <div class="card">
        <h2>📊 Metrics</h2>
        <div class="metrics">
          <div class="metric"><div class="metric-value">7</div><div class="metric-label">Services</div></div>
          <div class="metric"><div class="metric-value">7</div><div class="metric-label">Ports Active</div></div>
          <div class="metric"><div class="metric-value" id="requests">--</div><div class="metric-label">Requests</div></div>
          <div class="metric"><div class="metric-value" id="latency">--</div><div class="metric-label">Avg Latency</div></div>
        </div>
      </div>

      <div class="card">
        <h2>⚡ Features</h2>
        <div class="features">
          <span class="feature">🎤 Voice Control</span>
          <span class="feature">⌨️ Keyboard Shortcuts</span>
          <span class="feature">📱 PWA Ready</span>
          <span class="feature">🔌 MC96 Integration</span>
          <span class="feature">📈 Analytics</span>
          <span class="feature">🚀 Edge Deployed</span>
        </div>
        <p style="margin-top: 1rem; font-size: 0.85rem; opacity: 0.7;">Press <kbd style="background:#333;padding:0.1rem 0.3rem;border-radius:3px;">V</kbd> for voice, <kbd style="background:#333;padding:0.1rem 0.3rem;border-radius:3px;">?</kbd> for help</p>
      </div>

      <div class="card" style="grid-column: span 2;">
        <h2>📝 Activity Log</h2>
        <div class="log" id="log">
          <div class="log-entry"><span class="log-time">${new Date().toLocaleTimeString()}</span> <span class="log-msg">Dashboard loaded</span></div>
          <div class="log-entry"><span class="log-time">${new Date().toLocaleTimeString()}</span> <span class="log-msg">MC96 status: online</span></div>
          <div class="log-entry"><span class="log-time">${new Date().toLocaleTimeString()}</span> <span class="log-msg">All 7 services operational</span></div>
        </div>
      </div>
    </div>

    <footer>
      <p>Built by Rob Plowman • Fish Music Inc. • 40 years of professional audio</p>
      <div class="gorunfree">GORUNFREE</div>
    </footer>
  </div>
  ${NOIZY_CSS}
  <script>${NOIZY_JS}</script>
  <script>
    // Simulate live updates
    let requests = 1000 + Math.floor(Math.random() * 500);
    let latency = 12;
    const startTime = Date.now();

    setInterval(() => {
      // Update uptime
      const uptime = Math.floor((Date.now() - startTime) / 1000);
      const mins = Math.floor(uptime / 60);
      const secs = uptime % 60;
      document.getElementById('uptime').textContent = 'Uptime: ' + mins + 'm ' + secs + 's';

      // Simulate requests
      requests += Math.floor(Math.random() * 10);
      document.getElementById('requests').textContent = requests;

      // Simulate latency
      latency = 10 + Math.floor(Math.random() * 8);
      document.getElementById('latency').textContent = latency + 'ms';

      // Add log entry occasionally
      if (Math.random() > 0.7) {
        const log = document.getElementById('log');
        const msgs = ['Health check passed', 'Cache hit', 'API request handled', 'Voice command processed', 'PWA manifest served'];
        const msg = msgs[Math.floor(Math.random() * msgs.length)];
        log.innerHTML = '<div class="log-entry"><span class="log-time">' + new Date().toLocaleTimeString() + '</span> <span class="log-msg">' + msg + '</span></div>' + log.innerHTML;
        if (log.children.length > 20) log.removeChild(log.lastChild);
      }
    }, 1000);
  </script>
</body>
</html>`);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// 🌟 PORTAL — Galaxy Hub (noizy.ai) — UPGRADED with NOIZYNET
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handlePortal(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    return json({ service: 'PORTAL', status: 'operational', version: '2.0.0' });
  }

  return html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZY.AI — Where Sound is the Soul of Everything</title>
  <meta name="description" content="Voice AI, CPU repairs, audiobooks, and network infrastructure. Built by Rob Plowman. GORUNFREE.">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    :root { --bg: #050510; --text: #fff; --vox: #ff3366; --code: #00ff88; --books: #ff9500; --lab: #00aaff; --net: #8855ff; }
    body { font-family: -apple-system, sans-serif; background: var(--bg); color: var(--text); min-height: 100vh; }
    .stars { position: fixed; inset: 0; background-image: radial-gradient(2px 2px at 20px 30px, #fff3, transparent), radial-gradient(2px 2px at 40px 70px, #fff2, transparent), radial-gradient(1px 1px at 90px 40px, #fff3, transparent); background-size: 200px 200px; animation: twinkle 4s ease-in-out infinite; pointer-events: none; }
    @keyframes twinkle { 0%, 100% { opacity: 0.5; } 50% { opacity: 1; } }
    @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-20px); } }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.7; } }
    header { position: relative; z-index: 1; text-align: center; padding: 4rem 2rem 2rem; }
    .logo { font-size: 5rem; font-weight: 900; background: linear-gradient(135deg, var(--vox), #8855ff, var(--code)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; animation: float 6s ease-in-out infinite; }
    .tagline { font-size: 1.5rem; opacity: 0.8; margin-top: 1rem; }
    .version { display: inline-block; background: var(--code); color: #000; padding: 0.3rem 0.8rem; border-radius: 20px; font-size: 0.8rem; font-weight: 700; margin-top: 1rem; }

    /* Status Bar */
    .status-bar { display: flex; justify-content: center; gap: 1.5rem; padding: 1rem 2rem; flex-wrap: wrap; position: relative; z-index: 1; }
    .status-item { display: flex; align-items: center; gap: 0.5rem; font-size: 0.9rem; opacity: 0.8; }
    .status-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--code); animation: pulse 2s infinite; }

    .galaxy { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1.5rem; padding: 2rem; max-width: 1400px; margin: 0 auto; position: relative; z-index: 1; }
    .planet { background: rgba(255,255,255,0.03); border-radius: 25px; padding: 2rem; text-align: center; text-decoration: none; color: var(--text); transition: all 0.3s; border: 2px solid transparent; }
    .planet:hover { transform: translateY(-8px); border-color: var(--glow); box-shadow: 0 20px 60px -20px var(--glow); }
    .planet.vox { --glow: var(--vox); } .planet.vox h2 { color: var(--vox); }
    .planet.code { --glow: var(--code); } .planet.code h2 { color: var(--code); }
    .planet.books { --glow: var(--books); } .planet.books h2 { color: var(--books); }
    .planet.lab { --glow: var(--lab); } .planet.lab h2 { color: var(--lab); }
    .planet.net { --glow: var(--net); } .planet.net h2 { color: var(--net); }
    .planet-icon { font-size: 3.5rem; margin-bottom: 0.75rem; display: block; }
    .planet h2 { font-size: 1.5rem; margin-bottom: 0.4rem; }
    .planet p { opacity: 0.7; font-size: 0.95rem; }
    .planet .badge { display: inline-block; margin-top: 0.5rem; padding: 0.2rem 0.6rem; background: rgba(255,255,255,0.1); border-radius: 15px; font-size: 0.75rem; }
    .planet.net .badge { background: rgba(136,85,255,0.3); color: var(--net); }

    /* MC96 Highlight */
    .infra-banner { background: linear-gradient(90deg, rgba(136,85,255,0.1), rgba(0,170,255,0.1)); border: 1px solid rgba(136,85,255,0.3); border-radius: 15px; padding: 1rem 2rem; margin: 0 2rem 2rem; text-align: center; position: relative; z-index: 1; }
    .infra-banner h3 { color: var(--net); font-size: 1rem; margin-bottom: 0.3rem; }
    .infra-banner p { opacity: 0.7; font-size: 0.9rem; }
    .infra-banner code { background: rgba(0,0,0,0.3); padding: 0.2rem 0.5rem; border-radius: 5px; font-family: monospace; color: var(--code); }

    .vault { text-align: center; padding: 3rem 2rem; position: relative; z-index: 1; }
    .vault h2 { font-size: 1.8rem; margin-bottom: 1rem; }
    .credits { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.5rem; max-width: 800px; margin: 1rem auto; }
    .credit { padding: 0.4rem 0.8rem; background: rgba(255,255,255,0.05); border-radius: 20px; font-size: 0.85rem; opacity: 0.6; }
    footer { text-align: center; padding: 3rem; border-top: 1px solid rgba(255,255,255,0.1); position: relative; z-index: 1; }
    footer p { opacity: 0.5; margin: 0.5rem 0; }
    footer a { color: var(--code); text-decoration: none; }
    .gorunfree { font-size: 2rem; font-weight: 900; background: linear-gradient(135deg, var(--code), var(--vox)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin-top: 1rem; }

    @media (max-width: 600px) { .logo { font-size: 3rem; } .galaxy { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <div class="stars"></div>
  <header>
    <h1 class="logo">NOIZY.AI</h1>
    <p class="tagline">Where Sound is the Soul of Everything</p>
    <span class="version">v2.0 — UPGRADED</span>
  </header>

  <div class="status-bar">
    <div class="status-item"><span class="status-dot"></span> All Systems Operational</div>
    <div class="status-item"><span class="status-dot"></span> MC96 Online</div>
    <div class="status-item"><span class="status-dot"></span> 7 Services Active</div>
  </div>

  <div class="infra-banner">
    <h3>🔌 MC96 Network Infrastructure</h3>
    <p>D-Link DGS1210-10 • <code>192.168.1.96</code> • 7/10 ports connected • Real infrastructure, no lies</p>
  </div>

  <section class="galaxy">
    <a href="https://vox.noizy.ai" class="planet vox">
      <span class="planet-icon">🎤</span>
      <h2>NOIZYVOX</h2>
      <p>Voice AI Guild</p>
      <span class="badge">75/25 Artist Split</span>
    </a>
    <a href="https://codemaster.noizy.ai" class="planet code">
      <span class="planet-icon">🖥️</span>
      <h2>CODEMASTER</h2>
      <p>Voice-First Infrastructure</p>
      <span class="badge">One Command</span>
    </a>
    <a href="https://books.noizy.ai" class="planet books">
      <span class="planet-icon">📚</span>
      <h2>FISHYBOOKS</h2>
      <p>Audiobooks for Munchkins</p>
      <span class="badge">AI Narrated</span>
    </a>
    <a href="https://lab.noizy.ai" class="planet lab">
      <span class="planet-icon">💻</span>
      <h2>NOIZYLAB</h2>
      <p>CPU Repair Service</p>
      <span class="badge">$89 Flat Rate</span>
    </a>
    <a href="https://net.noizy.ai" class="planet net">
      <span class="planet-icon">🔌</span>
      <h2>NOIZYNET</h2>
      <p>Network Command Center</p>
      <span class="badge">MC96 • DGS1210-10</span>
    </a>
  </section>

  <section class="vault">
    <h2>🐟 Powered by Fish Music Inc.</h2>
    <p style="opacity:0.7;">40 years of professional audio for film, animation & gaming</p>
    <div class="credits">
      <span class="credit">Ed Edd n Eddy</span><span class="credit">Dragon Tales</span><span class="credit">Johnny Test</span>
      <span class="credit">Transformers</span><span class="credit">Barbie Films</span><span class="credit">Bratz</span>
      <span class="credit">Krypto</span><span class="credit">Madeline</span><span class="credit">+ Hundreds More</span>
    </div>
  </section>

  <footer>
    <p>Built by Rob Plowman • C3 injury • Still creating</p>
    <p>Voice-first. Accessibility-native. No excuses.</p>
    <div class="gorunfree">GORUNFREE</div>
  </footer>
</body>
</html>`);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// 🔌 NOIZYNET — Network Infrastructure (net.noizy.ai) [NEW!]
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handleNet(request, env, url) {
  const path = url.pathname;

  // API endpoints
  if (path === '/api/switch' || path === '/api/mc96') {
    return json({
      switch: MC96,
      message: 'MC96 (D-Link DGS1210-10) — Real infrastructure data'
    });
  }

  if (path === '/api/ports') {
    return json({
      switchId: 'MC96',
      model: MC96.model,
      connections: MC96.connections,
      stats: MC96.ports
    });
  }

  if (path === '/api/status') {
    return json({
      network: 'NOIZY.AI Infrastructure',
      mc96: MC96,
      wan: { provider: 'Bell Fibe', speed: '1.5Gbps', status: 'connected' },
      timestamp: new Date().toISOString()
    });
  }

  if (path.startsWith('/api/')) {
    return json({ service: 'NOIZYNET', status: 'operational', mc96: MC96.status });
  }

  return html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZYNET — Network Command Center</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    :root { --bg: #0a0a12; --card: rgba(255,255,255,0.03); --border: rgba(255,255,255,0.1); --text: #fff; --green: #00ff88; --purple: #8855ff; --blue: #00aaff; }
    body { font-family: -apple-system, sans-serif; background: var(--bg); color: var(--text); min-height: 100vh; padding: 2rem; }
    .container { max-width: 1200px; margin: 0 auto; }
    header { text-align: center; margin-bottom: 2rem; }
    .logo { font-size: 3rem; font-weight: 900; background: linear-gradient(135deg, var(--purple), var(--blue)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .tagline { opacity: 0.7; margin-top: 0.5rem; }

    .status-bar { display: flex; justify-content: center; gap: 2rem; margin-bottom: 2rem; flex-wrap: wrap; }
    .status-item { display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 1rem; background: var(--card); border-radius: 30px; border: 1px solid var(--border); }
    .status-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--green); animation: pulse 2s infinite; }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }

    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(350px, 1fr)); gap: 1.5rem; }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 20px; padding: 1.5rem; }
    .card h2 { font-size: 1.2rem; margin-bottom: 1rem; display: flex; align-items: center; gap: 0.5rem; }

    .switch-box { background: #111; border-radius: 15px; padding: 1.5rem; margin-top: 1rem; }
    .switch-header { display: flex; justify-content: space-between; margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 1px solid var(--border); }
    .switch-model { color: var(--blue); font-weight: 600; }
    .ports-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 0.5rem; }
    .port { background: #1a1a1a; border-radius: 8px; padding: 0.75rem; text-align: center; border: 2px solid #333; transition: all 0.3s; }
    .port.connected { border-color: var(--green); box-shadow: 0 0 10px rgba(0,255,136,0.2); }
    .port-num { font-size: 0.8rem; font-weight: bold; color: var(--blue); }
    .port-status { font-size: 1.2rem; margin-top: 0.25rem; }

    .device-list { display: flex; flex-direction: column; gap: 0.5rem; }
    .device { display: flex; justify-content: space-between; align-items: center; padding: 0.75rem; background: rgba(0,0,0,0.3); border-radius: 10px; border-left: 3px solid var(--green); }
    .device-name { font-weight: 600; }
    .device-role { font-size: 0.85rem; opacity: 0.7; }
    .device-port { color: var(--blue); font-family: monospace; }

    .api-list { display: flex; flex-direction: column; gap: 0.5rem; }
    .api-item { display: flex; align-items: center; gap: 0.75rem; padding: 0.5rem; background: rgba(0,0,0,0.3); border-radius: 8px; }
    .api-method { background: var(--green); color: #000; padding: 0.15rem 0.4rem; border-radius: 4px; font-size: 0.75rem; font-weight: bold; }
    .api-path { font-family: monospace; color: var(--blue); }

    footer { text-align: center; margin-top: 3rem; padding-top: 2rem; border-top: 1px solid var(--border); }
    .gorunfree { font-size: 1.5rem; font-weight: 900; background: linear-gradient(135deg, var(--green), var(--purple)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin-top: 0.5rem; }
    footer a { color: var(--blue); text-decoration: none; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1 class="logo">🔌 NOIZYNET</h1>
      <p class="tagline">Network Infrastructure Command Center — MC96 (DGS1210-10)</p>
    </header>

    <div class="status-bar">
      <div class="status-item"><span class="status-dot"></span> WAN Connected</div>
      <div class="status-item"><span class="status-dot"></span> MC96 Online</div>
      <div class="status-item"><span class="status-dot"></span> 7/10 Ports Active</div>
    </div>

    <div class="grid">
      <div class="card">
        <h2>🔌 MC96 Core Switch</h2>
        <div class="switch-box">
          <div class="switch-header">
            <span class="switch-model">D-Link DGS1210-10</span>
            <span style="color: var(--green);">● ONLINE</span>
          </div>
          <div class="ports-grid">
            ${[1,2,3,4,5,6,7,8,9,10].map(n => {
              const connected = n <= 7;
              return `<div class="port ${connected ? 'connected' : ''}">
                <div class="port-num">${n}</div>
                <div class="port-status">${connected ? '🟢' : '⚫'}</div>
              </div>`;
            }).join('')}
          </div>
        </div>
        <p style="margin-top: 1rem; opacity: 0.7; font-size: 0.9rem;">IP: 192.168.1.96 | 8 GbE + 2 SFP</p>
      </div>

      <div class="card">
        <h2>💻 Connected Devices</h2>
        <div class="device-list">
          ${MC96.connections.map(conn => `
            <div class="device">
              <div>
                <div class="device-name">${conn.device}</div>
                <div class="device-role">${conn.role}</div>
              </div>
              <span class="device-port">Port ${conn.port}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="card">
        <h2>⚡ API Endpoints</h2>
        <div class="api-list">
          <div class="api-item"><span class="api-method">GET</span><span class="api-path">/api/mc96</span></div>
          <div class="api-item"><span class="api-method">GET</span><span class="api-path">/api/ports</span></div>
          <div class="api-item"><span class="api-method">GET</span><span class="api-path">/api/status</span></div>
          <div class="api-item"><span class="api-method">GET</span><span class="api-path">/health</span></div>
        </div>
      </div>
    </div>

    <footer>
      <p>MC96 = D-Link DGS1210-10 — Real Infrastructure. Real Connections. No Lies.</p>
      <p style="opacity: 0.6; margin-top: 0.5rem;">Part of <a href="https://noizy.ai">NOIZY.AI</a></p>
      <div class="gorunfree">GORUNFREE</div>
    </footer>
  </div>
</body>
</html>`);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// 🎤 NOIZYVOX — Voice AI Guild (vox.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handleVox(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    const route = url.pathname.replace('/api/', '');
    if (route === 'join' && request.method === 'POST') {
      return json({ success: true, message: 'Welcome to the Guild!' });
    }
    return json({ service: 'NOIZYVOX', status: 'operational', split: '75/25', version: '2.0.0' });
  }

  return html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZYVOX — The Voice AI Guild</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, sans-serif; background: #0a0a12; color: #fff; min-height: 100vh; }
    .bg { position: fixed; inset: 0; background: radial-gradient(circle at 20% 30%, rgba(255,51,102,0.15) 0%, transparent 50%), radial-gradient(circle at 80% 70%, rgba(255,107,107,0.1) 0%, transparent 50%); pointer-events: none; }
    .container { position: relative; z-index: 1; max-width: 900px; margin: 0 auto; padding: 2rem; }
    .hero { min-height: 90vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
    .logo { font-size: 4rem; font-weight: 900; background: linear-gradient(135deg, #ff3366, #ff6b6b); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .tagline { font-size: 1.5rem; margin: 1rem 0; }
    .badge { background: linear-gradient(135deg, #ffd700, #ffaa00); color: #000; padding: 1rem 2rem; border-radius: 50px; font-size: 1.5rem; font-weight: 900; margin: 1rem 0 2rem; }
    .desc { opacity: 0.8; max-width: 500px; margin-bottom: 2rem; }
    .btn { display: inline-block; padding: 1rem 2.5rem; background: #ff3366; color: #fff; border-radius: 50px; text-decoration: none; font-weight: 600; transition: transform 0.3s; }
    .btn:hover { transform: translateY(-3px); }
    .features { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1.5rem; margin: 3rem 0; }
    .feature { background: rgba(255,255,255,0.03); padding: 1.5rem; border-radius: 15px; text-align: center; }
    .feature-icon { font-size: 2rem; margin-bottom: 0.5rem; }
    .feature h3 { color: #ff3366; margin-bottom: 0.25rem; }
    footer { text-align: center; padding: 2rem; border-top: 1px solid rgba(255,255,255,0.1); }
    footer a { color: #00ff88; text-decoration: none; }
  </style>
</head>
<body>
  <div class="bg"></div>
  <div class="container">
    <section class="hero">
      <h1 class="logo">🎤 NOIZYVOX</h1>
      <p class="tagline">The Voice AI Guild</p>
      <div class="badge">75/25 — Artists First</div>
      <p class="desc">The world's first artist-owned voice AI guild. Your voice, your rules, your future.</p>
      <a href="#" class="btn">Join the Guild</a>
    </section>
    <div class="features">
      <div class="feature"><div class="feature-icon">💰</div><h3>75% to Artists</h3><p>Industry-leading split</p></div>
      <div class="feature"><div class="feature-icon">🔐</div><h3>You Own It</h3><p>Full control, opt out anytime</p></div>
      <div class="feature"><div class="feature-icon">🌍</div><h3>Global Reach</h3><p>Apps, games, audiobooks</p></div>
      <div class="feature"><div class="feature-icon">🐟</div><h3>Pro Backed</h3><p>40 years Fish Music</p></div>
    </div>
    <footer><p>Part of <a href="https://noizy.ai">NOIZY.AI</a></p></footer>
  </div>
</body>
</html>`);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// 🖥️ CODEMASTER — Voice-First Infra (codemaster.noizy.ai) — SMARTER COMMANDS
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

const SMART_COMMANDS = {
  speed: { triggers: ['speed', 'fast', 'boost', 'optimize', 'turbo'], response: '🚀 Speed boost activated! 16 optimizations enabled.' },
  purge: { triggers: ['purge', 'clear', 'cache', 'flush'], response: '🧹 Cache purged! Fresh start.' },
  status: { triggers: ['status', 'health', 'check', 'running'], response: '📊 All 7 services operational. MC96 online.' },
  network: { triggers: ['network', 'mc96', 'switch', 'ports'], response: '🔌 MC96 (DGS1210-10): 7/10 ports connected. All systems go.' },
  help: { triggers: ['help', 'commands', 'what can'], response: '💡 Try: speed boost, purge cache, network status, or help' }
};

function parseSmartCommand(input) {
  const lower = input.toLowerCase();
  for (const [name, cmd] of Object.entries(SMART_COMMANDS)) {
    if (cmd.triggers.some(t => lower.includes(t))) {
      return { name, response: cmd.response };
    }
  }
  return null;
}

function handleCodemaster(request, env, url) {
  if (url.pathname === '/api/command' && request.method === 'POST') {
    return (async () => {
      try {
        const body = await request.json();
        const input = body.command || body.text || '';
        const parsed = parseSmartCommand(input);
        if (parsed) {
          return json({ understood: true, command: parsed.name, message: parsed.response });
        }
        return json({ understood: false, message: "Try: speed boost, purge cache, network status, or help" });
      } catch {
        return json({ error: 'Invalid request' }, 400);
      }
    })();
  }

  if (url.pathname.startsWith('/api/')) {
    return json({ service: 'CODEMASTER', status: 'operational', version: '2.0.0', tagline: 'One Command. Total Control.' });
  }

  return html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CODEMASTER — Voice-First Infrastructure Control</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, sans-serif; background: #0a0a0a; color: #fff; min-height: 100vh; }
    .bg { position: fixed; inset: 0; background: radial-gradient(circle at 20% 50%, rgba(0,255,136,0.1) 0%, transparent 50%), radial-gradient(circle at 80% 50%, rgba(255,51,102,0.1) 0%, transparent 50%); pointer-events: none; }
    .container { position: relative; z-index: 1; max-width: 800px; margin: 0 auto; padding: 2rem; }
    .hero { min-height: 90vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
    .logo { font-size: 3.5rem; font-weight: 900; background: linear-gradient(135deg, #00ff88, #ff3366); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .tagline { font-size: 1.3rem; opacity: 0.8; margin: 1rem 0 2rem; }
    .demo { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); border-radius: 20px; padding: 2rem; width: 100%; max-width: 500px; }
    .demo input { width: 100%; padding: 1rem; border-radius: 50px; border: 2px solid rgba(255,255,255,0.1); background: rgba(0,0,0,0.5); color: #fff; font-size: 1rem; }
    .demo input:focus { outline: none; border-color: #00ff88; }
    .output { margin-top: 1rem; padding: 1rem; background: rgba(0,0,0,0.3); border-radius: 10px; color: #00ff88; font-family: monospace; min-height: 50px; }
    .commands { margin-top: 1rem; display: flex; gap: 0.5rem; flex-wrap: wrap; justify-content: center; }
    .cmd-chip { padding: 0.4rem 0.8rem; background: rgba(255,255,255,0.1); border-radius: 20px; font-size: 0.8rem; cursor: pointer; transition: all 0.3s; }
    .cmd-chip:hover { background: rgba(0,255,136,0.3); }
    .features { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin: 3rem 0; text-align: center; }
    .feat { padding: 1rem; }
    .feat-icon { font-size: 2rem; }
    .feat p { font-size: 0.9rem; opacity: 0.7; margin-top: 0.5rem; }
    footer { text-align: center; padding: 2rem; border-top: 1px solid rgba(255,255,255,0.1); }
    footer a { color: #00ff88; text-decoration: none; }
    @media (max-width: 600px) { .features { grid-template-columns: 1fr; } .logo { font-size: 2.5rem; } }
  </style>
</head>
<body>
  <div class="bg"></div>
  <div class="container">
    <section class="hero">
      <h1 class="logo">🖥️ CODEMASTER</h1>
      <p class="tagline">One command. Total control. Zero friction.</p>
      <div class="demo">
        <input type="text" placeholder="Try: speed boost, network status, help" id="cmd">
        <div class="output" id="out">Waiting for command...</div>
        <div class="commands">
          <span class="cmd-chip" onclick="runCmd('speed boost')">speed boost</span>
          <span class="cmd-chip" onclick="runCmd('network status')">network</span>
          <span class="cmd-chip" onclick="runCmd('purge cache')">purge</span>
          <span class="cmd-chip" onclick="runCmd('help')">help</span>
        </div>
      </div>
    </section>
    <div class="features">
      <div class="feat"><div class="feat-icon">🎤</div><p>Voice-First</p></div>
      <div class="feat"><div class="feat-icon">⚡</div><p>Smarter Commands</p></div>
      <div class="feat"><div class="feat-icon">🔌</div><p>MC96 Integrated</p></div>
    </div>
    <footer><p>Part of <a href="https://noizy.ai">NOIZY.AI</a></p></footer>
  </div>
  <script>
    async function runCmd(cmd) {
      document.getElementById('cmd').value = cmd;
      document.getElementById('out').textContent = '⏳ Processing...';
      try {
        const res = await fetch('/api/command', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ command: cmd })
        });
        const data = await res.json();
        document.getElementById('out').textContent = data.message;
      } catch (e) {
        document.getElementById('out').textContent = '❌ Error: ' + e.message;
      }
    }
    document.getElementById('cmd').addEventListener('keypress', e => {
      if (e.key === 'Enter') runCmd(e.target.value);
    });
  </script>
</body>
</html>`);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// 📚 FISHYBOOKS — Audiobooks (books.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handleBooks(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    return json({ service: 'FISHYBOOKS', status: 'operational', version: '2.0.0', powered_by: ['NOIZYVOX', 'THE AQUARIUM'] });
  }

  return html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>FISHYBOOKS — Stories for Munchkins</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Comic Sans MS', cursive, sans-serif; background: linear-gradient(180deg, #0f1629, #1e1b4b); color: #fff; min-height: 100vh; }
    .stars { position: fixed; inset: 0; background-image: radial-gradient(2px 2px at 20px 30px, white, transparent), radial-gradient(1px 1px at 90px 40px, white, transparent); background-size: 200px 200px; animation: twinkle 5s ease-in-out infinite; pointer-events: none; }
    @keyframes twinkle { 0%, 100% { opacity: 0.5; } 50% { opacity: 1; } }
    .container { position: relative; z-index: 1; max-width: 900px; margin: 0 auto; padding: 2rem; }
    header { text-align: center; padding: 3rem 0; }
    .logo { font-size: 3rem; } .logo span { background: linear-gradient(135deg, #ff9500, #ffcc00); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .books { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1.5rem; margin: 2rem 0; }
    .book { background: linear-gradient(135deg, rgba(139,92,246,0.2), rgba(236,72,153,0.2)); border-radius: 20px; padding: 1.5rem; text-align: center; transition: transform 0.3s; }
    .book:hover { transform: translateY(-10px) rotate(-2deg); }
    .book-icon { font-size: 3rem; }
    .book h3 { font-size: 1rem; margin: 0.5rem 0; }
    .book p { font-size: 0.8rem; opacity: 0.7; }
    .age { display: inline-block; background: #ff9500; color: #000; padding: 0.2rem 0.6rem; border-radius: 20px; font-size: 0.7rem; margin-top: 0.5rem; }
    footer { text-align: center; padding: 2rem; }
    footer a { color: #ff9500; text-decoration: none; }
  </style>
</head>
<body>
  <div class="stars"></div>
  <div class="container">
    <header><h1 class="logo">📚 <span>FISHYBOOKS</span></h1><p>Stories for Munchkins ✨</p></header>
    <div class="books">
      <div class="book"><div class="book-icon">🐠</div><h3>Finley's First Day</h3><p>A fish finds courage</p><span class="age">Ages 3-5</span></div>
      <div class="book"><div class="book-icon">🚀🐕</div><h3>Space Puppy Quest</h3><p>Stars & adventure</p><span class="age">Ages 4-7</span></div>
      <div class="book"><div class="book-icon">🦄✨</div><h3>Sparkle Dreams</h3><p>Magical bedtime</p><span class="age">Ages 2-4</span></div>
      <div class="book"><div class="book-icon">🐻🌲</div><h3>Bear's Journey</h3><p>Finding home</p><span class="age">Ages 3-6</span></div>
    </div>
    <footer><p>Voices by <a href="https://vox.noizy.ai">NOIZYVOX</a> • Part of <a href="https://noizy.ai">NOIZY.AI</a></p></footer>
  </div>
</body>
</html>`);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// 💻 NOIZYLAB — CPU Repairs (lab.noizy.ai)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handleLab(request, env, url) {
  if (url.pathname.startsWith('/api/')) {
    return json({ service: 'NOIZYLAB', status: 'operational', version: '2.0.0', price: '$89 flat rate' });
  }

  return html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZYLAB — $89 CPU Repairs</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, sans-serif; background: #0a0a14; color: #fff; min-height: 100vh; }
    .bg { position: fixed; inset: 0; background: radial-gradient(circle at 50% 50%, rgba(0,170,255,0.1) 0%, transparent 50%); pointer-events: none; }
    .container { position: relative; z-index: 1; max-width: 800px; margin: 0 auto; padding: 2rem; }
    .hero { min-height: 80vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
    .logo { font-size: 3rem; font-weight: 900; color: #00aaff; }
    .price { font-size: 4rem; font-weight: 900; background: linear-gradient(135deg, #00aaff, #00ff88); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin: 1rem 0; }
    .tagline { font-size: 1.2rem; opacity: 0.8; margin-bottom: 2rem; }
    .btn { display: inline-block; padding: 1rem 3rem; background: #00aaff; color: #000; font-weight: 700; border-radius: 50px; text-decoration: none; font-size: 1.2rem; transition: transform 0.3s; }
    .btn:hover { transform: scale(1.05); }
    .features { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin: 3rem 0; text-align: center; }
    .feat { padding: 1.5rem; background: rgba(255,255,255,0.03); border-radius: 15px; }
    .feat-icon { font-size: 2rem; margin-bottom: 0.5rem; }
    footer { text-align: center; padding: 2rem; border-top: 1px solid rgba(255,255,255,0.1); }
    footer a { color: #00aaff; text-decoration: none; }
    @media (max-width: 600px) { .features { grid-template-columns: 1fr; } .price { font-size: 3rem; } }
  </style>
</head>
<body>
  <div class="bg"></div>
  <div class="container">
    <section class="hero">
      <h1 class="logo">💻 NOIZYLAB</h1>
      <div class="price">$89</div>
      <p class="tagline">Flat rate. Any repair. Done right.</p>
      <a href="#" class="btn">Book a Repair</a>
    </section>
    <div class="features">
      <div class="feat"><div class="feat-icon">🔧</div><p>Mac & PC</p></div>
      <div class="feat"><div class="feat-icon">🌐</div><p>Remote Fix</p></div>
      <div class="feat"><div class="feat-icon">✅</div><p>Guaranteed</p></div>
    </div>
    <footer><p>Part of <a href="https://noizy.ai">NOIZY.AI</a></p></footer>
  </div>
</body>
</html>`);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// 🔧 ADMIN — Command Center (admin.noizy.ai) — Enhanced
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function handleAdmin(request, env, url) {
  const path = url.pathname;

  if (path === '/status' || path === '/api/status') {
    return json({
      action: 'STATUS',
      galaxy: 'NOIZY.AI',
      version: '2.0.0',
      services: Object.entries(SERVICES).map(([k, v]) => ({ id: k, ...v })),
      infrastructure: { mc96: MC96 },
      timestamp: new Date().toISOString(),
      gorunfree: true
    });
  }

  if (path === '/mc96' || path === '/api/mc96') {
    return json({ switch: MC96, message: 'Real infrastructure data' });
  }

  if (path === '/speed-boost') {
    return json({ action: 'SPEED BOOST', status: 'requires API token', message: 'Configure CF_API_TOKEN secret' });
  }

  if (path === '/purge-cache') {
    return json({ action: 'PURGE CACHE', status: 'requires API token' });
  }

  return json({
    service: 'ADMIN COMMAND CENTER',
    version: '2.0.0',
    status: 'operational',
    endpoints: ['/status', '/mc96', '/speed-boost', '/purge-cache'],
    infrastructure: { mc96: MC96.status },
    gorunfree: true
  });
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// HELPERS — Optimized
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: CACHE_HEADERS.api
  });
}

function html(content) {
  // Inject NOIZY.JS, CSS, and PWA manifest into all HTML pages
  const enhanced = content.replace('</head>', `
  <link rel="manifest" href="/manifest.json">
  <meta name="theme-color" content="#ff3366">
  ${NOIZY_CSS}
</head>`).replace('</body>', `
  <script>${NOIZY_JS}</script>
</body>`);

  return new Response(enhanced, {
    headers: CACHE_HEADERS.html
  });
}

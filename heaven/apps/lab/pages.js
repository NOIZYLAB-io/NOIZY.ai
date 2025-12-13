/**
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 * NOIZYLAB HTML PAGES
 *
 * Static HTML pages exported as template literals for Cloudflare Workers
 * These are embedded at build time to avoid external file reads at runtime
 *
 * GORUNFREE - Rob Plowman + Claude - December 2025
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 */

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// LANDING PAGE (/)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

export const LAB_INDEX_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NOIZYLAB - $89 CPU Repair | Ottawa</title>
  <meta name="description" content="Fast, fair, fixed. $89 flat-rate CPU repair in Ottawa. Same-week turnaround. Mac & PC. 40+ years experience.">
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    :root { --brand: #10b981; }
    .brand-bg { background-color: var(--brand); }
    .brand-text { color: var(--brand); }
    *:focus { outline: 3px solid var(--brand); outline-offset: 2px; }
    .skip-link { position: absolute; top: -40px; left: 0; background: #000; color: #fff; padding: 8px 16px; z-index: 100; }
    .skip-link:focus { top: 0; }
    @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
    .float { animation: float 6s ease-in-out infinite; }
    @keyframes pulse-glow { 0%, 100% { box-shadow: 0 0 20px rgba(16, 185, 129, 0.3); } 50% { box-shadow: 0 0 40px rgba(16, 185, 129, 0.6); } }
    .pulse-glow { animation: pulse-glow 2s ease-in-out infinite; }
  </style>
</head>
<body class="bg-gray-900 text-white min-h-screen">
  <a href="#main" class="skip-link">Skip to main content</a>
  <nav class="p-4 flex justify-between items-center max-w-6xl mx-auto">
    <a href="/" class="text-2xl font-bold brand-text">💻 NOIZYLAB</a>
    <div class="flex items-center gap-6">
      <a href="/book" class="hover:text-emerald-400 transition hidden sm:inline">Book Repair</a>
      <a href="/status" class="hover:text-emerald-400 transition hidden sm:inline">Track Repair</a>
      <a href="/book" class="brand-bg text-white font-bold py-2 px-4 rounded-lg hover:opacity-90 transition sm:hidden">Book Now</a>
    </div>
  </nav>
  <main id="main" class="max-w-6xl mx-auto px-4 py-16">
    <section class="text-center mb-20">
      <div class="float inline-block mb-6"><span class="text-8xl">💻</span></div>
      <h1 class="text-5xl md:text-7xl font-bold mb-6"><span class="brand-text">$89</span> CPU Repair</h1>
      <p class="text-xl md:text-2xl text-gray-300 mb-4">Fast. Fair. Fixed.</p>
      <p class="text-lg text-gray-400 mb-8 max-w-xl mx-auto">Ottawa's flat-rate computer repair shop. Mac & PC. No hidden fees. Same week turnaround.</p>
      <div class="flex flex-col sm:flex-row gap-4 justify-center">
        <a href="/book" class="inline-block brand-bg text-white text-xl font-bold py-4 px-8 rounded-lg hover:opacity-90 transition pulse-glow">Book Your Repair →</a>
        <a href="tel:+16135551234" class="inline-block bg-gray-800 text-white text-xl font-bold py-4 px-8 rounded-lg hover:bg-gray-700 transition border border-gray-700">📞 Call Now</a>
      </div>
    </section>
    <section class="mb-20">
      <h2 class="text-3xl font-bold text-center mb-4">What We Fix</h2>
      <p class="text-gray-400 text-center mb-12">Everything computer. One price. No surprises.</p>
      <div class="grid md:grid-cols-3 gap-6">
        <div class="bg-gray-800/50 p-6 rounded-xl border border-gray-700"><div class="text-4xl mb-4">🔌</div><h3 class="text-xl font-bold mb-2">Won't Turn On</h3><p class="text-gray-400">Power issues, dead batteries, no boot.</p></div>
        <div class="bg-gray-800/50 p-6 rounded-xl border border-gray-700"><div class="text-4xl mb-4">🐢</div><h3 class="text-xl font-bold mb-2">Running Slow</h3><p class="text-gray-400">Speed optimization, SSD upgrades, memory boost.</p></div>
        <div class="bg-gray-800/50 p-6 rounded-xl border border-gray-700"><div class="text-4xl mb-4">💀</div><h3 class="text-xl font-bold mb-2">Blue Screen / Crashes</h3><p class="text-gray-400">System errors, random restarts, freezing.</p></div>
        <div class="bg-gray-800/50 p-6 rounded-xl border border-gray-700"><div class="text-4xl mb-4">🦠</div><h3 class="text-xl font-bold mb-2">Virus & Malware</h3><p class="text-gray-400">Complete removal, security hardening.</p></div>
        <div class="bg-gray-800/50 p-6 rounded-xl border border-gray-700"><div class="text-4xl mb-4">💾</div><h3 class="text-xl font-bold mb-2">Data Recovery</h3><p class="text-gray-400">Lost files, failed drives, accidental deletion.</p></div>
        <div class="bg-gray-800/50 p-6 rounded-xl border border-gray-700"><div class="text-4xl mb-4">⬆️</div><h3 class="text-xl font-bold mb-2">Hardware Upgrades</h3><p class="text-gray-400">RAM, SSD, graphics card. Parts at cost.</p></div>
      </div>
    </section>
    <section class="mb-20">
      <h2 class="text-3xl font-bold text-center mb-4">How It Works</h2>
      <div class="grid md:grid-cols-3 gap-8">
        <div class="bg-gray-800 p-8 rounded-xl text-center"><div class="w-12 h-12 brand-bg rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">1</div><h3 class="text-xl font-bold mb-2">Book Online</h3><p class="text-gray-400">Tell us what's wrong. Takes 2 minutes.</p></div>
        <div class="bg-gray-800 p-8 rounded-xl text-center"><div class="w-12 h-12 brand-bg rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">2</div><h3 class="text-xl font-bold mb-2">We Fix It</h3><p class="text-gray-400">$89 flat rate. Same week turnaround.</p></div>
        <div class="bg-gray-800 p-8 rounded-xl text-center"><div class="w-12 h-12 brand-bg rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">3</div><h3 class="text-xl font-bold mb-2">Done</h3><p class="text-gray-400">Pick up or delivery. 30-day warranty.</p></div>
      </div>
    </section>
    <section class="mb-20">
      <h2 class="text-3xl font-bold text-center mb-4">Simple Pricing</h2>
      <div class="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
        <div class="bg-gray-800 p-8 rounded-xl border-2 border-gray-700">
          <div class="text-sm text-gray-400 mb-2">Standard Repair</div>
          <div class="text-5xl font-bold brand-text mb-2">$89</div>
          <div class="text-gray-400 mb-6">Within a week</div>
          <ul class="space-y-3 mb-8"><li class="flex items-center gap-2"><span class="brand-text">✓</span> Full diagnosis</li><li class="flex items-center gap-2"><span class="brand-text">✓</span> All labor included</li><li class="flex items-center gap-2"><span class="brand-text">✓</span> 30-day warranty</li></ul>
          <a href="/book" class="block w-full text-center brand-bg text-white font-bold py-3 rounded-lg">Book Standard</a>
        </div>
        <div class="bg-gray-800 p-8 rounded-xl border-2 border-emerald-500 relative">
          <div class="absolute -top-3 left-1/2 transform -translate-x-1/2 brand-bg text-white text-xs font-bold px-3 py-1 rounded-full">PRIORITY</div>
          <div class="text-sm text-gray-400 mb-2">Rush Repair</div>
          <div class="text-5xl font-bold brand-text mb-2">$119</div>
          <div class="text-gray-400 mb-6">24-48 hours</div>
          <ul class="space-y-3 mb-8"><li class="flex items-center gap-2"><span class="brand-text">✓</span> Everything in Standard</li><li class="flex items-center gap-2"><span class="brand-text">✓</span> Priority queue</li><li class="flex items-center gap-2"><span class="brand-text">✓</span> Direct communication</li></ul>
          <a href="/book?urgency=rush" class="block w-full text-center brand-bg text-white font-bold py-3 rounded-lg">Book Rush</a>
        </div>
      </div>
    </section>
    <section class="text-center bg-gray-800 p-8 md:p-12 rounded-2xl">
      <h2 class="text-3xl font-bold mb-4">Ready to fix your computer?</h2>
      <p class="text-gray-400 mb-8">Get back to what matters. Book now.</p>
      <a href="/book" class="inline-block brand-bg text-white text-xl font-bold py-4 px-8 rounded-lg">Book Now — $89</a>
      <p class="text-gray-400 mt-6">Or call: <a href="tel:+16135551234" class="brand-text hover:underline font-bold">(613) 555-1234</a></p>
    </section>
  </main>
  <footer class="max-w-6xl mx-auto px-4 py-12 text-center text-gray-500">
    <p>© 2025 NOIZYLAB. Ottawa, Ontario.</p>
    <p class="mt-2">Part of <a href="https://noizy.ai" class="brand-text hover:underline">NOIZY.AI</a></p>
  </footer>
</body>
</html>`;

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// BOOKING PAGE (/book)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

export const LAB_BOOK_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Book a Repair - NOIZYLAB</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    :root { --brand: #10b981; }
    .brand-bg { background-color: var(--brand); }
    .brand-text { color: var(--brand); }
    *:focus { outline: 3px solid var(--brand); outline-offset: 2px; }
    .spinner { border: 3px solid #374151; border-top: 3px solid var(--brand); border-radius: 50%; width: 24px; height: 24px; animation: spin 1s linear infinite; }
    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
  </style>
</head>
<body class="bg-gray-900 text-white min-h-screen">
  <nav class="p-4 flex justify-between items-center max-w-4xl mx-auto">
    <a href="/" class="text-2xl font-bold brand-text">💻 NOIZYLAB</a>
    <a href="/status" class="hover:text-emerald-400 transition">Track Repair</a>
  </nav>
  <main class="max-w-2xl mx-auto px-4 py-8">
    <h1 class="text-4xl font-bold mb-2">Book Your Repair</h1>
    <p class="text-gray-400 mb-8">$89 flat rate. No surprises.</p>
    <form id="repair-form" class="space-y-6">
      <div>
        <label for="name" class="block text-sm font-medium mb-2">Your Name *</label>
        <input type="text" id="name" name="name" required class="w-full p-4 rounded-lg bg-gray-800 border border-gray-700 focus:border-emerald-500" placeholder="Jane Smith">
      </div>
      <div>
        <label for="email" class="block text-sm font-medium mb-2">Email *</label>
        <input type="email" id="email" name="email" required class="w-full p-4 rounded-lg bg-gray-800 border border-gray-700 focus:border-emerald-500" placeholder="jane@example.com">
      </div>
      <div>
        <label for="phone" class="block text-sm font-medium mb-2">Phone *</label>
        <input type="tel" id="phone" name="phone" required class="w-full p-4 rounded-lg bg-gray-800 border border-gray-700 focus:border-emerald-500" placeholder="(613) 555-1234">
      </div>
      <div>
        <label for="device" class="block text-sm font-medium mb-2">Device Type *</label>
        <select id="device" name="device" required class="w-full p-4 rounded-lg bg-gray-800 border border-gray-700 focus:border-emerald-500">
          <option value="">Select your device...</option>
          <option value="MacBook Air">MacBook Air</option>
          <option value="MacBook Pro">MacBook Pro</option>
          <option value="iMac">iMac</option>
          <option value="Mac Mini">Mac Mini</option>
          <option value="Desktop PC">Desktop PC</option>
          <option value="Laptop">Laptop</option>
          <option value="Gaming PC">Gaming PC</option>
          <option value="Other">Other</option>
        </select>
      </div>
      <div>
        <label for="issue" class="block text-sm font-medium mb-2">What's wrong? *</label>
        <textarea id="issue" name="issue" required rows="4" class="w-full p-4 rounded-lg bg-gray-800 border border-gray-700 focus:border-emerald-500" placeholder="Describe the issue..."></textarea>
      </div>
      <div>
        <label class="block text-sm font-medium mb-4">How urgent? *</label>
        <div class="grid grid-cols-2 gap-4">
          <label class="cursor-pointer">
            <input type="radio" name="urgency" value="normal" class="sr-only peer" checked>
            <div class="p-4 rounded-lg bg-gray-800 border-2 border-gray-700 peer-checked:border-emerald-500">
              <div class="font-bold text-lg">Standard — $89</div>
              <div class="text-gray-400 text-sm">Within a week</div>
            </div>
          </label>
          <label class="cursor-pointer">
            <input type="radio" name="urgency" value="rush" class="sr-only peer">
            <div class="p-4 rounded-lg bg-gray-800 border-2 border-gray-700 peer-checked:border-emerald-500">
              <div class="font-bold text-lg">Rush — $119</div>
              <div class="text-gray-400 text-sm">24-48 hours</div>
            </div>
          </label>
        </div>
      </div>
      <button type="submit" id="submit-btn" class="w-full brand-bg text-white text-xl font-bold py-4 rounded-lg hover:opacity-90 transition flex items-center justify-center gap-2">
        <span>Submit Request</span>
      </button>
    </form>
    <div id="success-message" class="hidden text-center py-12">
      <div class="text-7xl mb-6">✅</div>
      <h2 class="text-3xl font-bold mb-4">Request Submitted!</h2>
      <p class="text-gray-400 mb-6">We'll contact you within 24 hours.</p>
      <div class="bg-gray-800 rounded-xl p-6 mb-8">
        <div class="text-sm text-gray-400 mb-2">Your Repair ID</div>
        <div id="repair-id" class="text-2xl font-mono brand-text font-bold">REP-XXXXXX</div>
      </div>
      <a href="/status" class="inline-block brand-bg text-white font-bold py-3 px-6 rounded-lg">Track Your Repair →</a>
    </div>
  </main>
  <script>
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('urgency') === 'rush') document.querySelector('input[name="urgency"][value="rush"]').checked = true;

    document.getElementById('repair-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      const button = document.getElementById('submit-btn');
      button.disabled = true;
      button.innerHTML = '<div class="spinner"></div><span>Processing...</span>';

      const data = {
        customer_name: form.name.value,
        customer_email: form.email.value,
        customer_phone: form.phone.value,
        device_type: form.device.value,
        issue: form.issue.value,
        urgency: form.urgency.value
      };

      try {
        const response = await fetch('/api/repairs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        const result = await response.json();

        if (result.success) {
          document.getElementById('repair-id').textContent = result.repair_id;
          form.classList.add('hidden');
          document.getElementById('success-message').classList.remove('hidden');
        } else {
          throw new Error(result.error || 'Something went wrong');
        }
      } catch (error) {
        alert('Error: ' + error.message);
        button.disabled = false;
        button.innerHTML = '<span>Submit Request</span>';
      }
    });
  </script>
</body>
</html>`;

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// STATUS PAGE (/status)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════

export const LAB_STATUS_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Track Your Repair - NOIZYLAB</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    :root { --brand: #10b981; }
    .brand-bg { background-color: var(--brand); }
    .brand-text { color: var(--brand); }
    *:focus { outline: 3px solid var(--brand); outline-offset: 2px; }
    .skeleton { background: linear-gradient(90deg, #1f2937 25%, #374151 50%, #1f2937 75%); background-size: 200% 100%; animation: skeleton 1.5s ease-in-out infinite; }
    @keyframes skeleton { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
    .pulse { animation: pulse 2s ease-in-out infinite; }
  </style>
</head>
<body class="bg-gray-900 text-white min-h-screen">
  <nav class="p-4 flex justify-between items-center max-w-4xl mx-auto">
    <a href="/" class="text-2xl font-bold brand-text">💻 NOIZYLAB</a>
    <a href="/book" class="brand-bg text-white font-bold py-2 px-4 rounded-lg">Book New Repair</a>
  </nav>
  <main class="max-w-2xl mx-auto px-4 py-8">
    <h1 class="text-4xl font-bold mb-2">Track Your Repair</h1>
    <p class="text-gray-400 mb-8">Enter your repair ID or email address.</p>
    <form id="lookup-form" class="mb-8">
      <div class="flex gap-2">
        <input type="text" id="lookup" name="lookup" required class="flex-1 p-4 rounded-lg bg-gray-800 border border-gray-700 focus:border-emerald-500 text-lg" placeholder="REP-123456 or your@email.com">
        <button type="submit" class="brand-bg px-6 rounded-lg font-bold hover:opacity-90 transition">🔍 Find</button>
      </div>
    </form>
    <div id="loading-state" class="hidden">
      <div class="bg-gray-800 rounded-xl p-6 mb-6">
        <div class="skeleton h-8 w-48 rounded mb-2"></div>
        <div class="skeleton h-4 w-32 rounded"></div>
      </div>
    </div>
    <div id="status-display" class="hidden">
      <div class="bg-gray-800 rounded-xl p-6 mb-6">
        <div class="flex justify-between items-start gap-4 mb-6">
          <div>
            <h2 class="text-2xl font-bold" id="status-device">MacBook Pro</h2>
            <p class="text-gray-400 font-mono" id="status-id">REP-123456</p>
          </div>
          <span id="status-badge" class="px-4 py-2 rounded-full text-sm font-bold bg-yellow-500/20 text-yellow-400">In Progress</span>
        </div>
        <div class="mb-6">
          <div class="text-sm text-gray-400 mb-1">Issue</div>
          <p class="text-gray-200" id="status-issue">Won't turn on</p>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div class="bg-gray-900/50 p-3 rounded-lg"><div class="text-xs text-gray-500">Submitted</div><div class="font-medium" id="status-date">-</div></div>
          <div class="bg-gray-900/50 p-3 rounded-lg"><div class="text-xs text-gray-500">Service</div><div class="font-medium" id="status-service">-</div></div>
          <div class="bg-gray-900/50 p-3 rounded-lg"><div class="text-xs text-gray-500">Price</div><div class="font-medium brand-text" id="status-price">-</div></div>
          <div class="bg-gray-900/50 p-3 rounded-lg"><div class="text-xs text-gray-500">Payment</div><div class="font-medium" id="status-payment">-</div></div>
        </div>
      </div>
      <div class="bg-gray-800 rounded-xl p-6 mb-6">
        <h3 class="font-bold mb-6">Activity Timeline</h3>
        <div class="space-y-6" id="status-timeline"></div>
      </div>
    </div>
    <div id="multiple-repairs" class="hidden">
      <div class="bg-gray-800 rounded-xl p-6 mb-6">
        <h2 class="text-xl font-bold mb-4">Multiple Repairs Found</h2>
        <div id="repairs-list" class="space-y-3"></div>
      </div>
    </div>
    <div id="not-found" class="hidden text-center py-12">
      <div class="text-7xl mb-6">🔍</div>
      <h2 class="text-2xl font-bold mb-4">Repair Not Found</h2>
      <p class="text-gray-400 mb-6">Double-check your repair ID or email.</p>
      <a href="/book" class="brand-bg text-white font-bold py-3 px-6 rounded-lg">Book a Repair</a>
    </div>
  </main>
  <script>
    const statusColors = {
      'new': { bg: 'bg-blue-500/20', text: 'text-blue-400', label: 'Received' },
      'diagnosed': { bg: 'bg-purple-500/20', text: 'text-purple-400', label: 'Diagnosed' },
      'in_progress': { bg: 'bg-yellow-500/20', text: 'text-yellow-400', label: 'In Progress' },
      'waiting_parts': { bg: 'bg-orange-500/20', text: 'text-orange-400', label: 'Waiting for Parts' },
      'complete': { bg: 'bg-green-500/20', text: 'text-green-400', label: 'Complete' },
      'delivered': { bg: 'bg-emerald-500/20', text: 'text-emerald-400', label: 'Delivered' }
    };
    let currentLookup = '';

    document.getElementById('lookup-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const lookup = document.getElementById('lookup').value.trim();
      currentLookup = lookup;
      await fetchRepairStatus(lookup);
    });

    async function fetchRepairStatus(lookup) {
      hideAll();
      document.getElementById('loading-state').classList.remove('hidden');

      try {
        const response = await fetch('/api/repairs/lookup?q=' + encodeURIComponent(lookup));
        const result = await response.json();
        document.getElementById('loading-state').classList.add('hidden');

        if (result.success) {
          if (result.repairs && result.repairs.length > 1) {
            showMultipleRepairs(result.repairs);
          } else if (result.repair) {
            showRepair(result.repair);
          } else if (result.repairs && result.repairs.length === 1) {
            showRepair(result.repairs[0]);
          } else {
            showNotFound();
          }
        } else {
          showNotFound();
        }
      } catch (error) {
        document.getElementById('loading-state').classList.add('hidden');
        showNotFound();
      }
    }

    function hideAll() {
      ['status-display', 'not-found', 'multiple-repairs', 'loading-state'].forEach(id => document.getElementById(id).classList.add('hidden'));
    }

    function showNotFound() {
      hideAll();
      document.getElementById('not-found').classList.remove('hidden');
    }

    function showMultipleRepairs(repairs) {
      hideAll();
      const list = document.getElementById('repairs-list');
      list.innerHTML = repairs.map(repair => {
        const status = statusColors[repair.status] || statusColors['new'];
        return '<button onclick="selectRepair(\\'' + repair.id + '\\')" class="w-full text-left bg-gray-900/50 p-4 rounded-lg hover:bg-gray-700 transition"><div class="flex justify-between items-center"><div><div class="font-bold">' + repair.device_type + '</div><div class="text-sm text-gray-400">' + repair.id + '</div></div><span class="px-3 py-1 rounded-full text-xs font-bold ' + status.bg + ' ' + status.text + '">' + status.label + '</span></div></button>';
      }).join('');
      document.getElementById('multiple-repairs').classList.remove('hidden');
    }

    function selectRepair(repairId) { fetchRepairStatus(repairId); }

    function showRepair(repair) {
      hideAll();
      document.getElementById('status-display').classList.remove('hidden');
      document.getElementById('status-device').textContent = repair.device_type;
      document.getElementById('status-id').textContent = repair.id;
      document.getElementById('status-issue').textContent = repair.issue.split('\\n')[0];

      const status = statusColors[repair.status] || statusColors['new'];
      const badge = document.getElementById('status-badge');
      badge.textContent = status.label;
      badge.className = 'px-4 py-2 rounded-full text-sm font-bold ' + status.bg + ' ' + status.text;
      if (['in_progress', 'diagnosed'].includes(repair.status)) badge.classList.add('pulse');

      const date = new Date(repair.created_at);
      document.getElementById('status-date').textContent = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      document.getElementById('status-service').textContent = repair.urgency === 'rush' ? 'Rush' : 'Standard';
      document.getElementById('status-price').textContent = '$' + (repair.price || 89);
      document.getElementById('status-payment').textContent = repair.payment_status || 'Pending';

      buildTimeline(repair.timeline || []);

      const url = new URL(window.location);
      url.searchParams.set('id', repair.id);
      window.history.pushState({}, '', url);
    }

    function buildTimeline(events) {
      const timeline = document.getElementById('status-timeline');
      if (!events || events.length === 0) {
        timeline.innerHTML = '<p class="text-gray-500">No activity yet.</p>';
        return;
      }
      timeline.innerHTML = events.map((event, i) => {
        const date = new Date(event.created_at || event.date);
        const formattedDate = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
        const isFirst = i === 0;
        return '<div class="flex gap-4"><div class="flex flex-col items-center"><div class="w-3 h-3 rounded-full ' + (isFirst ? 'brand-bg' : 'bg-gray-600') + '"></div>' + (i < events.length - 1 ? '<div class="w-0.5 flex-1 bg-gray-700 my-1"></div>' : '') + '</div><div class="pb-4 flex-1"><div class="flex justify-between"><p class="font-bold ' + (isFirst ? 'brand-text' : '') + '">' + event.title + '</p><span class="text-xs text-gray-500">' + formattedDate + '</span></div>' + (event.note ? '<p class="text-gray-400 text-sm mt-1">' + event.note + '</p>' : '') + '</div></div>';
      }).join('');
    }

    const urlParams = new URLSearchParams(window.location.search);
    const repairId = urlParams.get('id');
    if (repairId) {
      document.getElementById('lookup').value = repairId;
      currentLookup = repairId;
      fetchRepairStatus(repairId);
    }
  </script>
</body>
</html>`;

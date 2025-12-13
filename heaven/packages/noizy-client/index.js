/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   ███╗   ██╗ ██████╗ ██╗███████╗██╗   ██╗        ██╗███████╗
 *   ████╗  ██║██╔═══██╗██║╚══███╔╝╚██╗ ██╔╝        ██║██╔════╝
 *   ██╔██╗ ██║██║   ██║██║  ███╔╝  ╚████╔╝         ██║███████╗
 *   ██║╚██╗██║██║   ██║██║ ███╔╝    ╚██╔╝     ██   ██║╚════██║
 *   ██║ ╚████║╚██████╔╝██║███████╗   ██║      ╚█████╔╝███████║
 *   ╚═╝  ╚═══╝ ╚═════╝ ╚═╝╚══════╝   ╚═╝       ╚════╝ ╚══════╝
 *
 *   NOIZY.JS — Universal Client Library
 *   Voice Control • Keyboard Shortcuts • Sound Feedback • Analytics
 *
 *   Embedded in every NOIZY.AI page for consistent experience
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

const NOIZY_CLIENT_JS = `
(function() {
  'use strict';

  // ═══════════════════════════════════════════════════════════════════════════
  // NOIZY GLOBAL OBJECT
  // ═══════════════════════════════════════════════════════════════════════════

  window.NOIZY = window.NOIZY || {
    version: '2.5.0',
    service: document.body.dataset.service || 'portal',
    voice: null,
    listening: false,
    muted: localStorage.getItem('noizy_muted') === 'true',

    // ═══════════════════════════════════════════════════════════════════════════
    // VOICE CONTROL SYSTEM
    // ═══════════════════════════════════════════════════════════════════════════

    initVoice: function() {
      if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        console.log('NOIZY: Voice not supported');
        return false;
      }

      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      this.voice = new SpeechRecognition();
      this.voice.continuous = false;
      this.voice.interimResults = false;
      this.voice.lang = 'en-US';

      this.voice.onresult = (event) => {
        const transcript = event.results[0][0].transcript.toLowerCase();
        console.log('NOIZY Voice:', transcript);
        this.processVoiceCommand(transcript);
      };

      this.voice.onend = () => {
        this.listening = false;
        this.updateVoiceIndicator(false);
      };

      this.voice.onerror = (e) => {
        console.log('NOIZY Voice Error:', e.error);
        this.listening = false;
        this.updateVoiceIndicator(false);
      };

      return true;
    },

    listen: function() {
      if (!this.voice) this.initVoice();
      if (!this.voice) return;

      if (this.listening) {
        this.voice.stop();
        this.listening = false;
      } else {
        this.voice.start();
        this.listening = true;
        this.updateVoiceIndicator(true);
        this.playSound('listen');
      }
    },

    processVoiceCommand: function(text) {
      const commands = {
        // Navigation
        'go home': () => window.location.href = 'https://noizy.ai',
        'go to portal': () => window.location.href = 'https://noizy.ai',
        'go to vox': () => window.location.href = 'https://vox.noizy.ai',
        'go to voice': () => window.location.href = 'https://vox.noizy.ai',
        'go to codemaster': () => window.location.href = 'https://codemaster.noizy.ai',
        'go to code': () => window.location.href = 'https://codemaster.noizy.ai',
        'go to books': () => window.location.href = 'https://books.noizy.ai',
        'go to lab': () => window.location.href = 'https://lab.noizy.ai',
        'go to network': () => window.location.href = 'https://net.noizy.ai',
        'go to net': () => window.location.href = 'https://net.noizy.ai',
        'go to admin': () => window.location.href = 'https://admin.noizy.ai',

        // Actions
        'scroll down': () => window.scrollBy(0, 500),
        'scroll up': () => window.scrollBy(0, -500),
        'go back': () => history.back(),
        'refresh': () => location.reload(),
        'mute': () => { this.muted = true; localStorage.setItem('noizy_muted', 'true'); },
        'unmute': () => { this.muted = false; localStorage.setItem('noizy_muted', 'false'); },

        // CODEMASTER specific
        'speed boost': () => this.codemasterCommand('speed boost'),
        'purge cache': () => this.codemasterCommand('purge cache'),
        'network status': () => this.codemasterCommand('network status'),

        // Help
        'help': () => this.showHelp(),
        'what can you do': () => this.showHelp(),
      };

      for (const [trigger, action] of Object.entries(commands)) {
        if (text.includes(trigger)) {
          this.playSound('success');
          action();
          return;
        }
      }

      // Unknown command
      this.playSound('error');
      this.speak("I didn't understand that. Try 'help' for commands.");
    },

    codemasterCommand: async function(cmd) {
      const cmdInput = document.getElementById('cmd');
      const outDiv = document.getElementById('out');

      if (cmdInput && outDiv) {
        cmdInput.value = cmd;
        outDiv.textContent = '⏳ Processing...';

        try {
          const res = await fetch('/api/command', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ command: cmd })
          });
          const data = await res.json();
          outDiv.textContent = data.message;
          this.speak(data.message);
        } catch (e) {
          outDiv.textContent = '❌ Error: ' + e.message;
        }
      }
    },

    updateVoiceIndicator: function(active) {
      const indicator = document.getElementById('noizy-voice-indicator');
      if (indicator) {
        indicator.classList.toggle('active', active);
        indicator.textContent = active ? '🎤 Listening...' : '🎤';
      }
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // TEXT-TO-SPEECH
    // ═══════════════════════════════════════════════════════════════════════════

    speak: function(text) {
      if (this.muted || !('speechSynthesis' in window)) return;

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // SOUND EFFECTS (Web Audio API)
    // ═══════════════════════════════════════════════════════════════════════════

    audioContext: null,

    initAudio: function() {
      if (!this.audioContext) {
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      }
    },

    playSound: function(type) {
      if (this.muted) return;
      this.initAudio();

      const ctx = this.audioContext;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      const sounds = {
        success: { freq: 880, duration: 0.1, type: 'sine' },
        error: { freq: 220, duration: 0.2, type: 'sawtooth' },
        click: { freq: 1000, duration: 0.05, type: 'sine' },
        listen: { freq: 660, duration: 0.15, type: 'sine' },
        nav: { freq: 440, duration: 0.08, type: 'triangle' },
      };

      const sound = sounds[type] || sounds.click;
      osc.type = sound.type;
      osc.frequency.setValueAtTime(sound.freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + sound.duration);

      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + sound.duration);
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // KEYBOARD SHORTCUTS
    // ═══════════════════════════════════════════════════════════════════════════

    initKeyboard: function() {
      document.addEventListener('keydown', (e) => {
        // Don't trigger if typing in input
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

        const shortcuts = {
          'KeyV': () => this.listen(),                    // V = Voice
          'KeyH': () => window.location.href = 'https://noizy.ai', // H = Home
          'KeyM': () => { this.muted = !this.muted; localStorage.setItem('noizy_muted', this.muted); }, // M = Mute
          'Slash': () => this.showHelp(),                 // ? = Help
          'Escape': () => this.closeHelp(),               // Esc = Close
        };

        if (shortcuts[e.code]) {
          e.preventDefault();
          this.playSound('click');
          shortcuts[e.code]();
        }
      });
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // HELP OVERLAY
    // ═══════════════════════════════════════════════════════════════════════════

    showHelp: function() {
      let overlay = document.getElementById('noizy-help');
      if (overlay) {
        overlay.style.display = 'flex';
        return;
      }

      overlay = document.createElement('div');
      overlay.id = 'noizy-help';
      overlay.innerHTML = \`
        <div class="noizy-help-content">
          <h2>🎤 NOIZY Voice Commands</h2>
          <div class="commands-grid">
            <div><strong>Navigation</strong></div>
            <div></div>
            <div>"Go home" / "Go to portal"</div><div>Main hub</div>
            <div>"Go to vox"</div><div>Voice AI Guild</div>
            <div>"Go to codemaster"</div><div>Infrastructure</div>
            <div>"Go to books"</div><div>Audiobooks</div>
            <div>"Go to lab"</div><div>CPU Repairs</div>
            <div>"Go to network"</div><div>MC96 Dashboard</div>
            <div><strong>Actions</strong></div>
            <div></div>
            <div>"Speed boost"</div><div>Optimize site</div>
            <div>"Purge cache"</div><div>Clear cache</div>
            <div>"Network status"</div><div>MC96 status</div>
            <div>"Scroll down/up"</div><div>Navigate</div>
            <div>"Mute" / "Unmute"</div><div>Toggle sound</div>
          </div>
          <h3>⌨️ Keyboard Shortcuts</h3>
          <div class="shortcuts">
            <span><kbd>V</kbd> Voice</span>
            <span><kbd>H</kbd> Home</span>
            <span><kbd>M</kbd> Mute</span>
            <span><kbd>?</kbd> Help</span>
            <span><kbd>Esc</kbd> Close</span>
          </div>
          <button onclick="NOIZY.closeHelp()">Close (Esc)</button>
        </div>
      \`;
      document.body.appendChild(overlay);
    },

    closeHelp: function() {
      const overlay = document.getElementById('noizy-help');
      if (overlay) overlay.style.display = 'none';
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // ANALYTICS
    // ═══════════════════════════════════════════════════════════════════════════

    track: function(event, data = {}) {
      const payload = {
        event,
        service: this.service,
        timestamp: new Date().toISOString(),
        url: window.location.href,
        ...data
      };

      // Send to analytics endpoint (non-blocking)
      navigator.sendBeacon?.('/api/analytics', JSON.stringify(payload));
    },

    // ═══════════════════════════════════════════════════════════════════════════
    // INITIALIZATION
    // ═══════════════════════════════════════════════════════════════════════════

    init: function() {
      console.log('🚀 NOIZY.JS v' + this.version + ' initialized');

      this.initVoice();
      this.initKeyboard();
      this.injectUI();

      // Track page view
      this.track('pageview');

      // Add service worker for PWA
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
      }
    },

    injectUI: function() {
      // Inject voice button
      const btn = document.createElement('button');
      btn.id = 'noizy-voice-indicator';
      btn.className = 'noizy-voice-btn';
      btn.innerHTML = '🎤';
      btn.title = 'Voice Control (V)';
      btn.onclick = () => this.listen();
      document.body.appendChild(btn);

      // Inject help button
      const helpBtn = document.createElement('button');
      helpBtn.className = 'noizy-help-btn';
      helpBtn.innerHTML = '?';
      helpBtn.title = 'Help (?)';
      helpBtn.onclick = () => this.showHelp();
      document.body.appendChild(helpBtn);
    }
  };

  // Auto-init when DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => NOIZY.init());
  } else {
    NOIZY.init();
  }
})();
`;

// CSS for NOIZY UI elements
const NOIZY_CLIENT_CSS = `
<style id="noizy-client-css">
  .noizy-voice-btn {
    position: fixed;
    bottom: 20px;
    right: 20px;
    width: 56px;
    height: 56px;
    border-radius: 50%;
    background: linear-gradient(135deg, #ff3366, #8855ff);
    border: none;
    font-size: 24px;
    cursor: pointer;
    z-index: 9999;
    box-shadow: 0 4px 20px rgba(255,51,102,0.4);
    transition: all 0.3s;
  }
  .noizy-voice-btn:hover { transform: scale(1.1); }
  .noizy-voice-btn.active {
    animation: pulse-voice 1s infinite;
    background: linear-gradient(135deg, #00ff88, #00aaff);
  }
  @keyframes pulse-voice {
    0%, 100% { box-shadow: 0 0 0 0 rgba(0,255,136,0.7); }
    50% { box-shadow: 0 0 0 15px rgba(0,255,136,0); }
  }

  .noizy-help-btn {
    position: fixed;
    bottom: 20px;
    right: 86px;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: rgba(255,255,255,0.1);
    border: 2px solid rgba(255,255,255,0.3);
    color: #fff;
    font-size: 18px;
    font-weight: bold;
    cursor: pointer;
    z-index: 9999;
    transition: all 0.3s;
  }
  .noizy-help-btn:hover {
    background: rgba(255,255,255,0.2);
    border-color: #00ff88;
    color: #00ff88;
  }

  #noizy-help {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.9);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10000;
    backdrop-filter: blur(10px);
  }
  .noizy-help-content {
    background: #111;
    border-radius: 20px;
    padding: 2rem;
    max-width: 500px;
    width: 90%;
    max-height: 80vh;
    overflow-y: auto;
    border: 1px solid rgba(255,255,255,0.1);
  }
  .noizy-help-content h2 {
    color: #ff3366;
    margin-bottom: 1rem;
    text-align: center;
  }
  .noizy-help-content h3 {
    color: #00ff88;
    margin: 1.5rem 0 0.5rem;
  }
  .commands-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.5rem;
    font-size: 0.9rem;
  }
  .commands-grid div:nth-child(odd) { color: #fff; }
  .commands-grid div:nth-child(even) { color: #888; text-align: right; }
  .shortcuts {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    margin: 0.5rem 0;
  }
  .shortcuts kbd {
    background: #333;
    padding: 0.2rem 0.5rem;
    border-radius: 4px;
    margin-right: 0.3rem;
    font-family: monospace;
  }
  .noizy-help-content button {
    width: 100%;
    margin-top: 1.5rem;
    padding: 0.75rem;
    background: #ff3366;
    border: none;
    border-radius: 10px;
    color: #fff;
    font-size: 1rem;
    cursor: pointer;
    transition: all 0.3s;
  }
  .noizy-help-content button:hover { background: #ff4477; }
</style>
`;

// Export for use in worker
export { NOIZY_CLIENT_JS, NOIZY_CLIENT_CSS };

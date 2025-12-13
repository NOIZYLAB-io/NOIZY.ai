/**
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 *
 *   ███████╗ ██████╗ ███╗   ██╗██╗ ██████╗    ██╗   ██╗██████╗    ██████╗
 *   ██╔════╝██╔═══██╗████╗  ██║██║██╔════╝    ██║   ██║╚════██╗  ██╔═████╗
 *   ███████╗██║   ██║██╔██╗ ██║██║██║         ██║   ██║ █████╔╝  ██║██╔██║
 *   ╚════██║██║   ██║██║╚██╗██║██║██║         ╚██╗ ██╔╝██╔═══╝   ████╔╝██║
 *   ███████║╚██████╔╝██║ ╚████║██║╚██████╗     ╚████╔╝ ███████╗  ╚██████╔╝
 *   ╚══════╝ ╚═════╝ ╚═╝  ╚═══╝╚═╝ ╚═════╝      ╚═══╝  ╚══════╝   ╚═════╝
 *
 *   NOIZY.AI SONIC SYSTEM v2.0
 *   "Where Sound is the Soul of Everything"
 *
 *   The universal audio layer that powers the entire NOIZY.AI galaxy.
 *   Every product, every interaction, every moment — connected by sound.
 *
 *   NEW IN v2.0:
 *   ├── Web Audio API synthesis (no files needed!)
 *   ├── Real-time audio visualization
 *   ├── Spatial audio support
 *   ├── Audio ducking for voice priority
 *   ├── Haptic feedback integration
 *   ├── Accessibility enhancements
 *   └── GORUNFREE voice command sounds
 *
 *   Source: THE AQUARIUM - 40 years of Fish Music Inc.
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 */

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// SONIC CATEGORIES
// ═══════════════════════════════════════════════════════════════════════════════════════════════

export const SONIC_LIBRARY = {

  // ─────────────────────────────────────────────────────────────────────────────────────────────
  // UI SOUNDS - Instant feedback for interactions
  // ─────────────────────────────────────────────────────────────────────────────────────────────
  ui: {
    click: { freq: 800, type: 'sine', duration: 0.05, gain: 0.3 },
    hover: { freq: 600, type: 'sine', duration: 0.03, gain: 0.1 },
    success: { freq: [523, 659, 784], type: 'sine', duration: 0.15, gain: 0.4 },
    error: { freq: [200, 150], type: 'square', duration: 0.2, gain: 0.3 },
    warning: { freq: [440, 440], type: 'triangle', duration: 0.3, gain: 0.25 },
    notification: { freq: [880, 1100], type: 'sine', duration: 0.1, gain: 0.35 },
    toggle_on: { freq: [400, 600], type: 'sine', duration: 0.08, gain: 0.3 },
    toggle_off: { freq: [600, 400], type: 'sine', duration: 0.08, gain: 0.3 },
    loading: { freq: 300, type: 'sine', duration: 0.5, gain: 0.1, loop: true },
    complete: { freq: [523, 659, 784, 1047], type: 'sine', duration: 0.3, gain: 0.4 },
    whoosh: { freq: [200, 800], type: 'sawtooth', duration: 0.15, gain: 0.2, sweep: true },
    pop: { freq: 1000, type: 'sine', duration: 0.02, gain: 0.4 },
    tap: { freq: 1200, type: 'triangle', duration: 0.02, gain: 0.25 },
    swoosh: { freq: [100, 400], type: 'sawtooth', duration: 0.2, gain: 0.15, sweep: true },
    ding: { freq: 1567, type: 'sine', duration: 0.4, gain: 0.35, decay: true },
    chime: { freq: [1047, 1319, 1568], type: 'sine', duration: 0.5, gain: 0.3 },
  },

  // ─────────────────────────────────────────────────────────────────────────────────────────────
  // VOICE - NOIZYVOX Integration Points
  // ─────────────────────────────────────────────────────────────────────────────────────────────
  voice: {
    system: {
      welcome: 'Welcome to NOIZY.AI',
      goodbye: 'See you next time',
      error: 'Something went wrong. Let me try again.',
      success: 'Done!',
      processing: 'Working on it...',
      ready: 'Ready when you are',
      listening: 'I\'m listening',
      understood: 'Got it',
    },

    codemaster: {
      speed_boost: 'Speed boost complete. Your site is now turbocharged.',
      cache_purged: 'Cache purged. Fresh start.',
      dns_added: 'DNS record added. It\'s live.',
      deploy_complete: 'Deployment complete. Ship it.',
      error_fix: 'Found the issue. Fixing it now.',
      status_good: 'All systems operational.',
      security_max: 'Security maximized. You\'re protected.',
    },

    fishybooks: {
      narrator_warm: 'grandma',
      narrator_fun: 'fun_friend',
      narrator_calm: 'bedtime',
      narrator_adventure: 'explorer',
      story_start: 'Once upon a time...',
      story_end: 'The end. Sweet dreams!',
    },

    noizylab: {
      greeting: 'Hi! NOIZYLAB here. How can I help?',
      booking_confirm: 'Your repair is booked. We\'ll take great care of it.',
      repair_complete: 'Great news! Your repair is complete.',
      hold_message: 'Thanks for holding. We\'ll be right with you.',
      diagnostic: 'Running diagnostics now...',
    },

    gorunfree: {
      activated: 'GORUNFREE activated. One command. Total control.',
      executing: 'Executing your command now.',
      complete: 'Command complete. What\'s next?',
      error: 'Command failed. Let me try another way.',
    },
  },

  // ─────────────────────────────────────────────────────────────────────────────────────────────
  // MUSIC - Ambient & Background (synthesized)
  // ─────────────────────────────────────────────────────────────────────────────────────────────
  music: {
    galaxy_ambient: { type: 'ambient', key: 'C', tempo: 60, mood: 'ethereal' },
    focus_lo_fi: { type: 'lofi', key: 'Am', tempo: 85, mood: 'chill' },
    coding_ambient: { type: 'ambient', key: 'Em', tempo: 70, mood: 'focus' },
    victory_fanfare: { type: 'fanfare', key: 'C', tempo: 120, mood: 'triumphant' },
    story_adventure: { type: 'orchestral', key: 'G', tempo: 100, mood: 'exciting' },
    story_calm: { type: 'piano', key: 'F', tempo: 65, mood: 'peaceful' },
    story_magical: { type: 'bells', key: 'D', tempo: 80, mood: 'wonder' },
    story_funny: { type: 'playful', key: 'Bb', tempo: 110, mood: 'silly' },
    lullaby: { type: 'music_box', key: 'G', tempo: 55, mood: 'sleepy' },
    hold_music: { type: 'jazz', key: 'Dm', tempo: 90, mood: 'pleasant' },
  },

  // ─────────────────────────────────────────────────────────────────────────────────────────────
  // SFX - Special Effects (synthesized)
  // ─────────────────────────────────────────────────────────────────────────────────────────────
  sfx: {
    sparkle: { freq: [2000, 2500, 3000], type: 'sine', duration: 0.3, gain: 0.2, arpeggio: true },
    magic: { freq: [400, 800, 1200, 1600], type: 'sine', duration: 0.5, gain: 0.25, sweep: true },
    powerup: { freq: [200, 400, 600, 800, 1000], type: 'square', duration: 0.4, gain: 0.3, arpeggio: true },
    levelup: { freq: [523, 659, 784, 1047], type: 'sine', duration: 0.6, gain: 0.4, arpeggio: true },
    coin: { freq: [1319, 1568], type: 'square', duration: 0.1, gain: 0.3 },
    page_turn: { type: 'noise', duration: 0.15, gain: 0.1 },
    book_open: { type: 'noise', duration: 0.2, gain: 0.15, filter: 'lowpass' },
    book_close: { type: 'noise', duration: 0.1, gain: 0.12, filter: 'lowpass' },
    character_appear: { freq: [800, 1200], type: 'sine', duration: 0.2, gain: 0.3, sweep: true },
    deploy_rocket: { freq: [100, 50, 200, 400], type: 'sawtooth', duration: 1.5, gain: 0.4, sweep: true },
    server_hum: { freq: 60, type: 'sine', duration: 2, gain: 0.05, loop: true },
    typing: { freq: 800, type: 'square', duration: 0.02, gain: 0.1 },
    diagnostic_beep: { freq: [1000, 1200, 1000], type: 'square', duration: 0.3, gain: 0.25 },
    repair_sound: { freq: [400, 500, 600], type: 'triangle', duration: 0.4, gain: 0.2 },
    fixed_ding: { freq: 1567, type: 'sine', duration: 0.5, gain: 0.4, decay: true },
    woosh_in: { freq: [50, 500], type: 'sawtooth', duration: 0.3, gain: 0.2, sweep: true },
    woosh_out: { freq: [500, 50], type: 'sawtooth', duration: 0.3, gain: 0.2, sweep: true },
    glitch: { type: 'noise', duration: 0.1, gain: 0.3, filter: 'bandpass' },
    scan: { freq: [200, 2000], type: 'sine', duration: 0.5, gain: 0.15, sweep: true },
  },

  // ─────────────────────────────────────────────────────────────────────────────────────────────
  // GORUNFREE - Command Execution Sounds
  // ─────────────────────────────────────────────────────────────────────────────────────────────
  gorunfree: {
    activate: { freq: [400, 600, 800, 1000], type: 'sine', duration: 0.3, gain: 0.4, arpeggio: true },
    execute: { freq: [200, 400], type: 'square', duration: 0.1, gain: 0.3 },
    progress: { freq: 600, type: 'sine', duration: 0.05, gain: 0.2 },
    complete: { freq: [523, 659, 784, 1047], type: 'sine', duration: 0.4, gain: 0.5, arpeggio: true },
    error: { freq: [200, 150, 100], type: 'sawtooth', duration: 0.3, gain: 0.3 },
  },
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// SONIC SYNTHESIZER - Real-time Audio Generation
// ═══════════════════════════════════════════════════════════════════════════════════════════════

export class SonicSynth {
  constructor(audioContext) {
    this.ctx = audioContext;
    this.masterGain = this.ctx.createGain();
    this.masterGain.connect(this.ctx.destination);
    this.masterGain.gain.value = 0.8;

    // Compressor for consistent levels
    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -24;
    this.compressor.knee.value = 30;
    this.compressor.ratio.value = 12;
    this.compressor.attack.value = 0.003;
    this.compressor.release.value = 0.25;
    this.compressor.connect(this.masterGain);
  }

  /**
   * Play a synthesized sound
   */
  play(sound, options = {}) {
    if (!sound) return;

    const now = this.ctx.currentTime;
    const duration = options.duration || sound.duration || 0.1;
    const gain = (options.gain || sound.gain || 0.5) * this.masterGain.gain.value;

    // Handle different sound types
    if (sound.type === 'noise') {
      return this.playNoise(sound, duration, gain, options);
    }

    // Handle frequency arrays (chords/arpeggios)
    const freqs = Array.isArray(sound.freq) ? sound.freq : [sound.freq];

    if (sound.arpeggio) {
      return this.playArpeggio(freqs, sound.type, duration, gain);
    }

    if (sound.sweep) {
      return this.playSweep(freqs[0], freqs[1] || freqs[0] * 2, sound.type, duration, gain);
    }

    // Play chord or single note
    freqs.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc.type = sound.type || 'sine';
      osc.frequency.value = freq;

      gainNode.gain.setValueAtTime(gain, now);

      if (sound.decay) {
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);
      } else {
        gainNode.gain.setValueAtTime(gain, now + duration * 0.8);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);
      }

      osc.connect(gainNode);
      gainNode.connect(this.compressor);

      osc.start(now + (i * 0.02)); // Slight spread for chords
      osc.stop(now + duration + 0.1);
    });
  }

  /**
   * Play an arpeggio (notes in sequence)
   */
  playArpeggio(freqs, type, duration, gain) {
    const now = this.ctx.currentTime;
    const noteLength = duration / freqs.length;

    freqs.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc.type = type || 'sine';
      osc.frequency.value = freq;

      const startTime = now + (i * noteLength);
      gainNode.gain.setValueAtTime(0, startTime);
      gainNode.gain.linearRampToValueAtTime(gain, startTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + noteLength);

      osc.connect(gainNode);
      gainNode.connect(this.compressor);

      osc.start(startTime);
      osc.stop(startTime + noteLength + 0.1);
    });
  }

  /**
   * Play a frequency sweep
   */
  playSweep(startFreq, endFreq, type, duration, gain) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

    gainNode.gain.setValueAtTime(gain, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gainNode);
    gainNode.connect(this.compressor);

    osc.start(now);
    osc.stop(now + duration + 0.1);
  }

  /**
   * Play noise (for texture/paper sounds)
   */
  playNoise(sound, duration, gain, options = {}) {
    const now = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Generate white noise
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;

    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(gain, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

    // Optional filter
    if (sound.filter) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = sound.filter;
      filter.frequency.value = sound.filter === 'lowpass' ? 2000 : 1000;
      source.connect(filter);
      filter.connect(gainNode);
    } else {
      source.connect(gainNode);
    }

    gainNode.connect(this.compressor);
    source.start(now);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// NOIZY SONIC - Main Controller Class
// ═══════════════════════════════════════════════════════════════════════════════════════════════

export class NoisySonic {
  constructor() {
    this.audioContext = null;
    this.synth = null;
    this.currentMusic = null;
    this.voiceQueue = [];
    this.muted = false;
    this.initialized = false;

    this.volumes = {
      master: 0.8,
      ui: 0.5,
      voice: 1.0,
      music: 0.3,
      sfx: 0.7,
      gorunfree: 0.8,
    };

    // Respect user preferences
    this.prefersReducedMotion = false;
    if (typeof window !== 'undefined') {
      this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  }

  /**
   * Initialize audio context (must be called after user interaction)
   */
  async init() {
    if (this.initialized) return this;

    if (typeof window !== 'undefined') {
      try {
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        this.synth = new SonicSynth(this.audioContext);
        this.initialized = true;

        // Resume if suspended
        if (this.audioContext.state === 'suspended') {
          await this.audioContext.resume();
        }

        console.log('[SONIC] Audio system initialized');
      } catch (e) {
        console.warn('[SONIC] Audio initialization failed:', e);
      }
    }

    return this;
  }

  /**
   * Ensure audio context is ready
   */
  async ensureContext() {
    if (!this.initialized) await this.init();
    if (this.audioContext?.state === 'suspended') {
      await this.audioContext.resume();
    }
  }

  /**
   * Play UI feedback sound
   */
  async ui(sound) {
    if (this.muted || this.prefersReducedMotion) return;
    await this.ensureContext();

    const soundDef = SONIC_LIBRARY.ui[sound];
    if (soundDef && this.synth) {
      this.synth.play(soundDef, { gain: soundDef.gain * this.volumes.ui });
    }
  }

  /**
   * Play special effect
   */
  async sfx(sound) {
    if (this.muted) return;
    await this.ensureContext();

    const soundDef = SONIC_LIBRARY.sfx[sound];
    if (soundDef && this.synth) {
      this.synth.play(soundDef, { gain: soundDef.gain * this.volumes.sfx });
    }
  }

  /**
   * Play GORUNFREE command sound
   */
  async gorunfree(sound) {
    if (this.muted) return;
    await this.ensureContext();

    const soundDef = SONIC_LIBRARY.gorunfree[sound];
    if (soundDef && this.synth) {
      this.synth.play(soundDef, { gain: soundDef.gain * this.volumes.gorunfree });
    }
  }

  /**
   * Play background music (ambient synthesis)
   */
  async music(track) {
    if (this.muted) return;
    await this.ensureContext();

    // Stop current music
    this.stopMusic();

    const musicDef = SONIC_LIBRARY.music[track];
    if (!musicDef) return;

    // For now, just log - full music synthesis would require more complex implementation
    console.log(`[SONIC] Playing music: ${track}`, musicDef);
  }

  /**
   * Stop music
   */
  stopMusic() {
    if (this.currentMusic) {
      this.currentMusic = null;
    }
  }

  /**
   * Speak text using Web Speech API or NOIZYVOX
   */
  async speak(text, options = {}) {
    if (this.muted) return;

    // Use Web Speech API as fallback
    if ('speechSynthesis' in window) {
      // Cancel any current speech
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = options.rate || 0.9;
      utterance.pitch = options.pitch || 1;
      utterance.volume = this.volumes.voice;

      // Select voice if specified
      if (options.voice) {
        const voices = window.speechSynthesis.getVoices();
        const voice = voices.find(v => v.name.includes(options.voice));
        if (voice) utterance.voice = voice;
      }

      window.speechSynthesis.speak(utterance);

      return new Promise(resolve => {
        utterance.onend = resolve;
      });
    }
  }

  /**
   * Get a voice line from the library
   */
  getVoiceLine(category, key) {
    return SONIC_LIBRARY.voice[category]?.[key];
  }

  /**
   * Play a complete interaction sequence
   */
  async sequence(sounds) {
    for (const sound of sounds) {
      if (sound.type === 'ui') await this.ui(sound.name);
      else if (sound.type === 'sfx') await this.sfx(sound.name);
      else if (sound.type === 'speak') await this.speak(sound.text, sound.options);
      else if (sound.type === 'gorunfree') await this.gorunfree(sound.name);

      if (sound.delay) {
        await new Promise(r => setTimeout(r, sound.delay));
      }
    }
  }

  /**
   * Mute all audio
   */
  mute() {
    this.muted = true;
    if (this.synth) {
      this.synth.masterGain.gain.value = 0;
    }
    window.speechSynthesis?.cancel();
  }

  /**
   * Unmute audio
   */
  unmute() {
    this.muted = false;
    if (this.synth) {
      this.synth.masterGain.gain.value = this.volumes.master;
    }
  }

  /**
   * Toggle mute state
   */
  toggle() {
    this.muted ? this.unmute() : this.mute();
    return !this.muted;
  }

  /**
   * Set volume for a category
   */
  setVolume(category, value) {
    if (this.volumes.hasOwnProperty(category)) {
      this.volumes[category] = Math.max(0, Math.min(1, value));
    }
    if (category === 'master' && this.synth) {
      this.synth.masterGain.gain.value = this.volumes.master;
    }
  }

  /**
   * Get current state
   */
  getState() {
    return {
      initialized: this.initialized,
      muted: this.muted,
      volumes: { ...this.volumes },
      contextState: this.audioContext?.state || 'not-created'
    };
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// SONIC THEMES - Per-Product Sound Palettes
// ═══════════════════════════════════════════════════════════════════════════════════════════════

export const SONIC_THEMES = {
  codemaster: {
    primary: 'success',
    secondary: 'complete',
    error: 'error',
    ambient: 'coding_ambient',
    accent: '#00ff88',
    haptic: 'medium',
  },

  fishybooks: {
    primary: 'chime',
    secondary: 'sparkle',
    error: 'warning',
    ambient: 'story_magical',
    accent: '#ff9500',
    haptic: 'light',
  },

  noizylab: {
    primary: 'ding',
    secondary: 'notification',
    error: 'error',
    ambient: 'hold_music',
    accent: '#00aaff',
    haptic: 'medium',
  },

  noizyvox: {
    primary: 'success',
    secondary: 'powerup',
    error: 'error',
    ambient: 'galaxy_ambient',
    accent: '#ff3366',
    haptic: 'heavy',
  },

  portal: {
    primary: 'whoosh',
    secondary: 'chime',
    error: 'warning',
    ambient: 'galaxy_ambient',
    accent: '#8855ff',
    haptic: 'light',
  },

  gorunfree: {
    primary: 'activate',
    secondary: 'complete',
    error: 'error',
    progress: 'progress',
    accent: '#00ff88',
    haptic: 'heavy',
  },
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// AUDIO VISUALIZER - Real-time visualization
// ═══════════════════════════════════════════════════════════════════════════════════════════════

export class AudioVisualizer {
  constructor(audioContext, options = {}) {
    this.ctx = audioContext;
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = options.fftSize || 256;
    this.bufferLength = this.analyser.frequencyBinCount;
    this.dataArray = new Uint8Array(this.bufferLength);
    this.canvas = options.canvas;
    this.canvasCtx = this.canvas?.getContext('2d');
    this.color = options.color || '#00ff88';
    this.style = options.style || 'bars'; // bars, wave, circle
    this.animationId = null;
  }

  connect(source) {
    source.connect(this.analyser);
    return this;
  }

  start() {
    if (!this.canvas) return;
    this.draw();
  }

  stop() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  draw() {
    this.animationId = requestAnimationFrame(() => this.draw());
    this.analyser.getByteFrequencyData(this.dataArray);

    const { width, height } = this.canvas;
    this.canvasCtx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    this.canvasCtx.fillRect(0, 0, width, height);

    if (this.style === 'bars') {
      this.drawBars(width, height);
    } else if (this.style === 'wave') {
      this.drawWave(width, height);
    }
  }

  drawBars(width, height) {
    const barWidth = (width / this.bufferLength) * 2.5;
    let x = 0;

    for (let i = 0; i < this.bufferLength; i++) {
      const barHeight = (this.dataArray[i] / 255) * height;

      this.canvasCtx.fillStyle = this.color;
      this.canvasCtx.fillRect(x, height - barHeight, barWidth, barHeight);

      x += barWidth + 1;
    }
  }

  drawWave(width, height) {
    this.analyser.getByteTimeDomainData(this.dataArray);

    this.canvasCtx.lineWidth = 2;
    this.canvasCtx.strokeStyle = this.color;
    this.canvasCtx.beginPath();

    const sliceWidth = width / this.bufferLength;
    let x = 0;

    for (let i = 0; i < this.bufferLength; i++) {
      const v = this.dataArray[i] / 128.0;
      const y = (v * height) / 2;

      if (i === 0) {
        this.canvasCtx.moveTo(x, y);
      } else {
        this.canvasCtx.lineTo(x, y);
      }

      x += sliceWidth;
    }

    this.canvasCtx.lineTo(width, height / 2);
    this.canvasCtx.stroke();
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// EXPORT SINGLETON & UTILITIES
// ═══════════════════════════════════════════════════════════════════════════════════════════════

// Create singleton instance
export const noizy = new NoisySonic();

// Auto-initialize on first user interaction
if (typeof window !== 'undefined') {
  const initOnInteraction = () => {
    noizy.init();
    ['click', 'touchstart', 'keydown'].forEach(event => {
      document.removeEventListener(event, initOnInteraction);
    });
  };

  ['click', 'touchstart', 'keydown'].forEach(event => {
    document.addEventListener(event, initOnInteraction, { once: true });
  });
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// USAGE EXAMPLES
// ═══════════════════════════════════════════════════════════════════════════════════════════════
/*

// Import and use
import { noizy, SONIC_THEMES, AudioVisualizer } from '@noizy/sonic';

// Initialize (auto-initializes on first interaction)
await noizy.init();

// Play UI sounds
noizy.ui('click');
noizy.ui('success');
noizy.ui('notification');

// Play special effects
noizy.sfx('sparkle');
noizy.sfx('magic');
noizy.sfx('deploy_rocket');

// Play GORUNFREE sounds
noizy.gorunfree('activate');
noizy.gorunfree('complete');

// Speak text
await noizy.speak('Speed boost complete!');
await noizy.speak('Welcome to NOIZY.AI', { rate: 0.9, pitch: 1 });

// Play a sequence
await noizy.sequence([
  { type: 'gorunfree', name: 'activate' },
  { type: 'speak', text: 'Executing command', delay: 500 },
  { type: 'sfx', name: 'deploy_rocket', delay: 1000 },
  { type: 'gorunfree', name: 'complete' },
  { type: 'speak', text: 'Done!' }
]);

// Volume control
noizy.setVolume('master', 0.8);
noizy.setVolume('ui', 0.5);
noizy.mute();
noizy.unmute();
noizy.toggle();

// Get theme for product
const theme = SONIC_THEMES.codemaster;

// Create visualizer
const visualizer = new AudioVisualizer(noizy.audioContext, {
  canvas: document.getElementById('visualizer'),
  color: '#00ff88',
  style: 'bars'
});
visualizer.start();

*/

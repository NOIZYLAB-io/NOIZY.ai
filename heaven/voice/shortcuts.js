/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   ███████╗██╗  ██╗ ██████╗ ██████╗ ████████╗ ██████╗██╗   ██╗████████╗███████╗
 *   ██╔════╝██║  ██║██╔═══██╗██╔══██╗╚══██╔══╝██╔════╝██║   ██║╚══██╔══╝██╔════╝
 *   ███████╗███████║██║   ██║██████╔╝   ██║   ██║     ██║   ██║   ██║   ███████╗
 *   ╚════██║██╔══██║██║   ██║██╔══██╗   ██║   ██║     ██║   ██║   ██║   ╚════██║
 *   ███████║██║  ██║╚██████╔╝██║  ██║   ██║   ╚██████╗╚██████╔╝   ██║   ███████║
 *   ╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚═╝  ╚═╝   ╚═╝    ╚═════╝ ╚═════╝    ╚═╝   ╚══════╝
 *
 *   GORUNFREE SHORTCUTS — QUICK VOICE COMMANDS
 *
 *   Ultra-short voice triggers for common actions
 *   Designed for accessibility and speed
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

/**
 * Quick shortcuts - single word or very short triggers
 */
export const SHORTCUTS = {
  // ═══════════════════════════════════════════════════════════════════════════════
  // NAVIGATION (GO commands)
  // ═══════════════════════════════════════════════════════════════════════════════
  'go home': { action: 'navigate', url: 'https://noizy.ai' },
  'go lab': { action: 'navigate', url: 'https://lab.noizy.ai' },
  'go vox': { action: 'navigate', url: 'https://vox.noizy.ai' },
  'go books': { action: 'navigate', url: 'https://books.noizy.ai' },
  'go admin': { action: 'navigate', url: 'https://admin.noizy.ai' },
  'go codemaster': { action: 'navigate', url: 'https://codemaster.noizy.ai' },
  'go portal': { action: 'navigate', url: 'https://noizy.ai' },
  'go lifeluv': { action: 'navigate', url: 'https://lifeluv.noizy.ai' },

  // ═══════════════════════════════════════════════════════════════════════════════
  // SYSTEM (Quick status)
  // ═══════════════════════════════════════════════════════════════════════════════
  'status': { action: 'api', method: 'GET', endpoint: '/health' },
  'repairs': { action: 'api', method: 'GET', endpoint: '/api/repairs' },
  'budget': { action: 'api', method: 'GET', endpoint: '/api/budget/summary' },
  'boost': { action: 'api', method: 'POST', endpoint: '/admin/speed-boost' },
  'purge': { action: 'api', method: 'POST', endpoint: '/admin/purge-cache' },

  // ═══════════════════════════════════════════════════════════════════════════════
  // AGENTS (Talk to family)
  // ═══════════════════════════════════════════════════════════════════════════════
  'gabriel': { action: 'agent', name: 'gabriel' },
  'shirl': { action: 'agent', name: 'shirl' },
  'pops': { action: 'agent', name: 'pops' },
  'dream': { action: 'agent', name: 'dream' },
  'keith': { action: 'agent', name: 'keith' },
  'mom': { action: 'agent', name: 'shirl' },
  'dad': { action: 'agent', name: 'pops' },

  // ═══════════════════════════════════════════════════════════════════════════════
  // QUICK CONTACTS
  // ═══════════════════════════════════════════════════════════════════════════════
  'call rob': { action: 'call', contact: 'rob' },
  'call carolina': { action: 'call', contact: 'carolina' },
  'call m3': { action: 'call', contact: 'carolina' },

  // ═══════════════════════════════════════════════════════════════════════════════
  // MEDIA CONTROL
  // ═══════════════════════════════════════════════════════════════════════════════
  'play': { action: 'media', command: 'play' },
  'pause': { action: 'media', command: 'pause' },
  'stop': { action: 'media', command: 'stop' },
  'next': { action: 'media', command: 'next' },
  'previous': { action: 'media', command: 'previous' },
  'louder': { action: 'media', command: 'volume_up' },
  'softer': { action: 'media', command: 'volume_down' },
  'mute': { action: 'media', command: 'mute' },

  // ═══════════════════════════════════════════════════════════════════════════════
  // ENVIRONMENT
  // ═══════════════════════════════════════════════════════════════════════════════
  'lights on': { action: 'smart_home', command: 'lights_on' },
  'lights off': { action: 'smart_home', command: 'lights_off' },
  'lights dim': { action: 'smart_home', command: 'lights_dim' },
  'lights bright': { action: 'smart_home', command: 'lights_bright' },
  'warmer': { action: 'smart_home', command: 'temp_up' },
  'cooler': { action: 'smart_home', command: 'temp_down' },

  // ═══════════════════════════════════════════════════════════════════════════════
  // TIME & INFO
  // ═══════════════════════════════════════════════════════════════════════════════
  'time': { action: 'info', type: 'time' },
  'date': { action: 'info', type: 'date' },
  'weather': { action: 'info', type: 'weather' },

  // ═══════════════════════════════════════════════════════════════════════════════
  // EMERGENCY
  // ═══════════════════════════════════════════════════════════════════════════════
  'emergency': { action: 'emergency', level: 'critical' },
  'help': { action: 'emergency', level: 'soft' },
  'sos': { action: 'emergency', level: 'critical' },

  // ═══════════════════════════════════════════════════════════════════════════════
  // UTILITIES
  // ═══════════════════════════════════════════════════════════════════════════════
  'cancel': { action: 'cancel' },
  'undo': { action: 'undo' },
  'repeat': { action: 'repeat' },
  'yes': { action: 'confirm', value: true },
  'no': { action: 'confirm', value: false },
  'okay': { action: 'confirm', value: true },
  'sure': { action: 'confirm', value: true },
  'nope': { action: 'confirm', value: false }
};

/**
 * Compound shortcuts - two word combinations
 */
export const COMPOUND_SHORTCUTS = {
  // Repairs
  'pending repairs': { action: 'api', method: 'GET', endpoint: '/api/repairs', params: { status: 'pending' } },
  'active repairs': { action: 'api', method: 'GET', endpoint: '/api/repairs', params: { status: 'in_progress' } },
  'completed repairs': { action: 'api', method: 'GET', endpoint: '/api/repairs', params: { status: 'completed' } },

  // Budget
  'budget today': { action: 'api', method: 'GET', endpoint: '/api/budget/summary', params: { period: 'today' } },
  'budget week': { action: 'api', method: 'GET', endpoint: '/api/budget/summary', params: { period: 'week' } },
  'budget month': { action: 'api', method: 'GET', endpoint: '/api/budget/summary', params: { period: 'month' } },

  // Media playlists
  'play favorites': { action: 'media', command: 'play_playlist', playlist: 'favorites' },
  'play work': { action: 'media', command: 'play_playlist', playlist: 'work' },
  'play relax': { action: 'media', command: 'play_playlist', playlist: 'relax' },
  'play focus': { action: 'media', command: 'play_playlist', playlist: 'focus' },

  // Audiobooks
  'read book': { action: 'audiobook', command: 'resume' },
  'continue reading': { action: 'audiobook', command: 'resume' },
  'next chapter': { action: 'audiobook', command: 'next_chapter' },
  'previous chapter': { action: 'audiobook', command: 'prev_chapter' },

  // Quick responses
  'good morning': { action: 'greeting', time: 'morning' },
  'good night': { action: 'greeting', time: 'night' },
  'thank you': { action: 'response', type: 'thanks' }
};

/**
 * ShortcutProcessor — Handles quick voice shortcuts
 */
export class ShortcutProcessor {
  constructor(env) {
    this.env = env;
    this.shortcuts = SHORTCUTS;
    this.compound = COMPOUND_SHORTCUTS;
    this.lastAction = null;
  }

  /**
   * Process a voice shortcut
   */
  process(input) {
    const normalized = input.trim().toLowerCase();

    // Check compound shortcuts first (more specific)
    if (this.compound[normalized]) {
      return this.buildResult(normalized, this.compound[normalized]);
    }

    // Check single shortcuts
    if (this.shortcuts[normalized]) {
      return this.buildResult(normalized, this.shortcuts[normalized]);
    }

    // Check for partial matches (first word)
    const firstWord = normalized.split(' ')[0];
    if (this.shortcuts[firstWord]) {
      return {
        matched: true,
        shortcut: firstWord,
        action: this.shortcuts[firstWord],
        remainder: normalized.substring(firstWord.length).trim()
      };
    }

    return {
      matched: false,
      input: normalized
    };
  }

  /**
   * Build result object
   */
  buildResult(trigger, action) {
    this.lastAction = action;
    return {
      matched: true,
      shortcut: trigger,
      action
    };
  }

  /**
   * Execute a shortcut action
   */
  async execute(result) {
    if (!result.matched) {
      return { success: false, message: 'No shortcut matched' };
    }

    const { action } = result;

    switch (action.action) {
      case 'navigate':
        return { success: true, type: 'navigate', url: action.url };

      case 'api':
        return {
          success: true,
          type: 'api',
          method: action.method,
          endpoint: action.endpoint,
          params: action.params || {}
        };

      case 'agent':
        return {
          success: true,
          type: 'agent',
          name: action.name,
          message: result.remainder || ''
        };

      case 'info':
        return this.executeInfo(action);

      case 'media':
        return { success: true, type: 'media', command: action.command, ...action };

      case 'smart_home':
        return { success: true, type: 'smart_home', command: action.command };

      case 'emergency':
        return this.executeEmergency(action);

      case 'cancel':
        return { success: true, type: 'cancel', message: 'Cancelled' };

      case 'repeat':
        if (this.lastAction) {
          return this.execute({ matched: true, action: this.lastAction });
        }
        return { success: false, message: 'Nothing to repeat' };

      case 'confirm':
        return { success: true, type: 'confirm', value: action.value };

      default:
        return { success: true, type: action.action, ...action };
    }
  }

  /**
   * Execute info shortcut
   */
  executeInfo(action) {
    const now = new Date();

    switch (action.type) {
      case 'time':
        const hours = now.getHours() % 12 || 12;
        const minutes = now.getMinutes().toString().padStart(2, '0');
        const ampm = now.getHours() >= 12 ? 'PM' : 'AM';
        return {
          success: true,
          type: 'info',
          message: `It's ${hours}:${minutes} ${ampm}`
        };

      case 'date':
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        return {
          success: true,
          type: 'info',
          message: `Today is ${now.toLocaleDateString('en-US', options)}`
        };

      case 'weather':
        return {
          success: true,
          type: 'api',
          endpoint: '/api/weather',
          message: 'Checking weather...'
        };

      default:
        return { success: false, message: 'Unknown info type' };
    }
  }

  /**
   * Execute emergency shortcut
   */
  executeEmergency(action) {
    if (action.level === 'critical') {
      console.error('[EMERGENCY] Critical emergency triggered');
      return {
        success: true,
        type: 'emergency',
        level: 'critical',
        message: 'Emergency triggered. Alerting contacts now.',
        actions: ['alert_rob', 'alert_emergency_contacts']
      };
    }

    return {
      success: true,
      type: 'emergency',
      level: 'soft',
      message: 'How can I help? Say "emergency" for urgent help.'
    };
  }

  /**
   * Get all available shortcuts
   */
  listShortcuts() {
    const all = [
      ...Object.keys(this.shortcuts),
      ...Object.keys(this.compound)
    ].sort();

    return all;
  }

  /**
   * Get shortcuts by category
   */
  getByCategory() {
    const categories = {
      navigation: [],
      system: [],
      agents: [],
      media: [],
      environment: [],
      info: [],
      emergency: [],
      utility: []
    };

    for (const [trigger, action] of Object.entries(this.shortcuts)) {
      switch (action.action) {
        case 'navigate':
          categories.navigation.push(trigger);
          break;
        case 'api':
          categories.system.push(trigger);
          break;
        case 'agent':
          categories.agents.push(trigger);
          break;
        case 'media':
          categories.media.push(trigger);
          break;
        case 'smart_home':
          categories.environment.push(trigger);
          break;
        case 'info':
          categories.info.push(trigger);
          break;
        case 'emergency':
          categories.emergency.push(trigger);
          break;
        default:
          categories.utility.push(trigger);
      }
    }

    return categories;
  }
}

/**
 * Voice shortcuts HTTP handler
 */
export async function handleShortcut(request, env, url) {
  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'POST required' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const { input } = await request.json();

    if (!input) {
      return new Response(JSON.stringify({ error: 'Input required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const processor = new ShortcutProcessor(env);
    const result = processor.process(input);
    const executed = await processor.execute(result);

    return new Response(JSON.stringify({
      input,
      result,
      executed
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

/**
 * List all shortcuts endpoint
 */
export async function handleShortcutsList(request, env) {
  const processor = new ShortcutProcessor(env);

  return new Response(JSON.stringify({
    shortcuts: processor.listShortcuts(),
    byCategory: processor.getByCategory(),
    total: processor.listShortcuts().length
  }), {
    headers: { 'Content-Type': 'application/json' }
  });
}

export default ShortcutProcessor;

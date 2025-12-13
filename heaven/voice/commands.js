/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   ██╗   ██╗ ██████╗ ██╗ ██████╗███████╗
 *   ██║   ██║██╔═══██╗██║██╔════╝██╔════╝
 *   ██║   ██║██║   ██║██║██║     █████╗
 *   ╚██╗ ██╔╝██║   ██║██║██║     ██╔══╝
 *    ╚████╔╝ ╚██████╔╝██║╚██████╗███████╗
 *     ╚═══╝   ╚═════╝ ╚═╝ ╚═════╝╚══════╝
 *
 *   CLAUDERMT — VOICE COMMAND PARSER
 *
 *   Voice-first command system for NOIZY.AI
 *   Translates natural language into API calls
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

/**
 * Command definitions with patterns and actions
 */
export const COMMANDS = [
  // ═══════════════════════════════════════════════════════════════════════════════
  // REPAIRS COMMANDS
  // ═══════════════════════════════════════════════════════════════════════════════
  {
    name: 'repairs_list',
    patterns: [
      /^(run|show|list|get|check) repairs?$/i,
      /^what repairs? (are there|do we have|are pending)$/i,
      /^repair (status|queue|list)$/i,
      /^how many repairs?$/i
    ],
    action: {
      method: 'GET',
      endpoint: '/api/repairs'
    },
    description: 'List all repairs'
  },
  {
    name: 'repairs_pending',
    patterns: [
      /^(show|list|get) pending repairs?$/i,
      /^pending repairs?$/i,
      /^what.*pending$/i
    ],
    action: {
      method: 'GET',
      endpoint: '/api/repairs',
      params: { status: 'pending' }
    },
    description: 'List pending repairs'
  },
  {
    name: 'repairs_create',
    patterns: [
      /^(new|create|add) repair (.+)$/i,
      /^book repair for (.+)$/i,
      /^repair ticket for (.+)$/i
    ],
    action: {
      method: 'POST',
      endpoint: '/api/repairs',
      extractParams: (match) => ({ description: match[1] || match[2] })
    },
    description: 'Create new repair'
  },

  // ═══════════════════════════════════════════════════════════════════════════════
  // BUDGET COMMANDS
  // ═══════════════════════════════════════════════════════════════════════════════
  {
    name: 'budget_add_expense',
    patterns: [
      /^add expense (\d+(?:\.\d{2})?) (?:dollars? )?(.+)$/i,
      /^expense (\d+(?:\.\d{2})?) (.+)$/i,
      /^spent (\d+(?:\.\d{2})?) (?:on )?(.+)$/i,
      /^(\d+(?:\.\d{2})?) (?:dollars? )?for (.+)$/i
    ],
    action: {
      method: 'POST',
      endpoint: '/api/budget',
      extractParams: (match) => ({
        amount: -Math.abs(parseFloat(match[1])),
        category: detectCategory(match[2]),
        description: match[2]
      })
    },
    description: 'Add expense'
  },
  {
    name: 'budget_add_income',
    patterns: [
      /^add income (\d+(?:\.\d{2})?) (?:dollars? )?(.+)$/i,
      /^income (\d+(?:\.\d{2})?) (.+)$/i,
      /^received (\d+(?:\.\d{2})?) (?:from )?(.+)$/i,
      /^got paid (\d+(?:\.\d{2})?) (.+)$/i
    ],
    action: {
      method: 'POST',
      endpoint: '/api/budget',
      extractParams: (match) => ({
        amount: Math.abs(parseFloat(match[1])),
        category: 'income',
        description: match[2]
      })
    },
    description: 'Add income'
  },
  {
    name: 'budget_summary',
    patterns: [
      /^budget( summary)?$/i,
      /^(show|get|check) budget$/i,
      /^how.*budget$/i,
      /^what.*balance$/i,
      /^money status$/i
    ],
    action: {
      method: 'GET',
      endpoint: '/api/budget/summary'
    },
    description: 'Get budget summary'
  },

  // ═══════════════════════════════════════════════════════════════════════════════
  // AQUARIUM COMMANDS
  // ═══════════════════════════════════════════════════════════════════════════════
  {
    name: 'aquarium_search',
    patterns: [
      /^search aquarium (.+)$/i,
      /^find sound (.+)$/i,
      /^aquarium (.+)$/i,
      /^sound effect (.+)$/i,
      /^sfx (.+)$/i
    ],
    action: {
      method: 'GET',
      endpoint: '/api/search/aquarium',
      extractParams: (match) => ({ q: match[1] })
    },
    description: 'Search aquarium for sounds'
  },

  // ═══════════════════════════════════════════════════════════════════════════════
  // AGENT COMMANDS
  // ═══════════════════════════════════════════════════════════════════════════════
  {
    name: 'agent_gabriel',
    patterns: [
      /^(?:hey )?gabriel[,.]? (.+)$/i,
      /^talk to gabriel$/i,
      /^gabriel$/i
    ],
    action: {
      type: 'websocket',
      endpoint: '/ws/agent',
      params: { name: 'gabriel' },
      extractMessage: (match) => match[1] || ''
    },
    description: 'Talk to Gabriel'
  },
  {
    name: 'agent_shirl',
    patterns: [
      /^(?:hey )?shirl[,.]? (.+)$/i,
      /^talk to shirl$/i,
      /^shirl$/i
    ],
    action: {
      type: 'websocket',
      endpoint: '/ws/agent',
      params: { name: 'shirl' },
      extractMessage: (match) => match[1] || ''
    },
    description: 'Talk to Shirl'
  },
  {
    name: 'agent_pops',
    patterns: [
      /^(?:hey )?pops[,.]? (.+)$/i,
      /^talk to pops$/i,
      /^pops$/i
    ],
    action: {
      type: 'websocket',
      endpoint: '/ws/agent',
      params: { name: 'pops' },
      extractMessage: (match) => match[1] || ''
    },
    description: 'Talk to Pops'
  },
  {
    name: 'agent_dream',
    patterns: [
      /^(?:hey )?dream[,.]? (.+)$/i,
      /^talk to dream$/i,
      /^dream$/i
    ],
    action: {
      type: 'websocket',
      endpoint: '/ws/agent',
      params: { name: 'dream' },
      extractMessage: (match) => match[1] || ''
    },
    description: 'Talk to Dream'
  },
  {
    name: 'agent_keith',
    patterns: [
      /^(?:hey )?keith[,.]? (.+)$/i,
      /^talk to keith$/i,
      /^keith$/i
    ],
    action: {
      type: 'websocket',
      endpoint: '/ws/agent',
      params: { name: 'keith' },
      extractMessage: (match) => match[1] || ''
    },
    description: 'Talk to Engineer Keith'
  },

  // ═══════════════════════════════════════════════════════════════════════════════
  // EMAIL COMMANDS
  // ═══════════════════════════════════════════════════════════════════════════════
  {
    name: 'email_send',
    patterns: [
      /^email (\w+)[,.]? (.+)$/i,
      /^send email to (\w+)[,.]? (.+)$/i,
      /^message (\w+)[,.]? (.+)$/i
    ],
    action: {
      method: 'POST',
      endpoint: '/api/email/send',
      extractParams: (match) => ({
        to: resolveEmailAddress(match[1]),
        subject: 'Voice Message',
        body: match[2]
      })
    },
    description: 'Send email'
  },

  // ═══════════════════════════════════════════════════════════════════════════════
  // SYSTEM COMMANDS
  // ═══════════════════════════════════════════════════════════════════════════════
  {
    name: 'system_status',
    patterns: [
      /^system status$/i,
      /^status$/i,
      /^health check$/i,
      /^how.*systems?$/i
    ],
    action: {
      method: 'GET',
      endpoint: '/health'
    },
    description: 'Check system status'
  },
  {
    name: 'speed_boost',
    patterns: [
      /^speed boost$/i,
      /^boost speed$/i,
      /^optimize$/i,
      /^go fast$/i
    ],
    action: {
      method: 'POST',
      endpoint: '/admin/speed-boost'
    },
    description: 'Activate speed boost'
  },

  // ═══════════════════════════════════════════════════════════════════════════════
  // HELP & NAVIGATION
  // ═══════════════════════════════════════════════════════════════════════════════
  {
    name: 'help',
    patterns: [
      /^help$/i,
      /^what can you do$/i,
      /^commands$/i,
      /^list commands$/i
    ],
    action: {
      type: 'local',
      handler: 'listCommands'
    },
    description: 'List available commands'
  },
  {
    name: 'cancel',
    patterns: [
      /^cancel$/i,
      /^stop$/i,
      /^never ?mind$/i,
      /^abort$/i
    ],
    action: {
      type: 'local',
      handler: 'cancel'
    },
    description: 'Cancel current operation'
  }
];

/**
 * Helper: Detect budget category from description
 */
function detectCategory(description) {
  const lower = description.toLowerCase();

  if (/grocer|food|meal|restaurant|coffee/.test(lower)) return 'groceries';
  if (/electric|gas|water|internet|phone/.test(lower)) return 'utilities';
  if (/doctor|medical|prescription|pharmacy|health/.test(lower)) return 'medical';
  if (/computer|software|hardware|equipment/.test(lower)) return 'equipment';
  if (/repair|fix|service/.test(lower)) return 'repairs';
  if (/movie|netflix|spotify|game|fun/.test(lower)) return 'entertainment';

  return 'other';
}

/**
 * Helper: Resolve contact name to email
 */
function resolveEmailAddress(name) {
  const contacts = {
    carolina: 'carolina@noizy.ai',
    m3: 'carolina@noizy.ai',
    rob: 'rsplowman@icloud.com',
    // Add more contacts as needed
  };

  const lower = name.toLowerCase();
  return contacts[lower] || `${name}@noizy.ai`;
}

/**
 * CommandParser — Parses voice input into executable commands
 */
export class CommandParser {
  constructor(env) {
    this.env = env;
    this.commands = COMMANDS;
    this.lastCommand = null;
    this.context = {};
  }

  /**
   * Parse a voice input string
   */
  parse(input) {
    const normalized = input.trim().toLowerCase();

    for (const command of this.commands) {
      for (const pattern of command.patterns) {
        const match = normalized.match(pattern);
        if (match) {
          return this.buildAction(command, match);
        }
      }
    }

    // No command matched - could be conversational
    return {
      type: 'unknown',
      input,
      suggestion: this.suggestCommand(input)
    };
  }

  /**
   * Build an executable action from a matched command
   */
  buildAction(command, match) {
    const { action } = command;

    const result = {
      type: action.type || 'api',
      name: command.name,
      description: command.description,
      method: action.method,
      endpoint: action.endpoint,
      params: action.params ? { ...action.params } : {}
    };

    // Extract dynamic parameters
    if (action.extractParams) {
      Object.assign(result.params, action.extractParams(match));
    }

    // Extract message for agent commands
    if (action.extractMessage) {
      result.message = action.extractMessage(match);
    }

    return result;
  }

  /**
   * Suggest a command based on partial input
   */
  suggestCommand(input) {
    const lower = input.toLowerCase();

    // Look for partial matches
    if (/repair/.test(lower)) return 'Try: "run repairs" or "show pending repairs"';
    if (/budget|money|expense/.test(lower)) return 'Try: "add expense 50 dollars groceries" or "budget summary"';
    if (/sound|audio|sfx/.test(lower)) return 'Try: "search aquarium thunder" or "find sound footsteps"';
    if (/email|message/.test(lower)) return 'Try: "email Carolina hello there"';

    return 'Say "help" to see available commands';
  }

  /**
   * Execute a parsed command
   */
  async execute(parsed) {
    if (parsed.type === 'unknown') {
      return {
        success: false,
        message: `I didn't understand that. ${parsed.suggestion}`
      };
    }

    if (parsed.type === 'local') {
      return this.executeLocal(parsed);
    }

    if (parsed.type === 'websocket') {
      return {
        success: true,
        type: 'websocket',
        endpoint: parsed.endpoint,
        params: parsed.params,
        message: parsed.message
      };
    }

    // Execute API call
    return await this.executeAPI(parsed);
  }

  /**
   * Execute local command
   */
  executeLocal(parsed) {
    switch (parsed.name) {
      case 'help':
        const commandList = this.commands
          .filter(c => c.action.type !== 'local' || c.name === 'help')
          .map(c => `• ${c.description}`)
          .join('\n');
        return {
          success: true,
          message: `Available commands:\n${commandList}`
        };

      case 'cancel':
        this.context = {};
        return {
          success: true,
          message: 'Cancelled.'
        };

      default:
        return {
          success: false,
          message: 'Unknown local command'
        };
    }
  }

  /**
   * Execute API command
   */
  async executeAPI(parsed) {
    try {
      // Build URL with params for GET requests
      let url = parsed.endpoint;
      if (parsed.method === 'GET' && Object.keys(parsed.params).length > 0) {
        const searchParams = new URLSearchParams(parsed.params);
        url = `${parsed.endpoint}?${searchParams}`;
      }

      const options = {
        method: parsed.method,
        headers: {
          'Content-Type': 'application/json'
        }
      };

      if (parsed.method !== 'GET' && Object.keys(parsed.params).length > 0) {
        options.body = JSON.stringify(parsed.params);
      }

      // Note: In worker context, this would be internal routing
      // For now, return the action for external execution
      return {
        success: true,
        type: 'api',
        method: parsed.method,
        url,
        body: options.body,
        description: parsed.description
      };
    } catch (error) {
      return {
        success: false,
        message: `Error executing command: ${error.message}`
      };
    }
  }
}

/**
 * Voice command HTTP handler
 */
export async function handleVoiceCommand(request, env, url) {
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

    const parser = new CommandParser(env);
    const parsed = parser.parse(input);
    const result = await parser.execute(parsed);

    return new Response(JSON.stringify({
      input,
      parsed,
      result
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

export default CommandParser;

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *    ██████╗██╗      █████╗ ██╗   ██╗██████╗ ███████╗██████╗ ███╗   ███╗████████╗
 *   ██╔════╝██║     ██╔══██╗██║   ██║██╔══██╗██╔════╝██╔══██╗████╗ ████║╚══██╔══╝
 *   ██║     ██║     ███████║██║   ██║██║  ██║█████╗  ██████╔╝██╔████╔██║   ██║
 *   ██║     ██║     ██╔══██║██║   ██║██║  ██║██╔══╝  ██╔══██╗██║╚██╔╝██║   ██║
 *   ╚██████╗███████╗██║  ██║╚██████╔╝██████╔╝███████╗██║  ██║██║ ╚═╝ ██║   ██║
 *    ╚═════╝╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚═════╝ ╚══════╝╚═╝  ╚═╝╚═╝     ╚═╝   ╚═╝
 *
 *   CLAUDERMT — VOICE COMMAND SYSTEM
 *
 *   The complete voice command system for NOIZY.AI
 *   Voice-first, accessibility-native, GORUNFREE
 *
 *   Components:
 *     commands.js   — Full command parser with patterns
 *     shortcuts.js  — Quick single/double word shortcuts
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import CommandParser, { COMMANDS, handleVoiceCommand } from './commands.js';
import ShortcutProcessor, { SHORTCUTS, COMPOUND_SHORTCUTS, handleShortcut, handleShortcutsList } from './shortcuts.js';

/**
 * ClaudeRMT — The Complete Voice Command Processor
 *
 * Processes voice input through multiple stages:
 * 1. Shortcuts (instant single-word commands)
 * 2. Commands (pattern-matched full commands)
 * 3. Agent routing (conversational fallback)
 */
export class ClaudeRMT {
  constructor(env) {
    this.env = env;
    this.shortcuts = new ShortcutProcessor(env);
    this.commands = new CommandParser(env);
    this.context = {
      lastCommand: null,
      conversationId: null,
      activeAgent: null
    };
  }

  /**
   * Process voice input through all stages
   */
  async process(input) {
    const normalized = input.trim();

    if (!normalized) {
      return {
        success: false,
        message: "I didn't catch that. Please try again."
      };
    }

    // Stage 1: Check for shortcuts (fastest)
    const shortcutResult = this.shortcuts.process(normalized);
    if (shortcutResult.matched) {
      return await this.executeShortcut(shortcutResult);
    }

    // Stage 2: Parse as command
    const commandResult = this.commands.parse(normalized);
    if (commandResult.type !== 'unknown') {
      return await this.executeCommand(commandResult);
    }

    // Stage 3: Route to appropriate agent for conversation
    return await this.routeToAgent(normalized);
  }

  /**
   * Execute a matched shortcut
   */
  async executeShortcut(shortcutResult) {
    const executed = await this.shortcuts.execute(shortcutResult);

    this.context.lastCommand = {
      type: 'shortcut',
      trigger: shortcutResult.shortcut,
      action: shortcutResult.action
    };

    return {
      success: executed.success,
      type: 'shortcut',
      trigger: shortcutResult.shortcut,
      result: executed
    };
  }

  /**
   * Execute a parsed command
   */
  async executeCommand(commandResult) {
    const executed = await this.commands.execute(commandResult);

    this.context.lastCommand = {
      type: 'command',
      name: commandResult.name,
      action: commandResult
    };

    return {
      success: executed.success,
      type: 'command',
      name: commandResult.name,
      description: commandResult.description,
      result: executed
    };
  }

  /**
   * Route to agent for conversational handling
   */
  async routeToAgent(input) {
    // Detect which agent based on content
    const agentName = this.detectAgent(input);

    return {
      success: true,
      type: 'conversation',
      agent: agentName,
      message: input,
      action: {
        type: 'agent',
        name: agentName,
        endpoint: '/api/agents/chat',
        body: { agent: agentName, message: input }
      }
    };
  }

  /**
   * Detect appropriate agent for conversational input
   */
  detectAgent(input) {
    const lower = input.toLowerCase();

    // Check for explicit agent mentions
    if (/\bgabriel\b/.test(lower)) return 'gabriel';
    if (/\bshirl\b|\bmom\b/.test(lower)) return 'shirl';
    if (/\bpops\b|\bdad\b/.test(lower)) return 'pops';
    if (/\bdream\b/.test(lower)) return 'dream';
    if (/\bkeith\b/.test(lower)) return 'keith';

    // Content-based routing
    if (/feeling|sad|overwhelmed|anxious|stressed|worried/.test(lower)) return 'shirl';
    if (/network|wifi|hardware|tech|broken|error/.test(lower)) return 'keith';
    if (/creative|music|song|compose|idea|inspire/.test(lower)) return 'dream';
    if (/advice|should|decision|perspective|wisdom/.test(lower)) return 'pops';

    // Default to Gabriel
    return 'gabriel';
  }

  /**
   * Get help information
   */
  getHelp() {
    return {
      shortcuts: this.shortcuts.getByCategory(),
      commands: COMMANDS.map(c => ({ name: c.name, description: c.description })),
      agents: ['gabriel', 'shirl', 'pops', 'dream', 'keith', 'lifeluv'],
      examples: [
        { input: 'repairs', description: 'List all repairs' },
        { input: 'add expense 50 dollars groceries', description: 'Add expense' },
        { input: 'search aquarium thunder', description: 'Search sounds' },
        { input: 'hey gabriel, how are repairs doing?', description: 'Ask Gabriel' },
        { input: 'go lab', description: 'Navigate to NOIZYLAB' },
        { input: 'status', description: 'Check system status' }
      ]
    };
  }

  /**
   * Repeat last command
   */
  async repeat() {
    if (!this.context.lastCommand) {
      return {
        success: false,
        message: 'Nothing to repeat'
      };
    }

    const { type, action } = this.context.lastCommand;

    if (type === 'shortcut') {
      return await this.executeShortcut({ matched: true, action });
    } else if (type === 'command') {
      return await this.executeCommand(action);
    }

    return { success: false, message: 'Cannot repeat that command' };
  }

  /**
   * Cancel current operation
   */
  cancel() {
    this.context.lastCommand = null;
    this.context.activeAgent = null;

    return {
      success: true,
      message: 'Cancelled'
    };
  }
}

/**
 * HTTP Handler for voice commands
 */
export async function handleVoiceAPI(request, env, url) {
  const path = url.pathname.replace('/api/voice', '');
  const method = request.method;

  const processor = new ClaudeRMT(env);

  switch (path) {
    case '':
    case '/':
      if (method === 'POST') {
        try {
          const { input } = await request.json();

          if (!input) {
            return jsonResponse({ error: 'Input required' }, 400);
          }

          const result = await processor.process(input);
          return jsonResponse({ input, ...result });
        } catch (e) {
          return jsonResponse({ error: e.message }, 500);
        }
      } else {
        return jsonResponse({ error: 'POST required' }, 405);
      }

    case '/shortcuts':
      if (method === 'GET') {
        return handleShortcutsList(request, env);
      } else if (method === 'POST') {
        return handleShortcut(request, env, url);
      }
      break;

    case '/commands':
      if (method === 'GET') {
        return jsonResponse({
          commands: COMMANDS.map(c => ({
            name: c.name,
            description: c.description,
            patterns: c.patterns.map(p => p.source)
          }))
        });
      } else if (method === 'POST') {
        return handleVoiceCommand(request, env, url);
      }
      break;

    case '/help':
      return jsonResponse(processor.getHelp());

    case '/repeat':
      if (method === 'POST') {
        const result = await processor.repeat();
        return jsonResponse(result);
      }
      break;

    case '/cancel':
      if (method === 'POST') {
        const result = processor.cancel();
        return jsonResponse(result);
      }
      break;

    default:
      return jsonResponse({ error: 'Not found' }, 404);
  }

  return jsonResponse({ error: 'Method not allowed' }, 405);
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

// Export everything
export {
  CommandParser,
  ShortcutProcessor,
  COMMANDS,
  SHORTCUTS,
  COMPOUND_SHORTCUTS
};

export default ClaudeRMT;

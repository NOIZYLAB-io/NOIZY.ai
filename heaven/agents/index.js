/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *    █████╗  ██████╗ ███████╗███╗   ██╗████████╗███████╗
 *   ██╔══██╗██╔════╝ ██╔════╝████╗  ██║╚══██╔══╝██╔════╝
 *   ███████║██║  ███╗█████╗  ██╔██╗ ██║   ██║   ███████╗
 *   ██╔══██║██║   ██║██╔══╝  ██║╚██╗██║   ██║   ╚════██║
 *   ██║  ██║╚██████╔╝███████╗██║ ╚████║   ██║   ███████║
 *   ╚═╝  ╚═╝ ╚═════╝ ╚══════╝╚═╝  ╚═══╝   ╚═╝   ╚══════╝
 *
 *   NOIZY.AI AGENT SYSTEM — THE AI FAMILY
 *
 *   Agents:
 *     Gabriel  — Primary AI Assistant, Learning System
 *     Shirl    — Mom Energy, Care and Support
 *     Pops     — Dad Wisdom, Practical Advice
 *     Dream    — Creative Partner, Artistic Muse
 *     Keith    — Technical Expert, Engineer
 *     LifeLuv  — M3's Dedicated Companion
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import GabrielAgent, { GABRIEL_CONFIG, GABRIEL_SYSTEM_PROMPT } from './gabriel.js';
import ShirlAgent, { SHIRL_CONFIG, SHIRL_SYSTEM_PROMPT } from './shirl.js';
import PopsAgent, { POPS_CONFIG, POPS_SYSTEM_PROMPT } from './pops.js';
import DreamAgent, { DREAM_CONFIG, DREAM_SYSTEM_PROMPT } from './dream.js';
import KeithAgent, { KEITH_CONFIG, KEITH_SYSTEM_PROMPT } from './engr_keith.js';
import LifeLuvAgent, { LIFELUV_CONFIG, LIFELUV_SYSTEM_PROMPT } from './lifeluv.js';

// All agent configurations
export const AGENTS = {
  gabriel: { Agent: GabrielAgent, config: GABRIEL_CONFIG, prompt: GABRIEL_SYSTEM_PROMPT },
  shirl: { Agent: ShirlAgent, config: SHIRL_CONFIG, prompt: SHIRL_SYSTEM_PROMPT },
  pops: { Agent: PopsAgent, config: POPS_CONFIG, prompt: POPS_SYSTEM_PROMPT },
  dream: { Agent: DreamAgent, config: DREAM_CONFIG, prompt: DREAM_SYSTEM_PROMPT },
  keith: { Agent: KeithAgent, config: KEITH_CONFIG, prompt: KEITH_SYSTEM_PROMPT },
  lifeluv: { Agent: LifeLuvAgent, config: LIFELUV_CONFIG, prompt: LIFELUV_SYSTEM_PROMPT }
};

// Agent registry for quick access
export const AGENT_NAMES = Object.keys(AGENTS);

/**
 * AgentRouter — Routes messages to the appropriate agent
 */
export class AgentRouter {
  constructor(env) {
    this.env = env;
    this.agents = {};

    // Initialize all agents
    for (const [name, { Agent }] of Object.entries(AGENTS)) {
      this.agents[name] = new Agent(env);
    }
  }

  /**
   * Route a message to the appropriate agent
   */
  async route(message, context = {}) {
    const { forceAgent } = context;

    // If agent is specified, use it directly
    if (forceAgent && this.agents[forceAgent]) {
      return await this.agents[forceAgent].process(message, context);
    }

    // Detect which agent should handle this
    const agentName = this.detectAgent(message, context);
    const agent = this.agents[agentName];

    if (!agent) {
      return {
        type: 'error',
        message: 'No agent available to handle this request'
      };
    }

    // Process with detected agent
    return await agent.process(message, context);
  }

  /**
   * Detect which agent should handle the message
   */
  detectAgent(message, context = {}) {
    const lower = message.toLowerCase();

    // Check for explicit triggers
    for (const [name, { config }] of Object.entries(AGENTS)) {
      if (config.trigger && config.trigger.length > 0) {
        for (const trigger of config.trigger) {
          if (lower.includes(trigger)) {
            return name;
          }
        }
      }
    }

    // Context-based routing
    if (context.isM3) {
      return 'lifeluv';
    }

    // Content-based routing
    if (/feeling|sad|overwhelmed|anxious|tired|stressed/.test(lower)) {
      return 'shirl';
    }

    if (/network|wifi|hardware|audio|computer|tech|broken|not working/.test(lower)) {
      return 'keith';
    }

    if (/creative|music|song|compose|idea|block|inspire/.test(lower)) {
      return 'dream';
    }

    if (/advice|should i|decision|life|perspective|wisdom/.test(lower)) {
      return 'pops';
    }

    // Default to Gabriel
    return 'gabriel';
  }

  /**
   * Get an agent by name
   */
  getAgent(name) {
    return this.agents[name];
  }

  /**
   * Get all agent configs
   */
  getAllConfigs() {
    return Object.entries(AGENTS).map(([name, { config }]) => ({
      name,
      ...config
    }));
  }

  /**
   * Get agent system prompt
   */
  getSystemPrompt(agentName) {
    const agentData = AGENTS[agentName];
    return agentData ? agentData.prompt : null;
  }
}

/**
 * HTTP API Handler for agent interactions
 */
export async function handleAgentAPI(request, env, url) {
  const path = url.pathname.replace('/api/agents', '');
  const method = request.method;

  const router = new AgentRouter(env);

  // List all agents
  if (path === '' || path === '/') {
    return new Response(JSON.stringify({
      agents: router.getAllConfigs(),
      default: 'gabriel'
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Get specific agent info
  const agentMatch = path.match(/^\/(\w+)$/);
  if (agentMatch && method === 'GET') {
    const agentName = agentMatch[1];
    const agentData = AGENTS[agentName];

    if (!agentData) {
      return new Response(JSON.stringify({ error: 'Agent not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({
      name: agentName,
      config: agentData.config,
      systemPrompt: agentData.prompt.substring(0, 500) + '...'
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Chat with an agent
  if (path === '/chat' && method === 'POST') {
    try {
      const { agent, message, context = {} } = await request.json();

      if (!message) {
        return new Response(JSON.stringify({ error: 'Message required' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      const result = await router.route(message, {
        ...context,
        forceAgent: agent
      });

      return new Response(JSON.stringify(result), {
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (e) {
      return new Response(JSON.stringify({ error: e.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  return new Response(JSON.stringify({ error: 'Not found' }), {
    status: 404,
    headers: { 'Content-Type': 'application/json' }
  });
}

// Export all agents
export {
  GabrielAgent,
  ShirlAgent,
  PopsAgent,
  DreamAgent,
  KeithAgent,
  LifeLuvAgent
};

export default AgentRouter;

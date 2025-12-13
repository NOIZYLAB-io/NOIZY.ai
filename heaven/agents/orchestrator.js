/**
 * NOIZY.AI Agent Orchestrator
 * Routes messages to appropriate AI agents
 */

import { handleGabriel } from './gabriel.js';

// Agent definitions
const AGENTS = {
  gabriel: {
    name: 'GABRIEL',
    description: 'Primary assistant - repairs, budget, aquarium, general tasks',
    triggers: ['gabriel', 'hey gabriel', 'gabe'],
    capabilities: ['repairs', 'aquarium', 'budget', 'general', 'system'],
    handler: handleGabriel
  },
  shirl: {
    name: 'SHIRL',
    description: 'Mom figure - scheduling, reminders, emotional support, health',
    triggers: ['shirl', 'hey shirl', 'mom', 'shirley'],
    capabilities: ['scheduling', 'reminders', 'emotional', 'health', 'calendar'],
    handler: null // TODO: Implement
  },
  pops: {
    name: 'POPS',
    description: 'Dad figure - advice, wisdom, perspective, life guidance',
    triggers: ['pops', 'hey pops', 'dad', 'father'],
    capabilities: ['advice', 'wisdom', 'perspective', 'motivation'],
    handler: null // TODO: Implement
  },
  dream: {
    name: 'DREAM',
    description: 'Creative agent - music, ideas, inspiration, art direction',
    triggers: ['dream', 'hey dream', 'dreamer'],
    capabilities: ['creative', 'music', 'ideas', 'inspiration', 'art'],
    handler: null // TODO: Implement
  },
  engr_keith: {
    name: 'ENGR_KEITH',
    description: 'Technical agent - network, hardware, debugging, infrastructure',
    triggers: ['keith', 'hey keith', 'engineer', 'engr'],
    capabilities: ['network', 'hardware', 'technical', 'debugging', 'infrastructure'],
    handler: null // TODO: Implement
  },
  lifeluv: {
    name: 'LIFELUV',
    description: "M3's companion agent - support, companionship, positivity",
    triggers: ['lifeluv', 'life', 'luv'],
    capabilities: ['companion', 'm3', 'support', 'positivity'],
    handler: null // TODO: Implement
  }
};

/**
 * Route message to appropriate agent based on triggers and content
 */
export function routeToAgent(message) {
  const lower = message.toLowerCase();

  // Check explicit triggers first
  for (const [id, agent] of Object.entries(AGENTS)) {
    for (const trigger of agent.triggers) {
      if (lower.startsWith(trigger) || lower.includes(`@${trigger}`)) {
        return id;
      }
    }
  }

  // Check capability keywords
  const capabilityKeywords = {
    shirl: ['schedule', 'remind', 'calendar', 'appointment', 'feeling', 'health', 'doctor'],
    pops: ['advice', 'should i', 'what would you', 'life', 'wisdom', 'perspective'],
    dream: ['music', 'creative', 'song', 'compose', 'idea', 'inspire', 'art'],
    engr_keith: ['network', 'hardware', 'server', 'debug', 'error', 'crash', 'infrastructure'],
    lifeluv: ['m3', 'companion', 'lonely', 'friend']
  };

  for (const [agentId, keywords] of Object.entries(capabilityKeywords)) {
    if (keywords.some(kw => lower.includes(kw))) {
      return agentId;
    }
  }

  // Default to Gabriel
  return 'gabriel';
}

/**
 * Main handler for agent chat
 */
export async function handleAgentChat(request, env) {
  try {
    const body = await request.json();
    const { message, agent: requestedAgent, conversation_id } = body;

    if (!message) {
      return jsonResponse({ success: false, error: 'Message required' }, 400);
    }

    // Route to appropriate agent
    const agentId = requestedAgent || routeToAgent(message);
    const agent = AGENTS[agentId];

    if (!agent) {
      return jsonResponse({ success: false, error: 'Unknown agent' }, 400);
    }

    // Check if agent has a handler
    if (!agent.handler) {
      // Fall back to Gabriel with agent context
      const modifiedRequest = new Request(request.url, {
        method: 'POST',
        headers: request.headers,
        body: JSON.stringify({
          message: `[Redirected from ${agent.name}] ${message}`,
          conversation_id
        })
      });
      return handleGabriel(modifiedRequest, env);
    }

    // Call agent handler
    const modifiedRequest = new Request(request.url, {
      method: 'POST',
      headers: request.headers,
      body: JSON.stringify({ message, conversation_id })
    });

    return agent.handler(modifiedRequest, env);

  } catch (error) {
    console.error('Orchestrator error:', error);
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

/**
 * Get status of all agents
 */
export async function getAgentStatus(env) {
  const status = {
    timestamp: new Date().toISOString(),
    agents: {}
  };

  for (const [id, agent] of Object.entries(AGENTS)) {
    status.agents[id] = {
      name: agent.name,
      description: agent.description,
      capabilities: agent.capabilities,
      status: agent.handler ? 'online' : 'not_implemented',
      triggers: agent.triggers
    };
  }

  return status;
}

/**
 * List available agents
 */
export function listAgents() {
  return Object.entries(AGENTS).map(([id, agent]) => ({
    id,
    name: agent.name,
    description: agent.description,
    capabilities: agent.capabilities,
    triggers: agent.triggers,
    available: !!agent.handler
  }));
}

/**
 * Handle agent API requests
 */
export async function handleAgentAPI(request, env, path) {
  const method = request.method;

  // GET /api/agents - List all agents
  if (method === 'GET' && path === '/api/agents') {
    return jsonResponse({ success: true, agents: listAgents() });
  }

  // GET /api/agents/status - Get agent status
  if (method === 'GET' && path === '/api/agents/status') {
    const status = await getAgentStatus(env);
    return jsonResponse({ success: true, ...status });
  }

  // POST /api/agents/chat - Chat with agent
  if (method === 'POST' && path === '/api/agents/chat') {
    return handleAgentChat(request, env);
  }

  // POST /api/agents/gabriel - Direct Gabriel endpoint
  if (method === 'POST' && (path === '/api/agents/gabriel' || path === '/api/gabriel')) {
    return handleGabriel(request, env);
  }

  // GET /api/agents/:id - Get specific agent info
  const agentMatch = path.match(/^\/api\/agents\/(\w+)$/);
  if (method === 'GET' && agentMatch) {
    const agentId = agentMatch[1];
    const agent = AGENTS[agentId];

    if (!agent) {
      return jsonResponse({ success: false, error: 'Agent not found' }, 404);
    }

    return jsonResponse({
      success: true,
      agent: {
        id: agentId,
        name: agent.name,
        description: agent.description,
        capabilities: agent.capabilities,
        triggers: agent.triggers,
        available: !!agent.handler
      }
    });
  }

  // GET /api/agents/:id/health - Agent health check
  if (method === 'GET' && path.match(/^\/api\/agents\/\w+\/health$/)) {
    const agentId = path.split('/')[3];
    const agent = AGENTS[agentId];

    if (!agent) {
      return jsonResponse({ success: false, error: 'Agent not found' }, 404);
    }

    return jsonResponse({
      success: true,
      agent: agentId,
      name: agent.name,
      status: agent.handler ? 'online' : 'not_implemented',
      timestamp: new Date().toISOString()
    });
  }

  return jsonResponse({ error: 'Not found' }, 404);
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

export { AGENTS };

/**
 * NOIZY.ai - Agent Routes
 */

import { Hono } from 'hono';
import { listAgents, getAgentConfig, getAgentCapabilities } from '../agents/index.js';

export const agentRoutes = new Hono();

// List all agents
agentRoutes.get('/', async (c) => {
  const agents = listAgents();
  return c.json({ agents });
});

// Get specific agent
agentRoutes.get('/:id', async (c) => {
  const agentId = c.req.param('id');
  const agent = getAgentConfig(agentId);

  if (!agent || agent.id !== agentId) {
    return c.json({ error: 'Agent not found' }, 404);
  }

  return c.json({
    agent: {
      id: agent.id,
      name: agent.name,
      tagline: agent.tagline,
      description: agent.description,
      personality: agent.personality,
      specialties: agent.specialties,
      avatarUrl: agent.avatarUrl,
      voiceId: agent.voiceId,
    },
  });
});

// Get agent capabilities
agentRoutes.get('/:id/capabilities', async (c) => {
  const agentId = c.req.param('id');
  const capabilities = getAgentCapabilities(agentId);

  if (!capabilities) {
    return c.json({ error: 'Agent not found' }, 404);
  }

  return c.json({ capabilities });
});

// Quick chat with agent (no conversation state)
agentRoutes.post('/:id/chat', async (c) => {
  const user = c.get('user');
  const agentId = c.req.param('id');
  const { message, context = [] } = await c.req.json();

  const agent = getAgentConfig(agentId);
  if (!agent || agent.id !== agentId) {
    return c.json({ error: 'Agent not found' }, 404);
  }

  // Use Durable Object for stateful chat
  const doId = c.env.CONVERSATION_DO.idFromName(`quick:${user.id}:${agentId}`);
  const stub = c.env.CONVERSATION_DO.get(doId);

  const response = await stub.fetch(new Request('http://internal/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      agentId,
      message,
      history: context,
      userId: user.id,
    }),
  }));

  const result = await response.json();

  // Track usage
  await c.env.ANALYTICS_QUEUE.send({
    type: 'agent_chat',
    userId: user.id,
    agentId,
    tokenCount: result.tokenCount,
    timestamp: Date.now(),
  });

  return c.json({
    response: result.content,
    agent: agent.name,
    model: result.model,
  });
});

// Stream chat with agent
agentRoutes.post('/:id/chat/stream', async (c) => {
  const user = c.get('user');
  const agentId = c.req.param('id');
  const { message, context = [] } = await c.req.json();

  const agent = getAgentConfig(agentId);
  if (!agent || agent.id !== agentId) {
    return c.json({ error: 'Agent not found' }, 404);
  }

  const doId = c.env.CONVERSATION_DO.idFromName(`quick:${user.id}:${agentId}`);
  const stub = c.env.CONVERSATION_DO.get(doId);

  const response = await stub.fetch(new Request('http://internal/chat/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      agentId,
      message,
      history: context,
      userId: user.id,
    }),
  }));

  return new Response(response.body, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
});

// Get user's preferred agent
agentRoutes.get('/preferences/current', async (c) => {
  const user = c.get('user');
  const agent = getAgentConfig(user.preferred_agent || 'nova');

  return c.json({
    agent: {
      id: agent.id,
      name: agent.name,
      tagline: agent.tagline,
      avatarUrl: agent.avatarUrl,
    },
  });
});

// Set preferred agent
agentRoutes.put('/preferences/current', async (c) => {
  const user = c.get('user');
  const { agentId } = await c.req.json();

  const agent = getAgentConfig(agentId);
  if (!agent || agent.id !== agentId) {
    return c.json({ error: 'Invalid agent' }, 400);
  }

  await c.env.DB.prepare(`
    UPDATE users SET preferred_agent = ?, updated_at = datetime('now')
    WHERE id = ?
  `).bind(agentId, user.id).run();

  return c.json({
    message: 'Preferred agent updated',
    agent: {
      id: agent.id,
      name: agent.name,
    },
  });
});

// Get agent greeting
agentRoutes.get('/:id/greeting', async (c) => {
  const agentId = c.req.param('id');
  const agent = getAgentConfig(agentId);

  if (!agent || agent.id !== agentId) {
    return c.json({ error: 'Agent not found' }, 404);
  }

  // Determine time of day
  const hour = new Date().getHours();
  let timeOfDay = 'default';
  if (hour >= 5 && hour < 12) timeOfDay = 'morning';
  else if (hour >= 12 && hour < 17) timeOfDay = 'afternoon';
  else if (hour >= 17 && hour < 22) timeOfDay = 'evening';

  const greeting = agent.greetings?.[timeOfDay] || agent.greetings?.default || `Hello, I'm ${agent.name}. How can I help you?`;

  return c.json({
    greeting,
    agent: agent.name,
    timeOfDay,
  });
});

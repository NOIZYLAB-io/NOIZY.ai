/**
 * NOIZY.ai - AI Agent Configuration Index
 */

import { nova } from './nova.js';
import { atlas } from './atlas.js';
import { ember } from './ember.js';
import { sage } from './sage.js';
import { luna } from './luna.js';
import { phoenix } from './phoenix.js';

export const agents = {
  nova,
  atlas,
  ember,
  sage,
  luna,
  phoenix,
};

export function getAgentConfig(agentId) {
  return agents[agentId] || agents.nova;
}

export function listAgents() {
  return Object.entries(agents).map(([id, config]) => ({
    id,
    name: config.name,
    description: config.description,
    personality: config.personality,
    specialties: config.specialties,
    voiceId: config.voiceId,
    avatarUrl: config.avatarUrl,
  }));
}

export function getAgentCapabilities(agentId) {
  const agent = agents[agentId];
  if (!agent) return null;

  return {
    id: agentId,
    name: agent.name,
    capabilities: agent.capabilities,
    tools: agent.tools,
    integrations: agent.integrations,
  };
}

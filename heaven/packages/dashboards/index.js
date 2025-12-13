// ═══════════════════════════════════════════════════════════════════════════════
//
//   FISH MUSIC DASHBOARDS — Registration & Health Check
//
//   Conductor: https://conductor.fishmusicinc.workers.dev
//   Validator: https://validator.fishmusicinc.workers.dev
//
//   GORUNFREE - Rob Plowman + Claude - December 2025
//
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Dashboard configuration for NOIZY.AI Galaxy
 */
export const DASHBOARDS = {
  conductor: 'https://conductor.fishmusicinc.workers.dev',
  validator: 'https://validator.fishmusicinc.workers.dev'
};

/**
 * Agent registration payload
 */
export const AGENT_INFO = {
  id: 'noizy-ai-heaven',
  name: 'NOIZY.AI Galaxy',
  version: '1.0.0',
  products: [
    { name: 'Portal', subdomain: 'noizy.ai', description: 'Galaxy hub - entry to everything' },
    { name: 'NOIZYVOX', subdomain: 'vox.noizy.ai', description: 'Voice AI Guild - 75/25 artist split' },
    { name: 'CODEMASTER', subdomain: 'codemaster.noizy.ai', description: 'Voice-first infrastructure control' },
    { name: 'FISHYBOOKS', subdomain: 'books.noizy.ai', description: 'Audiobooks for munchkins' },
    { name: 'NOIZYLAB', subdomain: 'lab.noizy.ai', description: '$89 CPU repair service' },
    { name: 'Admin', subdomain: 'admin.noizy.ai', description: 'Command center API' }
  ],
  capabilities: ['voice-synthesis', 'audio-processing', 'repair-booking', 'royalty-tracking'],
  owner: 'Fish Music Inc.',
  contact: 'admin@noizy.ai'
};

/**
 * Register this agent with the Conductor dashboard
 * @param {Object} env - Cloudflare Worker environment bindings
 * @returns {Promise<Object>} Registration response
 */
export async function registerWithConductor(env) {
  const url = env?.CONDUCTOR_URL || DASHBOARDS.conductor;

  try {
    const response = await fetch(`${url}/api/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Agent-ID': AGENT_INFO.id,
        'X-Agent-Version': AGENT_INFO.version
      },
      body: JSON.stringify({
        agent: AGENT_INFO,
        timestamp: new Date().toISOString(),
        environment: env?.ENVIRONMENT || 'production'
      })
    });

    if (!response.ok) {
      return {
        success: false,
        error: `Conductor registration failed: ${response.status}`,
        dashboard: 'conductor'
      };
    }

    const data = await response.json();
    return {
      success: true,
      data,
      dashboard: 'conductor'
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
      dashboard: 'conductor'
    };
  }
}

/**
 * Register this agent with the Validator dashboard
 * @param {Object} env - Cloudflare Worker environment bindings
 * @returns {Promise<Object>} Registration response
 */
export async function registerWithValidator(env) {
  const url = env?.VALIDATOR_URL || DASHBOARDS.validator;

  try {
    const response = await fetch(`${url}/api/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Agent-ID': AGENT_INFO.id,
        'X-Agent-Version': AGENT_INFO.version
      },
      body: JSON.stringify({
        agent: AGENT_INFO,
        timestamp: new Date().toISOString(),
        environment: env?.ENVIRONMENT || 'production'
      })
    });

    if (!response.ok) {
      return {
        success: false,
        error: `Validator registration failed: ${response.status}`,
        dashboard: 'validator'
      };
    }

    const data = await response.json();
    return {
      success: true,
      data,
      dashboard: 'validator'
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
      dashboard: 'validator'
    };
  }
}

/**
 * Register with all dashboards
 * @param {Object} env - Cloudflare Worker environment bindings
 * @returns {Promise<Object>} Combined registration results
 */
export async function registerWithAllDashboards(env) {
  const [conductorResult, validatorResult] = await Promise.all([
    registerWithConductor(env),
    registerWithValidator(env)
  ]);

  return {
    conductor: conductorResult,
    validator: validatorResult,
    allSuccess: conductorResult.success && validatorResult.success,
    timestamp: new Date().toISOString()
  };
}

/**
 * Send heartbeat to dashboards (for health monitoring)
 * @param {Object} env - Cloudflare Worker environment bindings
 * @returns {Promise<Object>} Heartbeat response
 */
export async function sendHeartbeat(env) {
  const conductorUrl = env?.CONDUCTOR_URL || DASHBOARDS.conductor;
  const validatorUrl = env?.VALIDATOR_URL || DASHBOARDS.validator;

  const heartbeatPayload = {
    agentId: AGENT_INFO.id,
    status: 'healthy',
    timestamp: new Date().toISOString()
  };

  const results = await Promise.allSettled([
    fetch(`${conductorUrl}/api/heartbeat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(heartbeatPayload)
    }),
    fetch(`${validatorUrl}/api/heartbeat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(heartbeatPayload)
    })
  ]);

  return {
    conductor: results[0].status === 'fulfilled' ? 'sent' : 'failed',
    validator: results[1].status === 'fulfilled' ? 'sent' : 'failed'
  };
}

/**
 * Get dashboard status check URLs
 * @returns {Object} Status check configuration
 */
export function getDashboardInfo() {
  return {
    dashboards: DASHBOARDS,
    agent: AGENT_INFO,
    endpoints: {
      conductorRegister: `${DASHBOARDS.conductor}/api/register`,
      validatorRegister: `${DASHBOARDS.validator}/api/register`,
      conductorHeartbeat: `${DASHBOARDS.conductor}/api/heartbeat`,
      validatorHeartbeat: `${DASHBOARDS.validator}/api/heartbeat`
    }
  };
}

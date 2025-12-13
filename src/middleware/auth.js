/**
 * NOIZY.ai - Authentication Middleware
 */

import { verify } from '../utils/jwt.js';

export async function authMiddleware(c, next) {
  // Skip auth for certain paths
  const publicPaths = ['/api/v1/auth', '/api/v1/webhooks', '/api/v1/monitor', '/health', '/ready'];
  if (publicPaths.some(path => c.req.path.startsWith(path))) {
    return next();
  }

  // Check for API Key
  const apiKey = c.req.header('X-API-Key');
  if (apiKey) {
    const keyData = await validateApiKey(apiKey, c.env);
    if (keyData) {
      c.set('user', keyData.user);
      c.set('apiKey', keyData);
      c.set('authType', 'api_key');
      return next();
    }
  }

  // Check for Bearer Token
  const authHeader = c.req.header('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return c.json({
      error: 'Unauthorized',
      message: 'Missing or invalid authentication',
      code: 'AUTH_REQUIRED',
    }, 401);
  }

  const token = authHeader.substring(7);

  try {
    const payload = await verify(token, c.env.JWT_SECRET);

    // Check if session is valid
    const session = await c.env.SESSIONS.get(`session:${payload.sessionId}`);
    if (!session) {
      return c.json({
        error: 'Unauthorized',
        message: 'Session expired or invalid',
        code: 'SESSION_INVALID',
      }, 401);
    }

    // Get user from database
    const user = await c.env.DB.prepare(
      'SELECT * FROM users WHERE id = ? AND status = ?'
    ).bind(payload.userId, 'active').first();

    if (!user) {
      return c.json({
        error: 'Unauthorized',
        message: 'User not found or inactive',
        code: 'USER_INVALID',
      }, 401);
    }

    c.set('user', user);
    c.set('session', JSON.parse(session));
    c.set('authType', 'jwt');

    return next();
  } catch (error) {
    return c.json({
      error: 'Unauthorized',
      message: 'Invalid or expired token',
      code: 'TOKEN_INVALID',
    }, 401);
  }
}

async function validateApiKey(key, env) {
  if (!key?.startsWith('nzy_')) return null;

  const keyPrefix = key.substring(0, 12);
  const keyHash = await hashApiKey(key);

  const apiKeyRecord = await env.DB.prepare(`
    SELECT ak.*, u.*
    FROM api_keys ak
    JOIN users u ON ak.user_id = u.id
    WHERE ak.key_hash = ? AND ak.key_prefix = ?
    AND (ak.expires_at IS NULL OR ak.expires_at > datetime('now'))
  `).bind(keyHash, keyPrefix).first();

  if (!apiKeyRecord) return null;

  // Update last used
  await env.DB.prepare(
    'UPDATE api_keys SET last_used_at = datetime("now") WHERE id = ?'
  ).bind(apiKeyRecord.id).run();

  return {
    id: apiKeyRecord.id,
    name: apiKeyRecord.name,
    scopes: JSON.parse(apiKeyRecord.scopes || '[]'),
    rateLimit: apiKeyRecord.rate_limit,
    user: {
      id: apiKeyRecord.user_id,
      email: apiKeyRecord.email,
      role: apiKeyRecord.role,
    },
  };
}

async function hashApiKey(key) {
  const encoder = new TextEncoder();
  const data = encoder.encode(key);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export function requireRole(...roles) {
  return async (c, next) => {
    const user = c.get('user');
    if (!user || !roles.includes(user.role)) {
      return c.json({
        error: 'Forbidden',
        message: 'Insufficient permissions',
        code: 'FORBIDDEN',
      }, 403);
    }
    return next();
  };
}

export function requireScopes(...scopes) {
  return async (c, next) => {
    const apiKey = c.get('apiKey');
    if (apiKey) {
      const hasScopes = scopes.every(s => apiKey.scopes.includes(s) || apiKey.scopes.includes('*'));
      if (!hasScopes) {
        return c.json({
          error: 'Forbidden',
          message: `Missing required scopes: ${scopes.join(', ')}`,
          code: 'SCOPE_REQUIRED',
        }, 403);
      }
    }
    return next();
  };
}

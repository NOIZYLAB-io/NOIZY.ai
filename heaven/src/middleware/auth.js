// ═══════════════════════════════════════════════════════════════════════════════
// NOIZY.AI — Authentication Middleware
// Handles token verification and user context
// ═══════════════════════════════════════════════════════════════════════════════

import { createAuthService } from '../lib/auth.js';
import { createRBACService } from '../lib/rbac.js';

/**
 * Authentication middleware
 * Extracts and verifies authentication from request
 */
export async function authMiddleware(request, env, ctx) {
  const authService = createAuthService(env);

  // Extract token from various sources
  const token = extractToken(request);

  if (!token) {
    ctx.user = null;
    ctx.auth = { authenticated: false };
    return;
  }

  // Check if it's an API key or JWT
  if (token.startsWith('noizy_')) {
    await handleApiKeyAuth(token, authService, ctx);
  } else {
    await handleJWTAuth(token, authService, ctx);
  }
}

/**
 * Extract token from request
 */
function extractToken(request) {
  // 1. Authorization header (Bearer token)
  const authHeader = request.headers.get('Authorization');
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }

  // 2. X-API-Key header
  const apiKey = request.headers.get('X-API-Key');
  if (apiKey) {
    return apiKey;
  }

  // 3. Cookie
  const cookies = request.headers.get('Cookie');
  if (cookies) {
    const match = cookies.match(/noizy_token=([^;]+)/);
    if (match) {
      return match[1];
    }
  }

  // 4. Query parameter (for WebSocket connections)
  const url = new URL(request.url);
  const queryToken = url.searchParams.get('token');
  if (queryToken) {
    return queryToken;
  }

  return null;
}

/**
 * Handle JWT authentication
 */
async function handleJWTAuth(token, authService, ctx) {
  const result = await authService.verifyToken(token);

  if (!result.valid) {
    ctx.user = null;
    ctx.auth = {
      authenticated: false,
      error: result.error
    };
    return;
  }

  // Token is valid, set user context
  ctx.user = {
    id: result.payload.sub,
    email: result.payload.email,
    role: result.payload.role || 'user'
  };

  ctx.auth = {
    authenticated: true,
    type: 'jwt',
    expiresAt: new Date(result.payload.exp * 1000)
  };
}

/**
 * Handle API key authentication
 */
async function handleApiKeyAuth(apiKey, authService, ctx) {
  const result = await authService.verifyApiKey(apiKey);

  if (!result.valid) {
    ctx.user = null;
    ctx.auth = {
      authenticated: false,
      error: result.error
    };
    return;
  }

  ctx.user = {
    id: result.keyData.userId,
    role: 'api',
    apiKeyId: result.keyData.id,
    scopes: result.keyData.scopes
  };

  ctx.auth = {
    authenticated: true,
    type: 'api_key'
  };
}

/**
 * Require authentication middleware
 */
export function requireAuth(options = {}) {
  const { roles = [], redirectTo = null } = options;

  return async (request, env, ctx) => {
    if (!ctx.auth?.authenticated) {
      if (redirectTo) {
        return Response.redirect(redirectTo, 302);
      }
      return new Response(JSON.stringify({
        error: 'Authentication required',
        code: 'UNAUTHENTICATED'
      }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check role if specified
    if (roles.length > 0 && !roles.includes(ctx.user.role)) {
      const rbac = createRBACService(env);
      const hasAnyRole = roles.some(role =>
        rbac.getRoleLevel(ctx.user.role) >= rbac.getRoleLevel(role)
      );

      if (!hasAnyRole) {
        return new Response(JSON.stringify({
          error: 'Insufficient permissions',
          code: 'FORBIDDEN'
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    return null; // Continue
  };
}

/**
 * Admin only middleware
 */
export function requireAdmin() {
  return requireAuth({ roles: ['admin', 'superadmin'] });
}

/**
 * Staff or above middleware
 */
export function requireStaff() {
  return requireAuth({ roles: ['staff', 'admin', 'superadmin'] });
}

/**
 * Optional auth middleware (sets user if authenticated, but doesn't require it)
 */
export async function optionalAuth(request, env, ctx) {
  await authMiddleware(request, env, ctx);
  // Always continue, even if not authenticated
  return null;
}

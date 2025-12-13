/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   NOIZY.AI CORE — Shared Utilities Package
 *   "The Foundation of the Galaxy"
 *
 *   Unified utilities for all NOIZY.AI workers:
 *   - Response helpers (JSON, HTML, errors)
 *   - Input validation and sanitization
 *   - Rate limiting
 *   - CORS handling
 *   - Logging and metrics
 *   - Database helpers
 *   - Authentication utilities
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

// ═══════════════════════════════════════════════════════════════════════════════
// VERSION & CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════

export const VERSION = '2.0.0';
export const GALAXY = 'NOIZY.AI';

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  METHOD_NOT_ALLOWED: 405,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
};

export const SERVICES = {
  PORTAL: { name: 'PORTAL', color: '#8855ff', icon: '🌟' },
  VOX: { name: 'NOIZYVOX', color: '#ff3366', icon: '🎤' },
  CODEMASTER: { name: 'CODEMASTER', color: '#00ff88', icon: '🖥️' },
  BOOKS: { name: 'FISHYBOOKS', color: '#ff9500', icon: '📚' },
  LAB: { name: 'NOIZYLAB', color: '#00aaff', icon: '💻' },
  ADMIN: { name: 'ADMIN', color: '#ffffff', icon: '🔧' },
};

// ═══════════════════════════════════════════════════════════════════════════════
// RESPONSE HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Create a JSON response with proper headers and CORS support
 * @param {object} data - Response data
 * @param {number} status - HTTP status code
 * @param {object} options - Additional options
 * @returns {Response}
 */
export function jsonResponse(data, status = 200, options = {}) {
  const {
    service = 'NOIZY.AI',
    cors = true,
    cache = null,
    headers: customHeaders = {},
  } = options;

  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Powered-By': `${service} by NOIZY.AI`,
    'X-GORUNFREE': 'true',
    'X-Version': VERSION,
    ...customHeaders,
  };

  // Add CORS headers if enabled
  if (cors) {
    Object.assign(headers, getCorsHeaders(options.origin));
  }

  // Add cache headers if specified
  if (cache) {
    headers['Cache-Control'] = cache;
  }

  return new Response(JSON.stringify(data, null, 2), { status, headers });
}

/**
 * Create an HTML response
 * @param {string} content - HTML content
 * @param {number} status - HTTP status code
 * @param {object} options - Additional options
 * @returns {Response}
 */
export function htmlResponse(content, status = 200, options = {}) {
  const { service = 'NOIZY.AI', cache = null, headers: customHeaders = {} } = options;

  const headers = {
    'Content-Type': 'text/html; charset=utf-8',
    'X-Powered-By': `${service} by NOIZY.AI`,
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    ...customHeaders,
  };

  if (cache) {
    headers['Cache-Control'] = cache;
  }

  return new Response(content, { status, headers });
}

/**
 * Create a standardized error response
 * @param {string} message - Error message
 * @param {number} status - HTTP status code
 * @param {object} details - Additional error details
 * @returns {Response}
 */
export function errorResponse(message, status = 400, details = {}) {
  const errorBody = {
    error: true,
    message,
    status,
    timestamp: new Date().toISOString(),
    ...details,
  };

  return jsonResponse(errorBody, status);
}

/**
 * Create a success response
 * @param {string} message - Success message
 * @param {object} data - Additional data
 * @returns {Response}
 */
export function successResponse(message, data = {}) {
  return jsonResponse({
    success: true,
    message,
    timestamp: new Date().toISOString(),
    ...data,
  });
}

/**
 * Create a health check response
 * @param {string} service - Service name
 * @param {object} extra - Additional health info
 * @returns {Response}
 */
export function healthResponse(service, extra = {}) {
  return jsonResponse({
    galaxy: GALAXY,
    service,
    status: 'operational',
    version: VERSION,
    timestamp: new Date().toISOString(),
    gorunfree: true,
    ...extra,
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// CORS HANDLING
// ═══════════════════════════════════════════════════════════════════════════════

const ALLOWED_ORIGINS = [
  'https://noizy.ai',
  'https://www.noizy.ai',
  'https://vox.noizy.ai',
  'https://codemaster.noizy.ai',
  'https://books.noizy.ai',
  'https://lab.noizy.ai',
  'https://admin.noizy.ai',
];

/**
 * Get CORS headers for a given origin
 * @param {string} origin - Request origin
 * @returns {object}
 */
export function getCorsHeaders(origin) {
  const isAllowed = !origin || ALLOWED_ORIGINS.includes(origin) || origin.endsWith('.noizy.ai');

  return {
    'Access-Control-Allow-Origin': isAllowed ? (origin || '*') : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-NOIZY-KEY, X-Request-ID',
    'Access-Control-Max-Age': '86400',
    'Access-Control-Allow-Credentials': 'true',
  };
}

/**
 * Handle CORS preflight requests
 * @param {Request} request - Incoming request
 * @returns {Response|null}
 */
export function handleCors(request) {
  if (request.method === 'OPTIONS') {
    const origin = request.headers.get('Origin');
    return new Response(null, {
      status: 204,
      headers: getCorsHeaders(origin),
    });
  }
  return null;
}

// ═══════════════════════════════════════════════════════════════════════════════
// INPUT VALIDATION & SANITIZATION
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Validate and sanitize an email address
 * @param {string} email - Email to validate
 * @returns {object} - { valid: boolean, email: string|null, error: string|null }
 */
export function validateEmail(email) {
  if (!email || typeof email !== 'string') {
    return { valid: false, email: null, error: 'Email is required' };
  }

  const trimmed = email.trim().toLowerCase();

  // RFC 5322 compliant email regex (simplified but robust)
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

  if (trimmed.length > 254) {
    return { valid: false, email: null, error: 'Email too long' };
  }

  if (!emailRegex.test(trimmed)) {
    return { valid: false, email: null, error: 'Invalid email format' };
  }

  return { valid: true, email: trimmed, error: null };
}

/**
 * Sanitize a string to prevent XSS
 * @param {string} input - Input to sanitize
 * @returns {string}
 */
export function sanitizeString(input) {
  if (!input || typeof input !== 'string') return '';

  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
    .trim();
}

/**
 * Validate required fields in an object
 * @param {object} data - Object to validate
 * @param {string[]} required - Required field names
 * @returns {object} - { valid: boolean, missing: string[] }
 */
export function validateRequired(data, required) {
  const missing = required.filter(field => {
    const value = data[field];
    return value === undefined || value === null || value === '';
  });

  return {
    valid: missing.length === 0,
    missing,
  };
}

/**
 * Validate a command input for CODEMASTER
 * @param {string} command - Command to validate
 * @returns {object}
 */
export function validateCommand(command) {
  if (!command || typeof command !== 'string') {
    return { valid: false, error: 'Command is required' };
  }

  const trimmed = command.trim();

  if (trimmed.length < 2) {
    return { valid: false, error: 'Command too short' };
  }

  if (trimmed.length > 500) {
    return { valid: false, error: 'Command too long' };
  }

  // Check for potentially dangerous patterns
  const dangerousPatterns = [
    /[<>]/,                    // HTML injection
    /javascript:/i,           // JavaScript protocol
    /data:/i,                 // Data protocol
    /\$\{/,                   // Template injection
  ];

  for (const pattern of dangerousPatterns) {
    if (pattern.test(trimmed)) {
      return { valid: false, error: 'Invalid characters in command' };
    }
  }

  return { valid: true, command: trimmed, error: null };
}

// ═══════════════════════════════════════════════════════════════════════════════
// RATE LIMITING
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Simple in-memory rate limiter (for single worker instance)
 * For production, use Cloudflare Rate Limiting or KV-based solution
 */
const rateLimitMap = new Map();

/**
 * Check rate limit for a given key
 * @param {string} key - Rate limit key (e.g., IP address)
 * @param {number} maxRequests - Maximum requests per window
 * @param {number} windowMs - Time window in milliseconds
 * @returns {object} - { allowed: boolean, remaining: number, resetAt: number }
 */
export function checkRateLimit(key, maxRequests = 100, windowMs = 60000) {
  const now = Date.now();
  const record = rateLimitMap.get(key);

  // Clean up old entries periodically
  if (rateLimitMap.size > 10000) {
    for (const [k, v] of rateLimitMap) {
      if (v.resetAt < now) rateLimitMap.delete(k);
    }
  }

  if (!record || record.resetAt < now) {
    rateLimitMap.set(key, {
      count: 1,
      resetAt: now + windowMs,
    });
    return { allowed: true, remaining: maxRequests - 1, resetAt: now + windowMs };
  }

  if (record.count >= maxRequests) {
    return { allowed: false, remaining: 0, resetAt: record.resetAt };
  }

  record.count++;
  return { allowed: true, remaining: maxRequests - record.count, resetAt: record.resetAt };
}

/**
 * Get rate limit headers
 * @param {object} rateLimit - Rate limit check result
 * @returns {object}
 */
export function getRateLimitHeaders(rateLimit) {
  return {
    'X-RateLimit-Remaining': String(rateLimit.remaining),
    'X-RateLimit-Reset': String(Math.ceil(rateLimit.resetAt / 1000)),
  };
}

/**
 * Apply rate limiting to a request
 * @param {Request} request - Incoming request
 * @param {object} options - Rate limit options
 * @returns {Response|null} - Returns error response if rate limited, null otherwise
 */
export function applyRateLimit(request, options = {}) {
  const { maxRequests = 100, windowMs = 60000 } = options;

  // Use CF-Connecting-IP or fall back to a default
  const clientIP = request.headers.get('CF-Connecting-IP') ||
                   request.headers.get('X-Forwarded-For')?.split(',')[0] ||
                   'unknown';

  const rateLimit = checkRateLimit(clientIP, maxRequests, windowMs);

  if (!rateLimit.allowed) {
    return jsonResponse(
      {
        error: 'Too Many Requests',
        message: 'Rate limit exceeded. Please slow down.',
        retryAfter: Math.ceil((rateLimit.resetAt - Date.now()) / 1000),
      },
      429,
      { headers: getRateLimitHeaders(rateLimit) }
    );
  }

  return null;
}

// ═══════════════════════════════════════════════════════════════════════════════
// AUTHENTICATION
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Extract authentication token from request
 * @param {Request} request - Incoming request
 * @param {URL} url - Parsed URL
 * @returns {string|null}
 */
export function extractAuthToken(request, url) {
  // Check header first (preferred)
  const headerToken = request.headers.get('X-NOIZY-KEY') ||
                      request.headers.get('Authorization')?.replace('Bearer ', '');

  if (headerToken) return headerToken;

  // Fall back to query param (less secure, but sometimes necessary)
  return url.searchParams.get('key') || null;
}

/**
 * Verify authentication token
 * @param {Request} request - Incoming request
 * @param {URL} url - Parsed URL
 * @param {object} env - Environment bindings
 * @returns {object} - { authenticated: boolean, error: Response|null }
 */
export function verifyAuth(request, url, env) {
  const token = extractAuthToken(request, url);

  if (!token) {
    return {
      authenticated: false,
      error: errorResponse('Authentication required', 401, {
        hint: 'Provide X-NOIZY-KEY header or ?key= parameter',
      }),
    };
  }

  // Check against configured secret
  if (token !== env.ADMIN_SECRET) {
    return {
      authenticated: false,
      error: errorResponse('Invalid authentication token', 403),
    };
  }

  return { authenticated: true, error: null };
}

// ═══════════════════════════════════════════════════════════════════════════════
// LOGGING & METRICS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Create a structured log entry
 * @param {string} level - Log level (info, warn, error)
 * @param {string} message - Log message
 * @param {object} meta - Additional metadata
 * @returns {object}
 */
export function createLog(level, message, meta = {}) {
  return {
    timestamp: new Date().toISOString(),
    level,
    message,
    galaxy: GALAXY,
    version: VERSION,
    ...meta,
  };
}

/**
 * Log an info message
 */
export function logInfo(message, meta = {}) {
  console.log(JSON.stringify(createLog('info', message, meta)));
}

/**
 * Log a warning
 */
export function logWarn(message, meta = {}) {
  console.warn(JSON.stringify(createLog('warn', message, meta)));
}

/**
 * Log an error
 */
export function logError(message, error = null, meta = {}) {
  const errorMeta = error ? {
    error: {
      name: error.name,
      message: error.message,
      stack: error.stack,
    },
  } : {};

  console.error(JSON.stringify(createLog('error', message, { ...errorMeta, ...meta })));
}

/**
 * Create a request logger middleware
 * @param {string} service - Service name
 * @returns {function}
 */
export function createRequestLogger(service) {
  return (request, url, startTime) => {
    const duration = Date.now() - startTime;
    logInfo('Request completed', {
      service,
      method: request.method,
      path: url.pathname,
      duration: `${duration}ms`,
      userAgent: request.headers.get('User-Agent'),
      ip: request.headers.get('CF-Connecting-IP'),
    });
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// DATABASE HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Execute a D1 query safely with error handling
 * @param {D1Database} db - D1 database binding
 * @param {string} query - SQL query
 * @param {array} params - Query parameters
 * @returns {Promise<object>}
 */
export async function dbQuery(db, query, params = []) {
  try {
    const result = await db.prepare(query).bind(...params).all();
    return { success: true, data: result.results, meta: result.meta };
  } catch (error) {
    logError('Database query failed', error, { query });
    return { success: false, error: error.message, data: null };
  }
}

/**
 * Execute a D1 run (INSERT, UPDATE, DELETE) safely
 * @param {D1Database} db - D1 database binding
 * @param {string} query - SQL query
 * @param {array} params - Query parameters
 * @returns {Promise<object>}
 */
export async function dbRun(db, query, params = []) {
  try {
    const result = await db.prepare(query).bind(...params).run();
    return { success: true, changes: result.changes, lastRowId: result.lastRowId };
  } catch (error) {
    logError('Database run failed', error, { query });
    return { success: false, error: error.message };
  }
}

/**
 * Get a single row from D1
 * @param {D1Database} db - D1 database binding
 * @param {string} query - SQL query
 * @param {array} params - Query parameters
 * @returns {Promise<object>}
 */
export async function dbFirst(db, query, params = []) {
  try {
    const result = await db.prepare(query).bind(...params).first();
    return { success: true, data: result };
  } catch (error) {
    logError('Database first failed', error, { query });
    return { success: false, error: error.message, data: null };
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// KV HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Get a value from KV with JSON parsing
 * @param {KVNamespace} kv - KV namespace binding
 * @param {string} key - Key to get
 * @returns {Promise<object>}
 */
export async function kvGet(kv, key) {
  try {
    const value = await kv.get(key, 'json');
    return { success: true, data: value };
  } catch (error) {
    logError('KV get failed', error, { key });
    return { success: false, error: error.message, data: null };
  }
}

/**
 * Set a value in KV with JSON serialization
 * @param {KVNamespace} kv - KV namespace binding
 * @param {string} key - Key to set
 * @param {any} value - Value to store
 * @param {object} options - KV options (expirationTtl, etc.)
 * @returns {Promise<object>}
 */
export async function kvSet(kv, key, value, options = {}) {
  try {
    await kv.put(key, JSON.stringify(value), options);
    return { success: true };
  } catch (error) {
    logError('KV set failed', error, { key });
    return { success: false, error: error.message };
  }
}

/**
 * Delete a value from KV
 * @param {KVNamespace} kv - KV namespace binding
 * @param {string} key - Key to delete
 * @returns {Promise<object>}
 */
export async function kvDelete(kv, key) {
  try {
    await kv.delete(key);
    return { success: true };
  } catch (error) {
    logError('KV delete failed', error, { key });
    return { success: false, error: error.message };
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// ROUTING HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Extract subdomain from hostname
 * @param {string} hostname - Request hostname
 * @returns {string}
 */
export function getSubdomain(hostname) {
  const parts = hostname.split('.');

  // Handle *.noizy.ai subdomains
  if (hostname.endsWith('noizy.ai')) {
    if (parts.length >= 3 && parts[0] !== 'www') {
      return parts[0];
    }
    return 'portal';
  }

  // Handle workers.dev for testing
  if (hostname.includes('workers.dev')) {
    return 'portal';
  }

  return 'portal';
}

/**
 * Parse JSON body safely
 * @param {Request} request - Incoming request
 * @returns {Promise<object>}
 */
export async function parseJsonBody(request) {
  try {
    const body = await request.json();
    return { success: true, data: body };
  } catch (error) {
    return { success: false, error: 'Invalid JSON body', data: null };
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// COMMAND PARSING (for CODEMASTER)
// ═══════════════════════════════════════════════════════════════════════════════

const COMMANDS = {
  speed: {
    triggers: ['speed', 'fast', 'optimize', 'boost', 'turbo', 'accelerate', 'performance'],
    action: 'speed-boost',
    response: '🚀 Speed boost activated! 16 optimizations enabled.',
    description: 'Enable all speed optimizations',
  },
  purge: {
    triggers: ['purge', 'clear', 'flush', 'reset cache', 'fresh', 'clean'],
    action: 'purge-cache',
    response: '🧹 Cache purged! Fresh start.',
    description: 'Clear entire cache',
  },
  dns: {
    triggers: ['dns', 'records', 'domains', 'subdomains', 'show dns'],
    action: 'dns-list',
    response: '📋 Here are your DNS records:',
    description: 'List DNS records',
  },
  status: {
    triggers: ['status', 'health', 'check', "how is", "what's running", 'show me'],
    action: 'status',
    response: '📊 Current system status:',
    description: 'Check system health',
  },
  secure: {
    triggers: ['secure', 'ssl', 'https', 'security', 'protect', 'lock'],
    action: 'secure',
    response: '🔒 Security maximized!',
    description: 'Enable security features',
  },
  help: {
    triggers: ['help', 'commands', 'what can you', 'how do i', '?'],
    action: 'help',
    response: "💡 Here's what I can do:",
    description: 'Show available commands',
  },
};

/**
 * Parse a natural language command
 * @param {string} input - User input
 * @returns {object|null}
 */
export function parseCommand(input) {
  const validation = validateCommand(input);
  if (!validation.valid) return null;

  const lower = validation.command.toLowerCase();

  for (const [name, cmd] of Object.entries(COMMANDS)) {
    for (const trigger of cmd.triggers) {
      if (lower.includes(trigger)) {
        return { name, ...cmd };
      }
    }
  }

  return null;
}

/**
 * Get all available commands
 * @returns {object}
 */
export function getAvailableCommands() {
  return Object.entries(COMMANDS).map(([name, cmd]) => ({
    name,
    action: cmd.action,
    description: cmd.description,
    examples: cmd.triggers.slice(0, 2),
  }));
}

// ═══════════════════════════════════════════════════════════════════════════════
// UTILITY EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

export default {
  // Version & Constants
  VERSION,
  GALAXY,
  HTTP_STATUS,
  SERVICES,

  // Response helpers
  jsonResponse,
  htmlResponse,
  errorResponse,
  successResponse,
  healthResponse,

  // CORS
  getCorsHeaders,
  handleCors,

  // Validation
  validateEmail,
  sanitizeString,
  validateRequired,
  validateCommand,

  // Rate limiting
  checkRateLimit,
  getRateLimitHeaders,
  applyRateLimit,

  // Auth
  extractAuthToken,
  verifyAuth,

  // Logging
  createLog,
  logInfo,
  logWarn,
  logError,
  createRequestLogger,

  // Database
  dbQuery,
  dbRun,
  dbFirst,

  // KV
  kvGet,
  kvSet,
  kvDelete,

  // Routing
  getSubdomain,
  parseJsonBody,

  // Commands
  parseCommand,
  getAvailableCommands,
};

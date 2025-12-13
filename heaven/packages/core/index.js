/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   NOIZY.AI CORE — Shared Utilities & Helpers
 *   "Build Better. Build Smarter. Build Faster."
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

// ═══════════════════════════════════════════════════════════════════════════════
// RESPONSE HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

const HEADERS = {
  'X-Powered-By': 'HEAVEN by NOIZY.AI',
  'X-GORUNFREE': 'true',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-NOIZY-KEY'
};

export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...HEADERS,
      ...extraHeaders
    }
  });
}

export function html(content, status = 200, extraHeaders = {}) {
  return new Response(content, {
    status,
    headers: {
      'Content-Type': 'text/html;charset=UTF-8',
      ...HEADERS,
      ...extraHeaders
    }
  });
}

export function text(content, status = 200) {
  return new Response(content, {
    status,
    headers: { 'Content-Type': 'text/plain', ...HEADERS }
  });
}

export function redirect(url, status = 302) {
  return Response.redirect(url, status);
}

export function options() {
  return new Response(null, { status: 204, headers: HEADERS });
}

// ═══════════════════════════════════════════════════════════════════════════════
// ERROR HANDLING
// ═══════════════════════════════════════════════════════════════════════════════

export class APIError extends Error {
  constructor(message, status = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function errorResponse(error) {
  const status = error.status || 500;
  const code = error.code || 'INTERNAL_ERROR';

  return json({
    error: true,
    code,
    message: error.message || 'An unexpected error occurred',
    galaxy: 'NOIZY.AI',
    gorunfree: true
  }, status);
}

export function notFound(message = 'Resource not found') {
  return json({ error: true, code: 'NOT_FOUND', message }, 404);
}

export function badRequest(message = 'Invalid request') {
  return json({ error: true, code: 'BAD_REQUEST', message }, 400);
}

export function unauthorized(message = 'Authentication required') {
  return json({ error: true, code: 'UNAUTHORIZED', message }, 401);
}

export function forbidden(message = 'Access denied') {
  return json({ error: true, code: 'FORBIDDEN', message }, 403);
}

// ═══════════════════════════════════════════════════════════════════════════════
// REQUEST PARSING
// ═══════════════════════════════════════════════════════════════════════════════

export async function parseBody(request) {
  try {
    const contentType = request.headers.get('content-type') || '';

    if (contentType.includes('application/json')) {
      return await request.json();
    }

    if (contentType.includes('application/x-www-form-urlencoded')) {
      const text = await request.text();
      return Object.fromEntries(new URLSearchParams(text));
    }

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const data = {};
      for (const [key, value] of formData.entries()) {
        data[key] = value;
      }
      return data;
    }

    return await request.text();
  } catch (e) {
    throw new APIError('Failed to parse request body', 400, 'PARSE_ERROR');
  }
}

export function getQuery(url) {
  const params = {};
  url.searchParams.forEach((value, key) => {
    params[key] = value;
  });
  return params;
}

// ═══════════════════════════════════════════════════════════════════════════════
// ROUTING HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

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

export function matchRoute(path, pattern) {
  // Convert pattern to regex
  // Supports: /api/:id, /api/*, /api/:type/:id
  const regexPattern = pattern
    .replace(/\//g, '\\/')
    .replace(/\*/g, '.*')
    .replace(/:([^/]+)/g, '([^/]+)');

  const regex = new RegExp(`^${regexPattern}$`);
  const match = path.match(regex);

  if (!match) return null;

  // Extract params
  const paramNames = (pattern.match(/:([^/]+)/g) || []).map(p => p.slice(1));
  const params = {};
  paramNames.forEach((name, i) => {
    params[name] = match[i + 1];
  });

  return params;
}

export class Router {
  constructor() {
    this.routes = { GET: [], POST: [], PUT: [], DELETE: [], PATCH: [] };
    this.middleware = [];
  }

  use(handler) {
    this.middleware.push(handler);
    return this;
  }

  get(path, handler) { this.routes.GET.push({ path, handler }); return this; }
  post(path, handler) { this.routes.POST.push({ path, handler }); return this; }
  put(path, handler) { this.routes.PUT.push({ path, handler }); return this; }
  delete(path, handler) { this.routes.DELETE.push({ path, handler }); return this; }
  patch(path, handler) { this.routes.PATCH.push({ path, handler }); return this; }

  async handle(request, env, ctx) {
    if (request.method === 'OPTIONS') {
      return options();
    }

    const url = new URL(request.url);
    const method = request.method;
    const routes = this.routes[method] || [];

    // Run middleware
    for (const mw of this.middleware) {
      const result = await mw(request, env, ctx, url);
      if (result instanceof Response) return result;
    }

    // Find matching route
    for (const route of routes) {
      const params = matchRoute(url.pathname, route.path);
      if (params !== null) {
        try {
          return await route.handler(request, env, ctx, { url, params, query: getQuery(url) });
        } catch (error) {
          return errorResponse(error);
        }
      }
    }

    return notFound('Endpoint not found');
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// AUTHENTICATION
// ═══════════════════════════════════════════════════════════════════════════════

export function getApiKey(request, url) {
  // Check header first
  const headerKey = request.headers.get('X-NOIZY-KEY') || request.headers.get('Authorization');
  if (headerKey) {
    return headerKey.replace('Bearer ', '');
  }

  // Check query param
  return url.searchParams.get('key') || url.searchParams.get('api_key');
}

export function authMiddleware(secretKey) {
  return (request, env, ctx, url) => {
    const apiKey = getApiKey(request, url);
    const validKey = secretKey || env.ADMIN_SECRET;

    if (!validKey) {
      console.warn('Warning: ADMIN_SECRET not configured');
    }

    if (apiKey !== validKey) {
      return unauthorized('Invalid or missing API key');
    }

    return null; // Continue to next handler
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// DATABASE HELPERS (D1)
// ═══════════════════════════════════════════════════════════════════════════════

export async function dbQuery(db, sql, params = []) {
  try {
    const result = await db.prepare(sql).bind(...params).all();
    return result.results;
  } catch (error) {
    throw new APIError(`Database error: ${error.message}`, 500, 'DB_ERROR');
  }
}

export async function dbRun(db, sql, params = []) {
  try {
    const result = await db.prepare(sql).bind(...params).run();
    return result;
  } catch (error) {
    throw new APIError(`Database error: ${error.message}`, 500, 'DB_ERROR');
  }
}

export async function dbFirst(db, sql, params = []) {
  try {
    return await db.prepare(sql).bind(...params).first();
  } catch (error) {
    throw new APIError(`Database error: ${error.message}`, 500, 'DB_ERROR');
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// KV HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

export async function kvGet(kv, key, options = { type: 'json' }) {
  try {
    return await kv.get(key, options);
  } catch (error) {
    console.error('KV get error:', error);
    return null;
  }
}

export async function kvPut(kv, key, value, options = {}) {
  try {
    const data = typeof value === 'object' ? JSON.stringify(value) : value;
    await kv.put(key, data, options);
    return true;
  } catch (error) {
    console.error('KV put error:', error);
    return false;
  }
}

export async function kvDelete(kv, key) {
  try {
    await kv.delete(key);
    return true;
  } catch (error) {
    console.error('KV delete error:', error);
    return false;
  }
}

export async function kvList(kv, options = {}) {
  try {
    return await kv.list(options);
  } catch (error) {
    console.error('KV list error:', error);
    return { keys: [] };
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// VALIDATION
// ═══════════════════════════════════════════════════════════════════════════════

export const validate = {
  email(value) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(value);
  },

  required(value) {
    return value !== null && value !== undefined && value !== '';
  },

  minLength(value, min) {
    return typeof value === 'string' && value.length >= min;
  },

  maxLength(value, max) {
    return typeof value === 'string' && value.length <= max;
  },

  isNumber(value) {
    return !isNaN(Number(value));
  },

  inRange(value, min, max) {
    const num = Number(value);
    return !isNaN(num) && num >= min && num <= max;
  },

  isUUID(value) {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    return uuidRegex.test(value);
  },

  phone(value) {
    const phoneRegex = /^\+?[\d\s\-()]{10,}$/;
    return phoneRegex.test(value);
  }
};

export function validateFields(data, rules) {
  const errors = [];

  for (const [field, fieldRules] of Object.entries(rules)) {
    const value = data[field];

    for (const rule of fieldRules) {
      if (rule === 'required' && !validate.required(value)) {
        errors.push(`${field} is required`);
        break;
      }

      if (rule === 'email' && value && !validate.email(value)) {
        errors.push(`${field} must be a valid email`);
      }

      if (rule.startsWith('min:') && value) {
        const min = parseInt(rule.split(':')[1]);
        if (!validate.minLength(value, min)) {
          errors.push(`${field} must be at least ${min} characters`);
        }
      }

      if (rule.startsWith('max:') && value) {
        const max = parseInt(rule.split(':')[1]);
        if (!validate.maxLength(value, max)) {
          errors.push(`${field} must be at most ${max} characters`);
        }
      }
    }
  }

  return errors;
}

// ═══════════════════════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

export function generateId() {
  return crypto.randomUUID();
}

export function generateShortId(length = 8) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  const randomValues = new Uint8Array(length);
  crypto.getRandomValues(randomValues);
  for (let i = 0; i < length; i++) {
    result += chars[randomValues[i] % chars.length];
  }
  return result;
}

export function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

export function formatDate(date, format = 'iso') {
  const d = new Date(date);

  if (format === 'iso') return d.toISOString();
  if (format === 'date') return d.toISOString().split('T')[0];
  if (format === 'time') return d.toISOString().split('T')[1].split('.')[0];
  if (format === 'human') return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return d.toISOString();
}

export function debounce(fn, delay) {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

export function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
}

// ═══════════════════════════════════════════════════════════════════════════════
// CLOUDFLARE API HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

export class CloudflareAPI {
  constructor(apiToken, zoneId) {
    this.apiToken = apiToken;
    this.zoneId = zoneId;
    this.baseUrl = 'https://api.cloudflare.com/client/v4';
  }

  async request(endpoint, method = 'GET', body = null) {
    const options = {
      method,
      headers: {
        'Authorization': `Bearer ${this.apiToken}`,
        'Content-Type': 'application/json'
      }
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, options);
    return response.json();
  }

  async getZoneSettings() {
    return this.request(`/zones/${this.zoneId}/settings`);
  }

  async updateZoneSetting(settingId, value) {
    return this.request(`/zones/${this.zoneId}/settings/${settingId}`, 'PATCH', { value });
  }

  async purgeCache(purgeEverything = true) {
    return this.request(`/zones/${this.zoneId}/purge_cache`, 'POST', { purge_everything: purgeEverything });
  }

  async listDNSRecords() {
    return this.request(`/zones/${this.zoneId}/dns_records`);
  }

  async createDNSRecord(record) {
    return this.request(`/zones/${this.zoneId}/dns_records`, 'POST', record);
  }

  async deleteDNSRecord(recordId) {
    return this.request(`/zones/${this.zoneId}/dns_records/${recordId}`, 'DELETE');
  }

  async enableSpeedBoost() {
    const optimizations = [
      { id: 'minify', value: { js: 'on', css: 'on', html: 'on' } },
      { id: 'brotli', value: 'on' },
      { id: 'http3', value: 'on' },
      { id: 'early_hints', value: 'on' },
      { id: 'rocket_loader', value: 'on' },
      { id: 'automatic_https_rewrites', value: 'on' }
    ];

    const results = await Promise.all(
      optimizations.map(opt => this.updateZoneSetting(opt.id, opt.value))
    );

    return results;
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// LOGGING
// ═══════════════════════════════════════════════════════════════════════════════

export const log = {
  info: (msg, data = {}) => console.log(JSON.stringify({ level: 'info', msg, ...data, galaxy: 'NOIZY.AI' })),
  warn: (msg, data = {}) => console.warn(JSON.stringify({ level: 'warn', msg, ...data, galaxy: 'NOIZY.AI' })),
  error: (msg, data = {}) => console.error(JSON.stringify({ level: 'error', msg, ...data, galaxy: 'NOIZY.AI' })),
  debug: (msg, data = {}) => console.log(JSON.stringify({ level: 'debug', msg, ...data, galaxy: 'NOIZY.AI' }))
};

// ═══════════════════════════════════════════════════════════════════════════════
// RATE LIMITING (using KV)
// ═══════════════════════════════════════════════════════════════════════════════

export async function checkRateLimit(kv, key, limit = 60, windowSeconds = 60) {
  const now = Math.floor(Date.now() / 1000);
  const windowKey = `ratelimit:${key}:${Math.floor(now / windowSeconds)}`;

  const current = await kvGet(kv, windowKey) || 0;

  if (current >= limit) {
    return { allowed: false, remaining: 0, resetIn: windowSeconds - (now % windowSeconds) };
  }

  await kvPut(kv, windowKey, current + 1, { expirationTtl: windowSeconds * 2 });

  return { allowed: true, remaining: limit - current - 1, resetIn: windowSeconds - (now % windowSeconds) };
}

export function rateLimitMiddleware(kv, options = {}) {
  const { limit = 60, windowSeconds = 60, keyFn = (req) => req.headers.get('CF-Connecting-IP') } = options;

  return async (request, env, ctx, url) => {
    const key = keyFn(request);
    const result = await checkRateLimit(kv, key, limit, windowSeconds);

    if (!result.allowed) {
      return json({
        error: true,
        code: 'RATE_LIMITED',
        message: 'Too many requests',
        retryAfter: result.resetIn
      }, 429, { 'Retry-After': String(result.resetIn) });
    }

    return null;
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

export default {
  json,
  html,
  text,
  redirect,
  options,
  APIError,
  errorResponse,
  notFound,
  badRequest,
  unauthorized,
  forbidden,
  parseBody,
  getQuery,
  getSubdomain,
  matchRoute,
  Router,
  getApiKey,
  authMiddleware,
  dbQuery,
  dbRun,
  dbFirst,
  kvGet,
  kvPut,
  kvDelete,
  kvList,
  validate,
  validateFields,
  generateId,
  generateShortId,
  slugify,
  formatDate,
  debounce,
  hashString,
  CloudflareAPI,
  log,
  checkRateLimit,
  rateLimitMiddleware
};

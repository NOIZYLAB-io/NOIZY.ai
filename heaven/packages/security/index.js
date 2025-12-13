/**
 * ═══════════════════════════════════════════════════════════════════
 *
 *   NOIZY.AI SECURITY UTILITIES
 *   "Trust Nothing. Verify Everything. Protect Everyone."
 *
 *   Comprehensive security layer for the entire NOIZY.AI galaxy.
 *   Authentication, rate limiting, input validation, CORS.
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════
 */

// ═══════════════════════════════════════════════════════════════════
// CORS CONFIGURATION
// ═══════════════════════════════════════════════════════════════════

export const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-NOIZY-KEY, X-Request-ID',
  'Access-Control-Max-Age': '86400',
};

export const ALLOWED_ORIGINS = [
  'https://noizy.ai',
  'https://www.noizy.ai',
  'https://vox.noizy.ai',
  'https://codemaster.noizy.ai',
  'https://books.noizy.ai',
  'https://lab.noizy.ai',
  'https://admin.noizy.ai',
  'http://localhost:8787',
  'http://127.0.0.1:8787',
];

export function getCorsHeaders(request) {
  const origin = request.headers.get('Origin');
  const headers = { ...CORS_HEADERS };

  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Credentials'] = 'true';
  }

  return headers;
}

export function handleCorsPreFlight(request) {
  return new Response(null, {
    status: 204,
    headers: getCorsHeaders(request),
  });
}

// ═══════════════════════════════════════════════════════════════════
// SECURITY HEADERS
// ═══════════════════════════════════════════════════════════════════

export const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'geolocation=(), microphone=(self), camera=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https://*.noizy.ai",
};

export function addSecurityHeaders(response) {
  const newHeaders = new Headers(response.headers);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    newHeaders.set(key, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders,
  });
}

// ═══════════════════════════════════════════════════════════════════
// RATE LIMITING
// ═══════════════════════════════════════════════════════════════════

export class RateLimiter {
  constructor(kvNamespace, options = {}) {
    this.kv = kvNamespace;
    this.windowMs = options.windowMs || 60000; // 1 minute default
    this.maxRequests = options.maxRequests || 100;
    this.keyPrefix = options.keyPrefix || 'rl:';
  }

  async isAllowed(identifier) {
    if (!this.kv) return { allowed: true, remaining: this.maxRequests };

    const key = `${this.keyPrefix}${identifier}`;
    const now = Date.now();
    const windowStart = Math.floor(now / this.windowMs) * this.windowMs;
    const windowKey = `${key}:${windowStart}`;

    try {
      const current = await this.kv.get(windowKey) || '0';
      const count = parseInt(current, 10);

      if (count >= this.maxRequests) {
        return {
          allowed: false,
          remaining: 0,
          resetAt: windowStart + this.windowMs,
          retryAfter: Math.ceil((windowStart + this.windowMs - now) / 1000),
        };
      }

      await this.kv.put(windowKey, String(count + 1), {
        expirationTtl: Math.ceil(this.windowMs / 1000) + 60,
      });

      return {
        allowed: true,
        remaining: this.maxRequests - count - 1,
        resetAt: windowStart + this.windowMs,
      };
    } catch (error) {
      console.error('Rate limiter error:', error);
      return { allowed: true, remaining: this.maxRequests }; // Fail open
    }
  }

  getHeaders(result) {
    return {
      'X-RateLimit-Limit': String(this.maxRequests),
      'X-RateLimit-Remaining': String(result.remaining),
      'X-RateLimit-Reset': result.resetAt ? String(Math.ceil(result.resetAt / 1000)) : '',
    };
  }
}

// ═══════════════════════════════════════════════════════════════════
// INPUT VALIDATION
// ═══════════════════════════════════════════════════════════════════

export const validators = {
  email(value) {
    if (!value || typeof value !== 'string') return { valid: false, error: 'Email is required' };
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) return { valid: false, error: 'Invalid email format' };
    if (value.length > 254) return { valid: false, error: 'Email too long' };
    return { valid: true, value: value.toLowerCase().trim() };
  },

  name(value, options = {}) {
    const { minLength = 1, maxLength = 100, required = true } = options;
    if (!value || typeof value !== 'string') {
      return required ? { valid: false, error: 'Name is required' } : { valid: true, value: '' };
    }
    const cleaned = value.trim();
    if (cleaned.length < minLength) return { valid: false, error: `Name must be at least ${minLength} characters` };
    if (cleaned.length > maxLength) return { valid: false, error: `Name must be at most ${maxLength} characters` };
    return { valid: true, value: cleaned };
  },

  url(value) {
    if (!value || typeof value !== 'string') return { valid: false, error: 'URL is required' };
    try {
      const url = new URL(value);
      if (!['http:', 'https:'].includes(url.protocol)) {
        return { valid: false, error: 'URL must use HTTP or HTTPS' };
      }
      return { valid: true, value: url.href };
    } catch {
      return { valid: false, error: 'Invalid URL format' };
    }
  },

  phone(value) {
    if (!value || typeof value !== 'string') return { valid: false, error: 'Phone is required' };
    const cleaned = value.replace(/[\s\-\(\)\.]/g, '');
    if (!/^\+?[0-9]{10,15}$/.test(cleaned)) {
      return { valid: false, error: 'Invalid phone number format' };
    }
    return { valid: true, value: cleaned };
  },

  text(value, options = {}) {
    const { minLength = 0, maxLength = 10000, required = false } = options;
    if (!value || typeof value !== 'string') {
      return required ? { valid: false, error: 'Text is required' } : { valid: true, value: '' };
    }
    const cleaned = value.trim();
    if (required && cleaned.length < minLength) {
      return { valid: false, error: `Text must be at least ${minLength} characters` };
    }
    if (cleaned.length > maxLength) {
      return { valid: false, error: `Text must be at most ${maxLength} characters` };
    }
    return { valid: true, value: cleaned };
  },

  uuid(value) {
    if (!value || typeof value !== 'string') return { valid: false, error: 'UUID is required' };
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(value)) return { valid: false, error: 'Invalid UUID format' };
    return { valid: true, value: value.toLowerCase() };
  },

  positiveInteger(value) {
    const num = parseInt(value, 10);
    if (isNaN(num) || num < 1) return { valid: false, error: 'Must be a positive integer' };
    return { valid: true, value: num };
  },

  price(value) {
    const num = parseFloat(value);
    if (isNaN(num) || num < 0) return { valid: false, error: 'Invalid price' };
    return { valid: true, value: Math.round(num * 100) / 100 }; // Round to 2 decimals
  },
};

export function validateObject(data, schema) {
  const errors = {};
  const validated = {};

  for (const [field, rules] of Object.entries(schema)) {
    const value = data[field];
    const validatorName = rules.type || 'text';
    const validator = validators[validatorName];

    if (!validator) {
      errors[field] = `Unknown validator: ${validatorName}`;
      continue;
    }

    const result = validator(value, rules.options || {});
    if (!result.valid) {
      errors[field] = result.error;
    } else {
      validated[field] = result.value;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: validated,
  };
}

// ═══════════════════════════════════════════════════════════════════
// INPUT SANITIZATION
// ═══════════════════════════════════════════════════════════════════

export function sanitizeHtml(input) {
  if (!input || typeof input !== 'string') return '';
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

export function sanitizeForSql(input) {
  if (!input || typeof input !== 'string') return '';
  return input.replace(/['";\\]/g, '');
}

// ═══════════════════════════════════════════════════════════════════
// AUTHENTICATION
// ═══════════════════════════════════════════════════════════════════

export async function verifyApiKey(request, env) {
  const headerKey = request.headers.get('X-NOIZY-KEY');
  const url = new URL(request.url);
  const queryKey = url.searchParams.get('key');
  const authHeader = request.headers.get('Authorization');

  let providedKey = headerKey || queryKey;

  if (!providedKey && authHeader?.startsWith('Bearer ')) {
    providedKey = authHeader.slice(7);
  }

  if (!providedKey) {
    return { valid: false, error: 'API key required', status: 401 };
  }

  const validKey = env.ADMIN_API_KEY || env.API_KEY;
  if (!validKey) {
    return { valid: false, error: 'Server configuration error', status: 500 };
  }

  // Constant-time comparison to prevent timing attacks
  if (!constantTimeCompare(providedKey, validKey)) {
    return { valid: false, error: 'Invalid API key', status: 403 };
  }

  return { valid: true };
}

function constantTimeCompare(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (a.length !== b.length) return false;

  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

// ═══════════════════════════════════════════════════════════════════
// JWT UTILITIES (Simple implementation for edge workers)
// ═══════════════════════════════════════════════════════════════════

export async function createJWT(payload, secret, expiresIn = 3600) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);

  const claims = {
    ...payload,
    iat: now,
    exp: now + expiresIn,
    iss: 'noizy.ai',
  };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(claims));
  const signature = await hmacSha256(`${encodedHeader}.${encodedPayload}`, secret);

  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

export async function verifyJWT(token, secret) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return { valid: false, error: 'Invalid token format' };

    const [encodedHeader, encodedPayload, signature] = parts;
    const expectedSignature = await hmacSha256(`${encodedHeader}.${encodedPayload}`, secret);

    if (!constantTimeCompare(signature, expectedSignature)) {
      return { valid: false, error: 'Invalid signature' };
    }

    const payload = JSON.parse(base64UrlDecode(encodedPayload));
    const now = Math.floor(Date.now() / 1000);

    if (payload.exp && payload.exp < now) {
      return { valid: false, error: 'Token expired' };
    }

    return { valid: true, payload };
  } catch (error) {
    return { valid: false, error: 'Token verification failed' };
  }
}

function base64UrlEncode(str) {
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str) {
  const padded = str + '==='.slice(0, (4 - str.length % 4) % 4);
  return atob(padded.replace(/-/g, '+').replace(/_/g, '/'));
}

async function hmacSha256(message, secret) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return base64UrlEncode(String.fromCharCode(...new Uint8Array(signature)));
}

// ═══════════════════════════════════════════════════════════════════
// REQUEST UTILITIES
// ═══════════════════════════════════════════════════════════════════

export function getClientIP(request) {
  return request.headers.get('CF-Connecting-IP') ||
         request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
         request.headers.get('X-Real-IP') ||
         '0.0.0.0';
}

export function generateRequestId() {
  return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 11)}`;
}

export function parseJsonBody(request) {
  return request.json().catch(() => ({}));
}

// ═══════════════════════════════════════════════════════════════════
// EXPORT ALL
// ═══════════════════════════════════════════════════════════════════

export default {
  CORS_HEADERS,
  SECURITY_HEADERS,
  ALLOWED_ORIGINS,
  getCorsHeaders,
  handleCorsPreFlight,
  addSecurityHeaders,
  RateLimiter,
  validators,
  validateObject,
  sanitizeHtml,
  sanitizeForSql,
  verifyApiKey,
  createJWT,
  verifyJWT,
  getClientIP,
  generateRequestId,
  parseJsonBody,
};

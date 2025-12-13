/**
 * ═══════════════════════════════════════════════════════════════════
 *
 *   NOIZY.AI RESPONSE UTILITIES
 *   "Speak Clearly. Respond Consistently."
 *
 *   Standardized HTTP responses for the entire NOIZY.AI galaxy.
 *   JSON, HTML, errors, redirects, and streaming.
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════
 */

import { getCorsHeaders, SECURITY_HEADERS } from '../security/index.js';

// ═══════════════════════════════════════════════════════════════════
// BASE HEADERS
// ═══════════════════════════════════════════════════════════════════

const BASE_HEADERS = {
  'X-Powered-By': 'HEAVEN by NOIZY.AI',
  'X-GORUNFREE': 'true',
};

// ═══════════════════════════════════════════════════════════════════
// JSON RESPONSES
// ═══════════════════════════════════════════════════════════════════

export function json(data, options = {}) {
  const { status = 200, headers = {}, request = null, pretty = true } = options;

  const responseHeaders = {
    'Content-Type': 'application/json; charset=utf-8',
    ...BASE_HEADERS,
    ...(request ? getCorsHeaders(request) : {}),
    ...headers,
  };

  const body = pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data);

  return new Response(body, {
    status,
    headers: responseHeaders,
  });
}

export function success(data, message = 'Success', options = {}) {
  return json({
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
  }, options);
}

export function error(message, code = 'ERROR', options = {}) {
  const { status = 400, details = null, request = null } = options;

  return json({
    success: false,
    error: {
      code,
      message,
      ...(details && { details }),
    },
    timestamp: new Date().toISOString(),
  }, { status, request });
}

// ═══════════════════════════════════════════════════════════════════
// ERROR RESPONSES (HTTP Status Codes)
// ═══════════════════════════════════════════════════════════════════

export function badRequest(message = 'Bad request', details = null, request = null) {
  return error(message, 'BAD_REQUEST', { status: 400, details, request });
}

export function unauthorized(message = 'Unauthorized', request = null) {
  return error(message, 'UNAUTHORIZED', { status: 401, request });
}

export function forbidden(message = 'Forbidden', request = null) {
  return error(message, 'FORBIDDEN', { status: 403, request });
}

export function notFound(message = 'Not found', request = null) {
  return error(message, 'NOT_FOUND', { status: 404, request });
}

export function methodNotAllowed(allowed = ['GET'], request = null) {
  const response = error('Method not allowed', 'METHOD_NOT_ALLOWED', { status: 405, request });
  response.headers.set('Allow', allowed.join(', '));
  return response;
}

export function conflict(message = 'Conflict', request = null) {
  return error(message, 'CONFLICT', { status: 409, request });
}

export function tooManyRequests(retryAfter = 60, request = null) {
  const response = error('Too many requests', 'RATE_LIMITED', { status: 429, request });
  response.headers.set('Retry-After', String(retryAfter));
  return response;
}

export function serverError(message = 'Internal server error', request = null) {
  return error(message, 'SERVER_ERROR', { status: 500, request });
}

export function serviceUnavailable(message = 'Service temporarily unavailable', retryAfter = 300, request = null) {
  const response = error(message, 'SERVICE_UNAVAILABLE', { status: 503, request });
  response.headers.set('Retry-After', String(retryAfter));
  return response;
}

// ═══════════════════════════════════════════════════════════════════
// HTML RESPONSES
// ═══════════════════════════════════════════════════════════════════

export function html(content, options = {}) {
  const { status = 200, headers = {} } = options;

  return new Response(content, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      ...BASE_HEADERS,
      ...SECURITY_HEADERS,
      ...headers,
    },
  });
}

export function htmlPage(title, body, options = {}) {
  const { styles = '', scripts = '', meta = {} } = options;

  const content = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} — NOIZY.AI</title>
  ${meta.description ? `<meta name="description" content="${meta.description}">` : ''}
  ${meta.ogImage ? `<meta property="og:image" content="${meta.ogImage}">` : ''}
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    :root {
      --bg: #050510;
      --text: #fff;
      --accent: #00ff88;
      --error: #ff3366;
      --warning: #ffaa00;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      min-height: 100vh;
      line-height: 1.6;
    }
    ${styles}
  </style>
</head>
<body>
  ${body}
  ${scripts ? `<script>${scripts}</script>` : ''}
</body>
</html>`;

  return html(content, options);
}

// ═══════════════════════════════════════════════════════════════════
// ERROR PAGES (Pretty HTML Error Pages)
// ═══════════════════════════════════════════════════════════════════

export function errorPage(statusCode, title, message) {
  const styles = `
    .error-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      text-align: center;
      padding: 2rem;
    }
    .error-code {
      font-size: 8rem;
      font-weight: 900;
      background: linear-gradient(135deg, #ff3366, #ff6b6b);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      line-height: 1;
    }
    .error-title {
      font-size: 2rem;
      margin: 1rem 0;
      opacity: 0.9;
    }
    .error-message {
      font-size: 1.1rem;
      opacity: 0.7;
      max-width: 500px;
      margin-bottom: 2rem;
    }
    .error-link {
      display: inline-block;
      padding: 1rem 2rem;
      background: linear-gradient(135deg, #00ff88, #00cc6a);
      color: #000;
      text-decoration: none;
      border-radius: 50px;
      font-weight: 600;
      transition: transform 0.3s;
    }
    .error-link:hover { transform: translateY(-3px); }
  `;

  const body = `
    <div class="error-container">
      <div class="error-code">${statusCode}</div>
      <h1 class="error-title">${title}</h1>
      <p class="error-message">${message}</p>
      <a href="https://noizy.ai" class="error-link">Return Home</a>
    </div>
  `;

  return htmlPage(`${statusCode} - ${title}`, body, { styles, status: statusCode });
}

export function notFoundPage() {
  return errorPage(404, 'Page Not Found', 'The page you\'re looking for doesn\'t exist or has been moved.');
}

export function serverErrorPage() {
  return errorPage(500, 'Something Went Wrong', 'We\'re working on fixing this. Please try again later.');
}

export function maintenancePage(message = 'We\'ll be back shortly.') {
  return errorPage(503, 'Under Maintenance', message);
}

// ═══════════════════════════════════════════════════════════════════
// REDIRECTS
// ═══════════════════════════════════════════════════════════════════

export function redirect(url, permanent = false) {
  return new Response(null, {
    status: permanent ? 301 : 302,
    headers: {
      'Location': url,
      ...BASE_HEADERS,
    },
  });
}

export function permanentRedirect(url) {
  return redirect(url, true);
}

// ═══════════════════════════════════════════════════════════════════
// STREAMING RESPONSES
// ═══════════════════════════════════════════════════════════════════

export function stream(readableStream, options = {}) {
  const { contentType = 'application/octet-stream', headers = {} } = options;

  return new Response(readableStream, {
    headers: {
      'Content-Type': contentType,
      'Transfer-Encoding': 'chunked',
      ...BASE_HEADERS,
      ...headers,
    },
  });
}

export function serverSentEvents(readableStream) {
  return new Response(readableStream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      ...BASE_HEADERS,
    },
  });
}

// ═══════════════════════════════════════════════════════════════════
// SPECIAL RESPONSES
// ═══════════════════════════════════════════════════════════════════

export function noContent() {
  return new Response(null, { status: 204, headers: BASE_HEADERS });
}

export function options(allowedMethods = ['GET', 'POST', 'OPTIONS']) {
  return new Response(null, {
    status: 204,
    headers: {
      'Allow': allowedMethods.join(', '),
      ...BASE_HEADERS,
    },
  });
}

export function healthCheck(service, extra = {}) {
  return json({
    status: 'healthy',
    service,
    galaxy: 'NOIZY.AI',
    timestamp: new Date().toISOString(),
    uptime: process.uptime?.() || 'N/A',
    ...extra,
  });
}

// ═══════════════════════════════════════════════════════════════════
// CACHE CONTROL
// ═══════════════════════════════════════════════════════════════════

export function withCache(response, maxAge = 3600, options = {}) {
  const { staleWhileRevalidate = 60, isPrivate = false } = options;

  const cacheControl = [
    isPrivate ? 'private' : 'public',
    `max-age=${maxAge}`,
    staleWhileRevalidate ? `stale-while-revalidate=${staleWhileRevalidate}` : '',
  ].filter(Boolean).join(', ');

  response.headers.set('Cache-Control', cacheControl);
  return response;
}

export function noCache(response) {
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  response.headers.set('Pragma', 'no-cache');
  return response;
}

// ═══════════════════════════════════════════════════════════════════
// VALIDATION ERROR FORMATTER
// ═══════════════════════════════════════════════════════════════════

export function validationError(errors, request = null) {
  return json({
    success: false,
    error: {
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
      fields: errors,
    },
    timestamp: new Date().toISOString(),
  }, { status: 422, request });
}

// ═══════════════════════════════════════════════════════════════════
// EXPORT ALL
// ═══════════════════════════════════════════════════════════════════

export default {
  json,
  success,
  error,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  methodNotAllowed,
  conflict,
  tooManyRequests,
  serverError,
  serviceUnavailable,
  html,
  htmlPage,
  errorPage,
  notFoundPage,
  serverErrorPage,
  maintenancePage,
  redirect,
  permanentRedirect,
  stream,
  serverSentEvents,
  noContent,
  options,
  healthCheck,
  withCache,
  noCache,
  validationError,
};

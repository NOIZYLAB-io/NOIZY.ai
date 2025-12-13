/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   NOIZY.AI TYPE DEFINITIONS
 *   "Type Safety for the Galaxy"
 *
 *   TypeScript definitions for the NOIZY.AI core package.
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

// ═══════════════════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════

export declare const VERSION: string;
export declare const GALAXY: string;

export declare const HTTP_STATUS: {
  OK: 200;
  CREATED: 201;
  NO_CONTENT: 204;
  BAD_REQUEST: 400;
  UNAUTHORIZED: 401;
  FORBIDDEN: 403;
  NOT_FOUND: 404;
  METHOD_NOT_ALLOWED: 405;
  TOO_MANY_REQUESTS: 429;
  INTERNAL_ERROR: 500;
  SERVICE_UNAVAILABLE: 503;
};

export interface Service {
  name: string;
  color: string;
  icon: string;
}

export declare const SERVICES: {
  PORTAL: Service;
  VOX: Service;
  CODEMASTER: Service;
  BOOKS: Service;
  LAB: Service;
  ADMIN: Service;
};

// ═══════════════════════════════════════════════════════════════════════════════
// RESPONSE HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

export interface ResponseOptions {
  service?: string;
  cors?: boolean;
  cache?: string;
  origin?: string;
  headers?: Record<string, string>;
}

export declare function jsonResponse(
  data: unknown,
  status?: number,
  options?: ResponseOptions
): Response;

export declare function htmlResponse(
  content: string,
  status?: number,
  options?: ResponseOptions
): Response;

export declare function errorResponse(
  message: string,
  status?: number,
  details?: Record<string, unknown>
): Response;

export declare function successResponse(
  message: string,
  data?: Record<string, unknown>
): Response;

export declare function healthResponse(
  service: string,
  extra?: Record<string, unknown>
): Response;

// ═══════════════════════════════════════════════════════════════════════════════
// CORS
// ═══════════════════════════════════════════════════════════════════════════════

export declare function getCorsHeaders(origin?: string): Record<string, string>;

export declare function handleCors(request: Request): Response | null;

// ═══════════════════════════════════════════════════════════════════════════════
// VALIDATION
// ═══════════════════════════════════════════════════════════════════════════════

export interface EmailValidation {
  valid: boolean;
  email: string | null;
  error: string | null;
}

export declare function validateEmail(email: string | null | undefined): EmailValidation;

export declare function sanitizeString(input: string | null | undefined): string;

export interface RequiredValidation {
  valid: boolean;
  missing: string[];
}

export declare function validateRequired(
  data: Record<string, unknown>,
  required: string[]
): RequiredValidation;

export interface CommandValidation {
  valid: boolean;
  command?: string;
  error?: string;
}

export declare function validateCommand(command: string | null | undefined): CommandValidation;

// ═══════════════════════════════════════════════════════════════════════════════
// RATE LIMITING
// ═══════════════════════════════════════════════════════════════════════════════

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

export declare function checkRateLimit(
  key: string,
  maxRequests?: number,
  windowMs?: number
): RateLimitResult;

export declare function getRateLimitHeaders(rateLimit: RateLimitResult): Record<string, string>;

export interface RateLimitOptions {
  maxRequests?: number;
  windowMs?: number;
}

export declare function applyRateLimit(
  request: Request,
  options?: RateLimitOptions
): Response | null;

// ═══════════════════════════════════════════════════════════════════════════════
// AUTHENTICATION
// ═══════════════════════════════════════════════════════════════════════════════

export declare function extractAuthToken(request: Request, url: URL): string | null;

export interface AuthResult {
  authenticated: boolean;
  error: Response | null;
}

export declare function verifyAuth(
  request: Request,
  url: URL,
  env: { ADMIN_SECRET?: string }
): AuthResult;

// ═══════════════════════════════════════════════════════════════════════════════
// LOGGING
// ═══════════════════════════════════════════════════════════════════════════════

export interface LogEntry {
  timestamp: string;
  level: 'info' | 'warn' | 'error';
  message: string;
  galaxy: string;
  version: string;
  [key: string]: unknown;
}

export declare function createLog(
  level: 'info' | 'warn' | 'error',
  message: string,
  meta?: Record<string, unknown>
): LogEntry;

export declare function logInfo(message: string, meta?: Record<string, unknown>): void;

export declare function logWarn(message: string, meta?: Record<string, unknown>): void;

export declare function logError(
  message: string,
  error?: Error | null,
  meta?: Record<string, unknown>
): void;

export declare function createRequestLogger(
  service: string
): (request: Request, url: URL, startTime: number) => void;

// ═══════════════════════════════════════════════════════════════════════════════
// DATABASE
// ═══════════════════════════════════════════════════════════════════════════════

export interface D1Result<T = unknown> {
  success: boolean;
  data?: T | T[] | null;
  meta?: Record<string, unknown>;
  changes?: number;
  lastRowId?: number;
  error?: string;
}

export declare function dbQuery<T = unknown>(
  db: D1Database,
  query: string,
  params?: unknown[]
): Promise<D1Result<T>>;

export declare function dbRun(
  db: D1Database,
  query: string,
  params?: unknown[]
): Promise<D1Result>;

export declare function dbFirst<T = unknown>(
  db: D1Database,
  query: string,
  params?: unknown[]
): Promise<D1Result<T>>;

// ═══════════════════════════════════════════════════════════════════════════════
// KV
// ═══════════════════════════════════════════════════════════════════════════════

export interface KVResult<T = unknown> {
  success: boolean;
  data?: T | null;
  error?: string;
}

export declare function kvGet<T = unknown>(
  kv: KVNamespace,
  key: string
): Promise<KVResult<T>>;

export declare function kvSet(
  kv: KVNamespace,
  key: string,
  value: unknown,
  options?: { expirationTtl?: number }
): Promise<KVResult>;

export declare function kvDelete(kv: KVNamespace, key: string): Promise<KVResult>;

// ═══════════════════════════════════════════════════════════════════════════════
// ROUTING
// ═══════════════════════════════════════════════════════════════════════════════

export declare function getSubdomain(hostname: string): string;

export interface JsonBodyResult<T = unknown> {
  success: boolean;
  data: T | null;
  error?: string;
}

export declare function parseJsonBody<T = unknown>(request: Request): Promise<JsonBodyResult<T>>;

// ═══════════════════════════════════════════════════════════════════════════════
// COMMANDS
// ═══════════════════════════════════════════════════════════════════════════════

export interface Command {
  name: string;
  action: string;
  response: string;
  description: string;
  triggers: string[];
}

export interface ParsedCommand extends Command {
  name: string;
  action: string;
  response: string;
  description: string;
}

export declare function parseCommand(input: string): ParsedCommand | null;

export interface CommandInfo {
  name: string;
  action: string;
  description: string;
  examples: string[];
}

export declare function getAvailableCommands(): CommandInfo[];

// ═══════════════════════════════════════════════════════════════════════════════
// CLOUDFLARE WORKERS TYPES
// ═══════════════════════════════════════════════════════════════════════════════

declare global {
  interface D1Database {
    prepare(query: string): D1PreparedStatement;
  }

  interface D1PreparedStatement {
    bind(...values: unknown[]): D1PreparedStatement;
    all<T = unknown>(): Promise<D1Result<T>>;
    first<T = unknown>(column?: string): Promise<T | null>;
    run(): Promise<D1Result>;
  }

  interface KVNamespace {
    get(key: string, options?: { type: 'json' | 'text' }): Promise<unknown>;
    put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
    delete(key: string): Promise<void>;
  }

  interface ExecutionContext {
    waitUntil(promise: Promise<unknown>): void;
    passThroughOnException(): void;
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// ENVIRONMENT BINDINGS
// ═══════════════════════════════════════════════════════════════════════════════

export interface Env {
  // Databases
  DB_REPAIRS: D1Database;
  DB_AQUARIUM: D1Database;
  DB_MEMORY: D1Database;

  // KV Namespaces
  KV_SIGNUPS: KVNamespace;
  KV_ROYALTIES: KVNamespace;
  KV_GUILD: KVNamespace;
  KV_SESSIONS: KVNamespace;
  KV_SUBMISSIONS: KVNamespace;
  KV_CACHE: KVNamespace;

  // Environment Variables
  ENVIRONMENT: string;
  GALAXY: string;
  GORUNFREE: string;
  VERSION: string;
  LOG_LEVEL: string;
  RATE_LIMIT_REQUESTS: string;
  RATE_LIMIT_WINDOW_MS: string;

  // Secrets
  ADMIN_SECRET: string;
  CF_API_TOKEN: string;
  ZONE_ID: string;
}

// ═══════════════════════════════════════════════════════════════════════════════
// DEFAULT EXPORT
// ═══════════════════════════════════════════════════════════════════════════════

declare const core: {
  VERSION: string;
  GALAXY: string;
  HTTP_STATUS: typeof HTTP_STATUS;
  SERVICES: typeof SERVICES;
  jsonResponse: typeof jsonResponse;
  htmlResponse: typeof htmlResponse;
  errorResponse: typeof errorResponse;
  successResponse: typeof successResponse;
  healthResponse: typeof healthResponse;
  getCorsHeaders: typeof getCorsHeaders;
  handleCors: typeof handleCors;
  validateEmail: typeof validateEmail;
  sanitizeString: typeof sanitizeString;
  validateRequired: typeof validateRequired;
  validateCommand: typeof validateCommand;
  checkRateLimit: typeof checkRateLimit;
  getRateLimitHeaders: typeof getRateLimitHeaders;
  applyRateLimit: typeof applyRateLimit;
  extractAuthToken: typeof extractAuthToken;
  verifyAuth: typeof verifyAuth;
  createLog: typeof createLog;
  logInfo: typeof logInfo;
  logWarn: typeof logWarn;
  logError: typeof logError;
  createRequestLogger: typeof createRequestLogger;
  dbQuery: typeof dbQuery;
  dbRun: typeof dbRun;
  dbFirst: typeof dbFirst;
  kvGet: typeof kvGet;
  kvSet: typeof kvSet;
  kvDelete: typeof kvDelete;
  getSubdomain: typeof getSubdomain;
  parseJsonBody: typeof parseJsonBody;
  parseCommand: typeof parseCommand;
  getAvailableCommands: typeof getAvailableCommands;
};

export default core;

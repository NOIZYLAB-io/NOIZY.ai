/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   NOIZY.AI CORE TESTS
 *   "Trust, But Verify"
 *
 *   Comprehensive test suite for the NOIZY.AI shared utilities.
 *   Run with: npm test
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  // Response helpers
  jsonResponse,
  htmlResponse,
  errorResponse,
  successResponse,
  healthResponse,

  // Validation
  validateEmail,
  sanitizeString,
  validateRequired,
  validateCommand,

  // Rate limiting
  checkRateLimit,

  // Commands
  parseCommand,
  getAvailableCommands,

  // Routing
  getSubdomain,

  // Constants
  VERSION,
  GALAXY,
  HTTP_STATUS,
  SERVICES,
} from '../packages/core/index.js';

// ═══════════════════════════════════════════════════════════════════════════════
// CONSTANTS TESTS
// ═══════════════════════════════════════════════════════════════════════════════

describe('Constants', () => {
  it('should have correct version', () => {
    expect(VERSION).toBe('2.0.0');
  });

  it('should have correct galaxy name', () => {
    expect(GALAXY).toBe('NOIZY.AI');
  });

  it('should have all HTTP status codes', () => {
    expect(HTTP_STATUS.OK).toBe(200);
    expect(HTTP_STATUS.BAD_REQUEST).toBe(400);
    expect(HTTP_STATUS.UNAUTHORIZED).toBe(401);
    expect(HTTP_STATUS.NOT_FOUND).toBe(404);
    expect(HTTP_STATUS.TOO_MANY_REQUESTS).toBe(429);
    expect(HTTP_STATUS.INTERNAL_ERROR).toBe(500);
  });

  it('should have all services defined', () => {
    expect(SERVICES.PORTAL).toBeDefined();
    expect(SERVICES.VOX).toBeDefined();
    expect(SERVICES.CODEMASTER).toBeDefined();
    expect(SERVICES.BOOKS).toBeDefined();
    expect(SERVICES.LAB).toBeDefined();
    expect(SERVICES.ADMIN).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// RESPONSE HELPER TESTS
// ═══════════════════════════════════════════════════════════════════════════════

describe('Response Helpers', () => {
  describe('jsonResponse', () => {
    it('should create a JSON response with correct headers', async () => {
      const data = { message: 'Hello, NOIZY!' };
      const response = jsonResponse(data);

      expect(response.status).toBe(200);
      expect(response.headers.get('Content-Type')).toContain('application/json');
      expect(response.headers.get('X-GORUNFREE')).toBe('true');

      const body = await response.json();
      expect(body.message).toBe('Hello, NOIZY!');
    });

    it('should support custom status codes', () => {
      const response = jsonResponse({ error: 'Not found' }, 404);
      expect(response.status).toBe(404);
    });

    it('should include CORS headers by default', () => {
      const response = jsonResponse({ test: true });
      expect(response.headers.get('Access-Control-Allow-Methods')).toBeDefined();
    });
  });

  describe('htmlResponse', () => {
    it('should create an HTML response with security headers', () => {
      const response = htmlResponse('<html><body>Test</body></html>');

      expect(response.status).toBe(200);
      expect(response.headers.get('Content-Type')).toContain('text/html');
      expect(response.headers.get('X-Frame-Options')).toBe('DENY');
      expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    });
  });

  describe('errorResponse', () => {
    it('should create a standardized error response', async () => {
      const response = errorResponse('Something went wrong', 500);

      expect(response.status).toBe(500);

      const body = await response.json();
      expect(body.error).toBe(true);
      expect(body.message).toBe('Something went wrong');
      expect(body.timestamp).toBeDefined();
    });
  });

  describe('successResponse', () => {
    it('should create a success response', async () => {
      const response = successResponse('Operation completed', { id: 123 });

      const body = await response.json();
      expect(body.success).toBe(true);
      expect(body.message).toBe('Operation completed');
      expect(body.id).toBe(123);
    });
  });

  describe('healthResponse', () => {
    it('should create a health check response', async () => {
      const response = healthResponse('NOIZYVOX');

      const body = await response.json();
      expect(body.galaxy).toBe('NOIZY.AI');
      expect(body.service).toBe('NOIZYVOX');
      expect(body.status).toBe('operational');
      expect(body.gorunfree).toBe(true);
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// VALIDATION TESTS
// ═══════════════════════════════════════════════════════════════════════════════

describe('Validation', () => {
  describe('validateEmail', () => {
    it('should validate correct email addresses', () => {
      expect(validateEmail('test@example.com').valid).toBe(true);
      expect(validateEmail('user.name@domain.co.uk').valid).toBe(true);
      expect(validateEmail('USER@DOMAIN.COM').valid).toBe(true);
    });

    it('should lowercase email addresses', () => {
      const result = validateEmail('TEST@EXAMPLE.COM');
      expect(result.email).toBe('test@example.com');
    });

    it('should reject invalid email addresses', () => {
      expect(validateEmail('notanemail').valid).toBe(false);
      expect(validateEmail('@missing.com').valid).toBe(false);
      expect(validateEmail('missing@').valid).toBe(false);
      expect(validateEmail('').valid).toBe(false);
      expect(validateEmail(null).valid).toBe(false);
    });

    it('should reject overly long emails', () => {
      const longEmail = 'a'.repeat(300) + '@example.com';
      expect(validateEmail(longEmail).valid).toBe(false);
    });
  });

  describe('sanitizeString', () => {
    it('should escape HTML special characters', () => {
      expect(sanitizeString('<script>alert("xss")</script>')).toBe(
        '&lt;script&gt;alert(&quot;xss&quot;)&lt;&#x2F;script&gt;'
      );
    });

    it('should handle null and undefined', () => {
      expect(sanitizeString(null)).toBe('');
      expect(sanitizeString(undefined)).toBe('');
    });

    it('should trim whitespace', () => {
      expect(sanitizeString('  hello  ')).toBe('hello');
    });
  });

  describe('validateRequired', () => {
    it('should pass when all required fields are present', () => {
      const data = { name: 'John', email: 'john@example.com' };
      const result = validateRequired(data, ['name', 'email']);

      expect(result.valid).toBe(true);
      expect(result.missing).toHaveLength(0);
    });

    it('should fail when required fields are missing', () => {
      const data = { name: 'John' };
      const result = validateRequired(data, ['name', 'email', 'phone']);

      expect(result.valid).toBe(false);
      expect(result.missing).toContain('email');
      expect(result.missing).toContain('phone');
    });

    it('should consider empty strings as missing', () => {
      const data = { name: '', email: 'test@example.com' };
      const result = validateRequired(data, ['name', 'email']);

      expect(result.valid).toBe(false);
      expect(result.missing).toContain('name');
    });
  });

  describe('validateCommand', () => {
    it('should validate normal commands', () => {
      expect(validateCommand('speed boost my site').valid).toBe(true);
      expect(validateCommand('purge cache').valid).toBe(true);
    });

    it('should reject empty commands', () => {
      expect(validateCommand('').valid).toBe(false);
      expect(validateCommand(null).valid).toBe(false);
      expect(validateCommand('a').valid).toBe(false);
    });

    it('should reject dangerous patterns', () => {
      expect(validateCommand('<script>').valid).toBe(false);
      expect(validateCommand('${injection}').valid).toBe(false);
      expect(validateCommand('javascript:alert(1)').valid).toBe(false);
    });

    it('should reject overly long commands', () => {
      expect(validateCommand('a'.repeat(600)).valid).toBe(false);
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// RATE LIMITING TESTS
// ═══════════════════════════════════════════════════════════════════════════════

describe('Rate Limiting', () => {
  describe('checkRateLimit', () => {
    it('should allow requests under the limit', () => {
      const key = `test-${Date.now()}`;
      const result = checkRateLimit(key, 10, 60000);

      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(9);
    });

    it('should block requests over the limit', () => {
      const key = `test-block-${Date.now()}`;

      // Use up all requests
      for (let i = 0; i < 5; i++) {
        checkRateLimit(key, 5, 60000);
      }

      const result = checkRateLimit(key, 5, 60000);
      expect(result.allowed).toBe(false);
      expect(result.remaining).toBe(0);
    });

    it('should reset after the window expires', async () => {
      const key = `test-reset-${Date.now()}`;

      // Use all requests with a very short window
      for (let i = 0; i < 3; i++) {
        checkRateLimit(key, 3, 10);
      }

      // Wait for window to expire
      await new Promise(resolve => setTimeout(resolve, 20));

      const result = checkRateLimit(key, 3, 60000);
      expect(result.allowed).toBe(true);
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// COMMAND PARSING TESTS
// ═══════════════════════════════════════════════════════════════════════════════

describe('Command Parsing', () => {
  describe('parseCommand', () => {
    it('should parse speed commands', () => {
      const result = parseCommand('speed boost my site');
      expect(result).not.toBeNull();
      expect(result.action).toBe('speed-boost');
    });

    it('should parse purge commands', () => {
      const result = parseCommand('clear the cache please');
      expect(result).not.toBeNull();
      expect(result.action).toBe('purge-cache');
    });

    it('should parse DNS commands', () => {
      const result = parseCommand('show me the DNS records');
      expect(result).not.toBeNull();
      expect(result.action).toBe('dns-list');
    });

    it('should parse status commands', () => {
      const result = parseCommand('check system health');
      expect(result).not.toBeNull();
      expect(result.action).toBe('status');
    });

    it('should parse help commands', () => {
      const result = parseCommand('what can you do?');
      expect(result).not.toBeNull();
      expect(result.action).toBe('help');
    });

    it('should return null for unrecognized commands', () => {
      const result = parseCommand('make me a sandwich');
      expect(result).toBeNull();
    });

    it('should be case insensitive', () => {
      const result = parseCommand('SPEED BOOST MY SITE!');
      expect(result).not.toBeNull();
      expect(result.action).toBe('speed-boost');
    });
  });

  describe('getAvailableCommands', () => {
    it('should return a list of available commands', () => {
      const commands = getAvailableCommands();

      expect(commands.length).toBeGreaterThan(0);
      expect(commands[0]).toHaveProperty('name');
      expect(commands[0]).toHaveProperty('action');
      expect(commands[0]).toHaveProperty('description');
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// ROUTING TESTS
// ═══════════════════════════════════════════════════════════════════════════════

describe('Routing', () => {
  describe('getSubdomain', () => {
    it('should extract subdomain from noizy.ai domains', () => {
      expect(getSubdomain('vox.noizy.ai')).toBe('vox');
      expect(getSubdomain('codemaster.noizy.ai')).toBe('codemaster');
      expect(getSubdomain('books.noizy.ai')).toBe('books');
      expect(getSubdomain('lab.noizy.ai')).toBe('lab');
      expect(getSubdomain('admin.noizy.ai')).toBe('admin');
    });

    it('should return portal for root domain', () => {
      expect(getSubdomain('noizy.ai')).toBe('portal');
      expect(getSubdomain('www.noizy.ai')).toBe('portal');
    });

    it('should handle workers.dev domains', () => {
      expect(getSubdomain('heaven.workers.dev')).toBe('portal');
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// INTEGRATION TESTS
// ═══════════════════════════════════════════════════════════════════════════════

describe('Integration', () => {
  it('should handle a complete request flow', async () => {
    // Simulate validating input
    const email = validateEmail('artist@example.com');
    expect(email.valid).toBe(true);

    // Simulate parsing a command
    const command = parseCommand('speed boost');
    expect(command).not.toBeNull();

    // Simulate creating a response
    const response = successResponse(command.response, {
      command: command.name,
      action: command.action,
    });

    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.command).toBe('speed');
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// END OF TESTS
// ═══════════════════════════════════════════════════════════════════════════════

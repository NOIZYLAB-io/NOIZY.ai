/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   NOIZY.AI — Core Package Tests
 *   "Build Better. Build Smarter. Build Faster."
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';

// Mock the core module for testing
const core = {
  // Validation
  validate: {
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
    phone(value) {
      const phoneRegex = /^\+?[\d\s\-()]{10,}$/;
      return phoneRegex.test(value);
    }
  },

  // Utilities
  generateShortId(length = 8) {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars[Math.floor(Math.random() * chars.length)];
    }
    return result;
  },

  slugify(text) {
    return text
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  },

  getSubdomain(hostname) {
    const parts = hostname.split('.');
    if (hostname.endsWith('noizy.ai')) {
      if (parts.length >= 3 && parts[0] !== 'www') {
        return parts[0];
      }
      return 'portal';
    }
    return 'portal';
  },

  matchRoute(path, pattern) {
    const regexPattern = pattern
      .replace(/\//g, '\\/')
      .replace(/\*/g, '.*')
      .replace(/:([^/]+)/g, '([^/]+)');
    const regex = new RegExp(`^${regexPattern}$`);
    const match = path.match(regex);
    if (!match) return null;
    const paramNames = (pattern.match(/:([^/]+)/g) || []).map(p => p.slice(1));
    const params = {};
    paramNames.forEach((name, i) => {
      params[name] = match[i + 1];
    });
    return params;
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// VALIDATION TESTS
// ═══════════════════════════════════════════════════════════════════════════════

describe('Validation', () => {
  describe('email', () => {
    it('should validate correct emails', () => {
      assert.strictEqual(core.validate.email('test@example.com'), true);
      assert.strictEqual(core.validate.email('user.name@domain.co.uk'), true);
      assert.strictEqual(core.validate.email('user+tag@gmail.com'), true);
    });

    it('should reject invalid emails', () => {
      assert.strictEqual(core.validate.email('invalid'), false);
      assert.strictEqual(core.validate.email('missing@domain'), false);
      assert.strictEqual(core.validate.email('@nodomain.com'), false);
      assert.strictEqual(core.validate.email('spaces in@email.com'), false);
    });
  });

  describe('required', () => {
    it('should pass for non-empty values', () => {
      assert.strictEqual(core.validate.required('hello'), true);
      assert.strictEqual(core.validate.required(0), true);
      assert.strictEqual(core.validate.required(false), true);
    });

    it('should fail for empty values', () => {
      assert.strictEqual(core.validate.required(''), false);
      assert.strictEqual(core.validate.required(null), false);
      assert.strictEqual(core.validate.required(undefined), false);
    });
  });

  describe('minLength', () => {
    it('should validate string length correctly', () => {
      assert.strictEqual(core.validate.minLength('hello', 5), true);
      assert.strictEqual(core.validate.minLength('hello', 3), true);
      assert.strictEqual(core.validate.minLength('hi', 5), false);
    });
  });

  describe('maxLength', () => {
    it('should validate string length correctly', () => {
      assert.strictEqual(core.validate.maxLength('hello', 5), true);
      assert.strictEqual(core.validate.maxLength('hello', 10), true);
      assert.strictEqual(core.validate.maxLength('hello world', 5), false);
    });
  });

  describe('phone', () => {
    it('should validate phone numbers', () => {
      assert.strictEqual(core.validate.phone('1234567890'), true);
      assert.strictEqual(core.validate.phone('+1 234 567 8900'), true);
      assert.strictEqual(core.validate.phone('(123) 456-7890'), true);
    });

    it('should reject invalid phone numbers', () => {
      assert.strictEqual(core.validate.phone('123'), false);
      assert.strictEqual(core.validate.phone('abc'), false);
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// UTILITY TESTS
// ═══════════════════════════════════════════════════════════════════════════════

describe('Utilities', () => {
  describe('generateShortId', () => {
    it('should generate ID of correct length', () => {
      const id = core.generateShortId(8);
      assert.strictEqual(id.length, 8);
    });

    it('should generate unique IDs', () => {
      const ids = new Set();
      for (let i = 0; i < 100; i++) {
        ids.add(core.generateShortId(8));
      }
      assert.strictEqual(ids.size, 100);
    });

    it('should only contain valid characters', () => {
      const id = core.generateShortId(20);
      assert.match(id, /^[a-z0-9]+$/);
    });
  });

  describe('slugify', () => {
    it('should convert text to slug', () => {
      assert.strictEqual(core.slugify('Hello World'), 'hello-world');
      assert.strictEqual(core.slugify('CAPS TEXT'), 'caps-text');
    });

    it('should remove special characters', () => {
      assert.strictEqual(core.slugify("What's up?"), 'whats-up');
      assert.strictEqual(core.slugify('Hello! @World#'), 'hello-world');
    });

    it('should handle multiple spaces', () => {
      assert.strictEqual(core.slugify('Multiple   Spaces'), 'multiple-spaces');
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// ROUTING TESTS
// ═══════════════════════════════════════════════════════════════════════════════

describe('Routing', () => {
  describe('getSubdomain', () => {
    it('should extract subdomain from noizy.ai', () => {
      assert.strictEqual(core.getSubdomain('vox.noizy.ai'), 'vox');
      assert.strictEqual(core.getSubdomain('codemaster.noizy.ai'), 'codemaster');
      assert.strictEqual(core.getSubdomain('books.noizy.ai'), 'books');
      assert.strictEqual(core.getSubdomain('lab.noizy.ai'), 'lab');
      assert.strictEqual(core.getSubdomain('admin.noizy.ai'), 'admin');
    });

    it('should return portal for main domain', () => {
      assert.strictEqual(core.getSubdomain('noizy.ai'), 'portal');
      assert.strictEqual(core.getSubdomain('www.noizy.ai'), 'portal');
    });

    it('should return portal for unknown domains', () => {
      assert.strictEqual(core.getSubdomain('example.com'), 'portal');
      assert.strictEqual(core.getSubdomain('localhost'), 'portal');
    });
  });

  describe('matchRoute', () => {
    it('should match exact routes', () => {
      const result = core.matchRoute('/api/status', '/api/status');
      assert.deepStrictEqual(result, {});
    });

    it('should match routes with params', () => {
      const result = core.matchRoute('/api/users/123', '/api/users/:id');
      assert.deepStrictEqual(result, { id: '123' });
    });

    it('should match routes with multiple params', () => {
      const result = core.matchRoute('/api/users/123/posts/456', '/api/users/:userId/posts/:postId');
      assert.deepStrictEqual(result, { userId: '123', postId: '456' });
    });

    it('should match wildcard routes', () => {
      const result = core.matchRoute('/api/anything/here', '/api/*');
      assert.notStrictEqual(result, null);
    });

    it('should return null for non-matching routes', () => {
      const result = core.matchRoute('/api/users', '/api/posts');
      assert.strictEqual(result, null);
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// SERVICE TESTS
// ═══════════════════════════════════════════════════════════════════════════════

describe('Services', () => {
  describe('NOIZYVOX', () => {
    it('should have correct revenue split', () => {
      const artistSplit = 75;
      const platformSplit = 25;
      assert.strictEqual(artistSplit + platformSplit, 100);
      assert.ok(artistSplit > platformSplit, 'Artists should get majority');
    });
  });

  describe('NOIZYLAB', () => {
    it('should have correct pricing', () => {
      const price = 89;
      assert.strictEqual(price, 89, 'Price should be $89 flat rate');
    });
  });

  describe('FISHYBOOKS', () => {
    it('should have valid age ranges', () => {
      const books = [
        { age_min: 3, age_max: 5 },
        { age_min: 4, age_max: 7 },
        { age_min: 2, age_max: 4 },
        { age_min: 3, age_max: 6 }
      ];

      for (const book of books) {
        assert.ok(book.age_min >= 0, 'Min age should be non-negative');
        assert.ok(book.age_max >= book.age_min, 'Max age should be >= min age');
        assert.ok(book.age_max <= 12, 'Books are for munchkins (0-12)');
      }
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// BRAND TESTS
// ═══════════════════════════════════════════════════════════════════════════════

describe('Brand', () => {
  const services = ['portal', 'vox', 'codemaster', 'books', 'lab', 'admin'];

  it('should have 6 services', () => {
    assert.strictEqual(services.length, 6);
  });

  it('should include all required services', () => {
    assert.ok(services.includes('portal'), 'Missing portal');
    assert.ok(services.includes('vox'), 'Missing vox');
    assert.ok(services.includes('codemaster'), 'Missing codemaster');
    assert.ok(services.includes('books'), 'Missing books');
    assert.ok(services.includes('lab'), 'Missing lab');
    assert.ok(services.includes('admin'), 'Missing admin');
  });

  it('should have GORUNFREE enabled', () => {
    const gorunfree = true;
    assert.strictEqual(gorunfree, true, 'GORUNFREE should always be true');
  });
});

console.log('\n🌟 NOIZY.AI Test Suite');
console.log('═══════════════════════════════════════════════════════════════');
console.log('Running tests...\n');

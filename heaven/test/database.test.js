/**
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 *   NOIZY.AI DATABASE TESTS
 *   "Data Integrity is Non-Negotiable"
 *
 *   Test suite for database operations using mock D1.
 *   Run with: npm test
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  createRepair,
  upsertArtist,
  addSignup,
} from '../packages/core/database.js';

// ═══════════════════════════════════════════════════════════════════════════════
// MOCK D1 DATABASE
// ═══════════════════════════════════════════════════════════════════════════════

function createMockD1() {
  const data = {
    repairs: [],
    artists: [],
    signups: [],
  };

  return {
    prepare: (query) => ({
      bind: (...params) => ({
        run: async () => {
          // Simulate INSERT
          if (query.trim().toUpperCase().startsWith('INSERT')) {
            const id = Math.floor(Math.random() * 10000);
            return { changes: 1, lastRowId: id };
          }
          // Simulate UPDATE
          if (query.trim().toUpperCase().startsWith('UPDATE')) {
            return { changes: 1 };
          }
          return { changes: 0 };
        },
        all: async () => {
          return { results: [], meta: {} };
        },
        first: async () => {
          return null;
        },
      }),
    }),
    // Expose data for testing
    _data: data,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// REPAIR TESTS
// ═══════════════════════════════════════════════════════════════════════════════

describe('Repair Operations', () => {
  let mockDb;

  beforeEach(() => {
    mockDb = createMockD1();
  });

  describe('createRepair', () => {
    it('should create a repair with valid data', async () => {
      const result = await createRepair(mockDb, {
        customerName: 'John Doe',
        customerEmail: 'john@example.com',
        deviceType: 'mac',
        issueDescription: 'Screen flickering',
      });

      expect(result.success).toBe(true);
      expect(result.repairId).toBeDefined();
      expect(result.price).toBe(89); // Default price
    });

    it('should reject invalid email', async () => {
      const result = await createRepair(mockDb, {
        customerName: 'John Doe',
        customerEmail: 'invalid-email',
        deviceType: 'mac',
        issueDescription: 'Screen flickering',
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('email');
    });

    it('should calculate correct price for service type', async () => {
      const standardResult = await createRepair(mockDb, {
        customerName: 'John',
        customerEmail: 'john@example.com',
        deviceType: 'mac',
        issueDescription: 'Test',
        serviceType: 'standard',
      });
      expect(standardResult.price).toBe(89);

      const remoteResult = await createRepair(mockDb, {
        customerName: 'Jane',
        customerEmail: 'jane@example.com',
        deviceType: 'pc',
        issueDescription: 'Test',
        serviceType: 'remote',
      });
      expect(remoteResult.price).toBe(49);

      const priorityResult = await createRepair(mockDb, {
        customerName: 'Bob',
        customerEmail: 'bob@example.com',
        deviceType: 'laptop',
        issueDescription: 'Test',
        serviceType: 'priority',
      });
      expect(priorityResult.price).toBe(149);
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// ARTIST TESTS
// ═══════════════════════════════════════════════════════════════════════════════

describe('Artist Operations', () => {
  let mockDb;

  beforeEach(() => {
    mockDb = createMockD1();
  });

  describe('upsertArtist', () => {
    it('should create a new artist', async () => {
      const result = await upsertArtist(mockDb, {
        email: 'artist@example.com',
        displayName: 'Test Artist',
        voiceStyle: 'warm',
        voiceCategories: ['narration', 'commercial'],
      });

      expect(result.success).toBe(true);
      expect(result.artistId).toBeDefined();
      expect(result.isNew).toBe(true);
    });

    it('should reject invalid email', async () => {
      const result = await upsertArtist(mockDb, {
        email: 'not-an-email',
        displayName: 'Test Artist',
      });

      expect(result.success).toBe(false);
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// SIGNUP TESTS
// ═══════════════════════════════════════════════════════════════════════════════

describe('Signup Operations', () => {
  let mockDb;

  beforeEach(() => {
    mockDb = createMockD1();
  });

  describe('addSignup', () => {
    it('should add a new signup', async () => {
      const result = await addSignup(mockDb, {
        email: 'subscriber@example.com',
        name: 'Test User',
        source: 'vox',
        interestType: 'artist',
      });

      expect(result.success).toBe(true);
      expect(result.signupId).toBeDefined();
    });

    it('should reject invalid email', async () => {
      const result = await addSignup(mockDb, {
        email: 'bad-email',
        source: 'portal',
      });

      expect(result.success).toBe(false);
    });

    it('should include source in signup', async () => {
      const sources = ['vox', 'codemaster', 'books', 'lab', 'portal'];

      for (const source of sources) {
        const result = await addSignup(mockDb, {
          email: `test-${source}@example.com`,
          source,
        });

        expect(result.success).toBe(true);
      }
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// END OF DATABASE TESTS
// ═══════════════════════════════════════════════════════════════════════════════

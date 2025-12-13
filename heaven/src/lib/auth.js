// ═══════════════════════════════════════════════════════════════════════════════
// NOIZY.AI — Authentication Library
// JWT-based authentication with session management
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Authentication service for NOIZY.AI
 */
export class AuthService {
  constructor(env) {
    this.env = env;
    this.jwtSecret = env.JWT_SECRET;
    this.accessTokenExpiry = 15 * 60; // 15 minutes
    this.refreshTokenExpiry = 30 * 24 * 60 * 60; // 30 days
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Password Hashing
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Hash a password using PBKDF2
   */
  async hashPassword(password) {
    const encoder = new TextEncoder();
    const salt = crypto.getRandomValues(new Uint8Array(16));

    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );

    const hash = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt,
        iterations: 100000,
        hash: 'SHA-256'
      },
      keyMaterial,
      256
    );

    // Combine salt and hash
    const combined = new Uint8Array(salt.length + hash.byteLength);
    combined.set(salt);
    combined.set(new Uint8Array(hash), salt.length);

    return this.arrayBufferToBase64(combined);
  }

  /**
   * Verify a password against a hash
   */
  async verifyPassword(password, storedHash) {
    const encoder = new TextEncoder();
    const combined = this.base64ToArrayBuffer(storedHash);
    const salt = combined.slice(0, 16);
    const hash = combined.slice(16);

    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );

    const newHash = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt,
        iterations: 100000,
        hash: 'SHA-256'
      },
      keyMaterial,
      256
    );

    return this.timingSafeEqual(new Uint8Array(hash), new Uint8Array(newHash));
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // JWT Token Management
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Create a JWT token
   */
  async createToken(payload, expiresIn = this.accessTokenExpiry) {
    const header = { alg: 'HS256', typ: 'JWT' };

    const now = Math.floor(Date.now() / 1000);
    const tokenPayload = {
      ...payload,
      iat: now,
      exp: now + expiresIn
    };

    const encodedHeader = this.base64UrlEncode(JSON.stringify(header));
    const encodedPayload = this.base64UrlEncode(JSON.stringify(tokenPayload));
    const signature = await this.sign(`${encodedHeader}.${encodedPayload}`);

    return `${encodedHeader}.${encodedPayload}.${signature}`;
  }

  /**
   * Verify and decode a JWT token
   */
  async verifyToken(token) {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        return { valid: false, error: 'Invalid token format' };
      }

      const [encodedHeader, encodedPayload, signature] = parts;

      // Verify signature
      const expectedSignature = await this.sign(`${encodedHeader}.${encodedPayload}`);
      if (signature !== expectedSignature) {
        return { valid: false, error: 'Invalid signature' };
      }

      // Decode payload
      const payload = JSON.parse(this.base64UrlDecode(encodedPayload));

      // Check expiration
      if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
        return { valid: false, error: 'Token expired' };
      }

      return { valid: true, payload };
    } catch (error) {
      return { valid: false, error: error.message };
    }
  }

  /**
   * Generate access and refresh tokens for a user
   */
  async generateTokenPair(user) {
    const accessToken = await this.createToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      type: 'access'
    }, this.accessTokenExpiry);

    const refreshToken = await this.createToken({
      sub: user.id,
      type: 'refresh'
    }, this.refreshTokenExpiry);

    return { accessToken, refreshToken };
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Session Management
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Create a new session
   */
  async createSession(user, request) {
    const sessionId = crypto.randomUUID();

    // Get device info
    const userAgent = request.headers.get('User-Agent') || '';
    const ip = request.headers.get('CF-Connecting-IP') || '';
    const country = request.headers.get('CF-IPCountry') || '';

    const session = {
      id: sessionId,
      userId: user.id,
      userAgent,
      ip,
      country,
      deviceType: this.detectDeviceType(userAgent),
      createdAt: new Date().toISOString(),
      lastActivityAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + this.refreshTokenExpiry * 1000).toISOString()
    };

    // Store session
    await this.env.KV_SESSIONS.put(
      `session:${sessionId}`,
      JSON.stringify(session),
      { expirationTtl: this.refreshTokenExpiry }
    );

    // Add to user's session list
    await this.addUserSession(user.id, sessionId);

    return session;
  }

  /**
   * Get a session by ID
   */
  async getSession(sessionId) {
    const session = await this.env.KV_SESSIONS.get(`session:${sessionId}`, 'json');
    return session;
  }

  /**
   * Update session activity
   */
  async updateSessionActivity(sessionId) {
    const session = await this.getSession(sessionId);
    if (session) {
      session.lastActivityAt = new Date().toISOString();
      await this.env.KV_SESSIONS.put(
        `session:${sessionId}`,
        JSON.stringify(session),
        { expirationTtl: this.refreshTokenExpiry }
      );
    }
  }

  /**
   * Revoke a session
   */
  async revokeSession(sessionId) {
    const session = await this.getSession(sessionId);
    if (session) {
      await this.env.KV_SESSIONS.delete(`session:${sessionId}`);
      await this.removeUserSession(session.userId, sessionId);
    }
  }

  /**
   * Revoke all sessions for a user
   */
  async revokeAllUserSessions(userId, exceptSessionId = null) {
    const sessions = await this.getUserSessions(userId);
    for (const sessionId of sessions) {
      if (sessionId !== exceptSessionId) {
        await this.revokeSession(sessionId);
      }
    }
  }

  /**
   * Get all sessions for a user
   */
  async getUserSessions(userId) {
    const sessions = await this.env.KV_SESSIONS.get(`user:${userId}:sessions`, 'json');
    return sessions || [];
  }

  async addUserSession(userId, sessionId) {
    const sessions = await this.getUserSessions(userId);
    sessions.push(sessionId);
    await this.env.KV_SESSIONS.put(
      `user:${userId}:sessions`,
      JSON.stringify(sessions)
    );
  }

  async removeUserSession(userId, sessionId) {
    const sessions = await this.getUserSessions(userId);
    const filtered = sessions.filter(id => id !== sessionId);
    await this.env.KV_SESSIONS.put(
      `user:${userId}:sessions`,
      JSON.stringify(filtered)
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // API Key Management
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Generate an API key
   */
  generateApiKey() {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    const key = Array.from(array, b => b.toString(16).padStart(2, '0')).join('');
    return `noizy_${key}`;
  }

  /**
   * Hash an API key for storage
   */
  async hashApiKey(apiKey) {
    const encoder = new TextEncoder();
    const data = encoder.encode(apiKey);
    const hash = await crypto.subtle.digest('SHA-256', data);
    return this.arrayBufferToBase64(hash);
  }

  /**
   * Verify an API key
   */
  async verifyApiKey(apiKey) {
    if (!apiKey?.startsWith('noizy_')) {
      return { valid: false, error: 'Invalid API key format' };
    }

    const prefix = apiKey.substring(0, 16);
    const hash = await this.hashApiKey(apiKey);

    // Look up by prefix
    const keyData = await this.env.KV_SESSIONS.get(`apikey:${prefix}`, 'json');

    if (!keyData) {
      return { valid: false, error: 'API key not found' };
    }

    if (keyData.keyHash !== hash) {
      return { valid: false, error: 'Invalid API key' };
    }

    if (!keyData.active) {
      return { valid: false, error: 'API key revoked' };
    }

    if (keyData.expiresAt && new Date(keyData.expiresAt) < new Date()) {
      return { valid: false, error: 'API key expired' };
    }

    return { valid: true, keyData };
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // OAuth Helpers
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Generate OAuth state token
   */
  generateOAuthState() {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, b => b.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Store OAuth state
   */
  async storeOAuthState(state, data) {
    await this.env.KV_SESSIONS.put(
      `oauth:state:${state}`,
      JSON.stringify({ ...data, createdAt: Date.now() }),
      { expirationTtl: 600 } // 10 minutes
    );
  }

  /**
   * Verify and consume OAuth state
   */
  async verifyOAuthState(state) {
    const data = await this.env.KV_SESSIONS.get(`oauth:state:${state}`, 'json');
    if (data) {
      await this.env.KV_SESSIONS.delete(`oauth:state:${state}`);
      return data;
    }
    return null;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Utility Methods
  // ─────────────────────────────────────────────────────────────────────────────

  async sign(data) {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(this.jwtSecret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
    return this.base64UrlEncode(this.arrayBufferToBase64(signature));
  }

  base64UrlEncode(str) {
    return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  base64UrlDecode(str) {
    str = str.replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) str += '=';
    return atob(str);
  }

  arrayBufferToBase64(buffer) {
    const bytes = buffer instanceof ArrayBuffer ? new Uint8Array(buffer) : buffer;
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  base64ToArrayBuffer(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  timingSafeEqual(a, b) {
    if (a.length !== b.length) return false;
    let result = 0;
    for (let i = 0; i < a.length; i++) {
      result |= a[i] ^ b[i];
    }
    return result === 0;
  }

  detectDeviceType(userAgent) {
    if (/mobile/i.test(userAgent)) return 'mobile';
    if (/tablet|ipad/i.test(userAgent)) return 'tablet';
    return 'desktop';
  }
}

/**
 * Create auth service instance
 */
export function createAuthService(env) {
  return new AuthService(env);
}

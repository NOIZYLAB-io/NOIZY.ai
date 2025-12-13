// ═══════════════════════════════════════════════════════════════════════════════
// NOIZY.AI — Session Manager Durable Object
// Manages user sessions, presence, and real-time state
// ═══════════════════════════════════════════════════════════════════════════════

export class SessionManager {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.sessions = new Map();
    this.presence = new Map();
    this.websockets = new Map();

    // Initialize storage
    this.state.blockConcurrencyWhile(async () => {
      const stored = await this.state.storage.get('sessions');
      if (stored) {
        this.sessions = new Map(Object.entries(stored));
      }
    });
  }

  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname;

    try {
      // WebSocket upgrade
      if (request.headers.get('Upgrade') === 'websocket') {
        return this.handleWebSocket(request);
      }

      // REST API
      switch (path) {
        case '/session/create':
          return this.createSession(request);
        case '/session/get':
          return this.getSession(request);
        case '/session/refresh':
          return this.refreshSession(request);
        case '/session/revoke':
          return this.revokeSession(request);
        case '/session/revoke-all':
          return this.revokeAllSessions(request);
        case '/presence/update':
          return this.updatePresence(request);
        case '/presence/get':
          return this.getPresence(request);
        case '/presence/online':
          return this.getOnlineUsers(request);
        case '/stats':
          return this.getStats(request);
        default:
          return new Response(JSON.stringify({ error: 'Not found' }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' }
          });
      }
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Session Management
  // ─────────────────────────────────────────────────────────────────────────────

  async createSession(request) {
    const data = await request.json();
    const {
      userId,
      deviceId,
      deviceType,
      deviceName,
      ipAddress,
      userAgent,
      expiresIn = 7 * 24 * 60 * 60 * 1000 // 7 days default
    } = data;

    const sessionId = crypto.randomUUID();
    const token = this.generateToken();
    const refreshToken = this.generateToken();

    const session = {
      id: sessionId,
      userId,
      tokenHash: await this.hashToken(token),
      refreshTokenHash: await this.hashToken(refreshToken),
      deviceId,
      deviceType,
      deviceName,
      ipAddress,
      userAgent,
      active: true,
      createdAt: new Date().toISOString(),
      lastActivityAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + expiresIn).toISOString(),
      refreshExpiresAt: new Date(Date.now() + (30 * 24 * 60 * 60 * 1000)).toISOString() // 30 days
    };

    this.sessions.set(sessionId, session);
    await this.persistSessions();

    // Update user's active sessions index
    await this.addToUserSessions(userId, sessionId);

    return new Response(JSON.stringify({
      sessionId,
      token,
      refreshToken,
      expiresAt: session.expiresAt
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  async getSession(request) {
    const url = new URL(request.url);
    const sessionId = url.searchParams.get('sessionId');
    const token = url.searchParams.get('token');

    let session;

    if (sessionId) {
      session = this.sessions.get(sessionId);
    } else if (token) {
      session = await this.findSessionByToken(token);
    }

    if (!session) {
      return new Response(JSON.stringify({ error: 'Session not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check expiration
    if (new Date(session.expiresAt) < new Date()) {
      return new Response(JSON.stringify({ error: 'Session expired' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (!session.active) {
      return new Response(JSON.stringify({ error: 'Session revoked' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Update last activity
    session.lastActivityAt = new Date().toISOString();
    this.sessions.set(session.id, session);

    // Return session without sensitive data
    const { tokenHash, refreshTokenHash, ...safeSession } = session;
    return new Response(JSON.stringify(safeSession), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  async refreshSession(request) {
    const data = await request.json();
    const { refreshToken } = data;

    const session = await this.findSessionByRefreshToken(refreshToken);

    if (!session) {
      return new Response(JSON.stringify({ error: 'Invalid refresh token' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (new Date(session.refreshExpiresAt) < new Date()) {
      return new Response(JSON.stringify({ error: 'Refresh token expired' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Generate new tokens
    const newToken = this.generateToken();
    const newRefreshToken = this.generateToken();

    session.tokenHash = await this.hashToken(newToken);
    session.refreshTokenHash = await this.hashToken(newRefreshToken);
    session.expiresAt = new Date(Date.now() + (7 * 24 * 60 * 60 * 1000)).toISOString();
    session.refreshExpiresAt = new Date(Date.now() + (30 * 24 * 60 * 60 * 1000)).toISOString();
    session.lastActivityAt = new Date().toISOString();

    this.sessions.set(session.id, session);
    await this.persistSessions();

    return new Response(JSON.stringify({
      token: newToken,
      refreshToken: newRefreshToken,
      expiresAt: session.expiresAt
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  async revokeSession(request) {
    const data = await request.json();
    const { sessionId } = data;

    const session = this.sessions.get(sessionId);
    if (session) {
      session.active = false;
      session.revokedAt = new Date().toISOString();
      this.sessions.set(sessionId, session);
      await this.persistSessions();
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  async revokeAllSessions(request) {
    const data = await request.json();
    const { userId, exceptSessionId } = data;

    for (const [id, session] of this.sessions) {
      if (session.userId === userId && id !== exceptSessionId) {
        session.active = false;
        session.revokedAt = new Date().toISOString();
        this.sessions.set(id, session);
      }
    }

    await this.persistSessions();

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Presence Management
  // ─────────────────────────────────────────────────────────────────────────────

  async updatePresence(request) {
    const data = await request.json();
    const { userId, status, currentPage, currentApp, metadata } = data;

    const presenceData = {
      userId,
      status: status || 'online',
      currentPage,
      currentApp,
      metadata: metadata || {},
      lastSeenAt: new Date().toISOString()
    };

    this.presence.set(userId, presenceData);

    // Broadcast presence update to connected clients
    this.broadcastPresenceUpdate(userId, presenceData);

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  async getPresence(request) {
    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');

    const presenceData = this.presence.get(userId);

    if (!presenceData) {
      return new Response(JSON.stringify({ status: 'offline' }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify(presenceData), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  async getOnlineUsers(request) {
    const url = new URL(request.url);
    const app = url.searchParams.get('app');

    const onlineUsers = [];
    const now = new Date();
    const fiveMinutesAgo = new Date(now - 5 * 60 * 1000);

    for (const [userId, presence] of this.presence) {
      if (new Date(presence.lastSeenAt) > fiveMinutesAgo) {
        if (!app || presence.currentApp === app) {
          onlineUsers.push({
            userId,
            status: presence.status,
            currentApp: presence.currentApp
          });
        }
      }
    }

    return new Response(JSON.stringify({ users: onlineUsers, count: onlineUsers.length }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // WebSocket Handling
  // ─────────────────────────────────────────────────────────────────────────────

  handleWebSocket(request) {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');
    const sessionId = url.searchParams.get('sessionId');

    this.state.acceptWebSocket(server);

    // Store WebSocket with metadata
    const wsId = crypto.randomUUID();
    server.serializeAttachment({
      id: wsId,
      userId,
      sessionId,
      connectedAt: new Date().toISOString(),
      subscriptions: []
    });

    this.websockets.set(wsId, server);

    // Update presence
    if (userId) {
      this.presence.set(userId, {
        userId,
        status: 'online',
        connectionId: wsId,
        connectedAt: new Date().toISOString(),
        lastSeenAt: new Date().toISOString()
      });
    }

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, message) {
    const attachment = ws.deserializeAttachment();

    try {
      const data = JSON.parse(message);

      switch (data.type) {
        case 'ping':
          ws.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }));
          break;

        case 'subscribe':
          attachment.subscriptions.push(data.channel);
          ws.serializeAttachment(attachment);
          ws.send(JSON.stringify({ type: 'subscribed', channel: data.channel }));
          break;

        case 'unsubscribe':
          attachment.subscriptions = attachment.subscriptions.filter(c => c !== data.channel);
          ws.serializeAttachment(attachment);
          ws.send(JSON.stringify({ type: 'unsubscribed', channel: data.channel }));
          break;

        case 'presence':
          if (attachment.userId) {
            this.updatePresenceFromWs(attachment.userId, data.status);
          }
          break;

        default:
          ws.send(JSON.stringify({ type: 'error', message: 'Unknown message type' }));
      }
    } catch (error) {
      ws.send(JSON.stringify({ type: 'error', message: error.message }));
    }
  }

  async webSocketClose(ws, code, reason) {
    const attachment = ws.deserializeAttachment();

    if (attachment?.id) {
      this.websockets.delete(attachment.id);
    }

    // Update presence to offline
    if (attachment?.userId) {
      const presence = this.presence.get(attachment.userId);
      if (presence && presence.connectionId === attachment.id) {
        presence.status = 'offline';
        presence.lastSeenAt = new Date().toISOString();
        this.presence.set(attachment.userId, presence);
      }
    }
  }

  async webSocketError(ws, error) {
    console.error('WebSocket error:', error);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Helper Methods
  // ─────────────────────────────────────────────────────────────────────────────

  generateToken() {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, b => b.toString(16).padStart(2, '0')).join('');
  }

  async hashToken(token) {
    const encoder = new TextEncoder();
    const data = encoder.encode(token);
    const hash = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
  }

  async findSessionByToken(token) {
    const tokenHash = await this.hashToken(token);
    for (const session of this.sessions.values()) {
      if (session.tokenHash === tokenHash) {
        return session;
      }
    }
    return null;
  }

  async findSessionByRefreshToken(refreshToken) {
    const tokenHash = await this.hashToken(refreshToken);
    for (const session of this.sessions.values()) {
      if (session.refreshTokenHash === tokenHash) {
        return session;
      }
    }
    return null;
  }

  async addToUserSessions(userId, sessionId) {
    const key = `user:${userId}:sessions`;
    const existing = await this.state.storage.get(key) || [];
    existing.push(sessionId);
    await this.state.storage.put(key, existing);
  }

  async persistSessions() {
    const sessionsObj = Object.fromEntries(this.sessions);
    await this.state.storage.put('sessions', sessionsObj);
  }

  broadcastPresenceUpdate(userId, presenceData) {
    for (const [, ws] of this.websockets) {
      const attachment = ws.deserializeAttachment();
      if (attachment?.subscriptions?.includes(`presence:${userId}`)) {
        ws.send(JSON.stringify({
          type: 'presence_update',
          userId,
          presence: presenceData
        }));
      }
    }
  }

  updatePresenceFromWs(userId, status) {
    const presence = this.presence.get(userId) || { userId };
    presence.status = status;
    presence.lastSeenAt = new Date().toISOString();
    this.presence.set(userId, presence);
  }

  async getStats(request) {
    const activeSessions = Array.from(this.sessions.values()).filter(s => s.active).length;
    const onlineUsers = Array.from(this.presence.values()).filter(
      p => new Date(p.lastSeenAt) > new Date(Date.now() - 5 * 60 * 1000)
    ).length;
    const activeConnections = this.websockets.size;

    return new Response(JSON.stringify({
      activeSessions,
      onlineUsers,
      activeConnections,
      totalSessions: this.sessions.size
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

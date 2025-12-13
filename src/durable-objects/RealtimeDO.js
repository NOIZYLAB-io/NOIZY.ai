/**
 * NOIZY.ai - Realtime Durable Object
 * WebSocket connections for real-time updates
 */

export class RealtimeDurableObject {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.sessions = new Map();
    this.userSessions = new Map(); // userId -> Set of session IDs
  }

  async fetch(request) {
    const url = new URL(request.url);

    if (request.headers.get('Upgrade') === 'websocket') {
      return this.handleWebSocket(request);
    }

    switch (url.pathname) {
      case '/broadcast':
        return this.handleBroadcast(request);
      case '/send':
        return this.handleSend(request);
      case '/stats':
        return this.handleStats(request);
      default:
        return new Response('Not Found', { status: 404 });
    }
  }

  async handleWebSocket(request) {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    const url = new URL(request.url);
    const token = url.searchParams.get('token');

    // Validate token and get user
    let userId = null;
    try {
      if (token) {
        const payload = await this.validateToken(token);
        userId = payload.userId;
      }
    } catch (error) {
      client.close(4001, 'Invalid token');
      return new Response(null, { status: 401 });
    }

    const sessionId = crypto.randomUUID();

    server.accept();

    const session = {
      id: sessionId,
      userId,
      socket: server,
      connectedAt: Date.now(),
      lastPing: Date.now(),
      subscriptions: new Set(),
    };

    this.sessions.set(sessionId, session);

    if (userId) {
      if (!this.userSessions.has(userId)) {
        this.userSessions.set(userId, new Set());
      }
      this.userSessions.get(userId).add(sessionId);
    }

    // Send welcome message
    server.send(JSON.stringify({
      type: 'connected',
      sessionId,
      timestamp: Date.now(),
    }));

    // Handle messages
    server.addEventListener('message', async (event) => {
      try {
        const message = JSON.parse(event.data);
        await this.handleMessage(session, message);
      } catch (error) {
        server.send(JSON.stringify({
          type: 'error',
          message: 'Invalid message format',
        }));
      }
    });

    // Handle close
    server.addEventListener('close', () => {
      this.sessions.delete(sessionId);
      if (userId && this.userSessions.has(userId)) {
        this.userSessions.get(userId).delete(sessionId);
        if (this.userSessions.get(userId).size === 0) {
          this.userSessions.delete(userId);
        }
      }
    });

    // Handle errors
    server.addEventListener('error', (error) => {
      console.error('WebSocket error:', error);
      this.sessions.delete(sessionId);
    });

    return new Response(null, { status: 101, webSocket: client });
  }

  async handleMessage(session, message) {
    switch (message.type) {
      case 'ping':
        session.lastPing = Date.now();
        session.socket.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }));
        break;

      case 'subscribe':
        if (message.channel) {
          session.subscriptions.add(message.channel);
          session.socket.send(JSON.stringify({
            type: 'subscribed',
            channel: message.channel,
          }));
        }
        break;

      case 'unsubscribe':
        if (message.channel) {
          session.subscriptions.delete(message.channel);
          session.socket.send(JSON.stringify({
            type: 'unsubscribed',
            channel: message.channel,
          }));
        }
        break;

      case 'presence':
        // Broadcast presence to subscribed channel
        if (message.channel && session.subscriptions.has(message.channel)) {
          this.broadcastToChannel(message.channel, {
            type: 'presence',
            userId: session.userId,
            status: message.status,
            timestamp: Date.now(),
          }, session.id);
        }
        break;

      default:
        session.socket.send(JSON.stringify({
          type: 'error',
          message: `Unknown message type: ${message.type}`,
        }));
    }
  }

  async handleBroadcast(request) {
    const { channel, message, excludeSessionId } = await request.json();

    let count = 0;

    if (channel) {
      count = this.broadcastToChannel(channel, message, excludeSessionId);
    } else {
      // Broadcast to all
      for (const [sessionId, session] of this.sessions) {
        if (sessionId !== excludeSessionId) {
          try {
            session.socket.send(JSON.stringify(message));
            count++;
          } catch (error) {
            // Session disconnected
            this.sessions.delete(sessionId);
          }
        }
      }
    }

    return Response.json({ success: true, recipients: count });
  }

  async handleSend(request) {
    const { userId, sessionId, message } = await request.json();

    let count = 0;

    if (sessionId) {
      const session = this.sessions.get(sessionId);
      if (session) {
        try {
          session.socket.send(JSON.stringify(message));
          count = 1;
        } catch (error) {
          this.sessions.delete(sessionId);
        }
      }
    } else if (userId) {
      const userSessionIds = this.userSessions.get(userId);
      if (userSessionIds) {
        for (const sid of userSessionIds) {
          const session = this.sessions.get(sid);
          if (session) {
            try {
              session.socket.send(JSON.stringify(message));
              count++;
            } catch (error) {
              this.sessions.delete(sid);
              userSessionIds.delete(sid);
            }
          }
        }
      }
    }

    return Response.json({ success: true, recipients: count });
  }

  async handleStats(request) {
    const channels = new Map();

    for (const session of this.sessions.values()) {
      for (const channel of session.subscriptions) {
        channels.set(channel, (channels.get(channel) || 0) + 1);
      }
    }

    return Response.json({
      totalConnections: this.sessions.size,
      uniqueUsers: this.userSessions.size,
      channels: Object.fromEntries(channels),
    });
  }

  broadcastToChannel(channel, message, excludeSessionId) {
    let count = 0;

    for (const [sessionId, session] of this.sessions) {
      if (sessionId !== excludeSessionId && session.subscriptions.has(channel)) {
        try {
          session.socket.send(JSON.stringify(message));
          count++;
        } catch (error) {
          this.sessions.delete(sessionId);
        }
      }
    }

    return count;
  }

  async validateToken(token) {
    // Simple JWT validation
    const parts = token.split('.');
    if (parts.length !== 3) throw new Error('Invalid token');

    const payload = JSON.parse(atob(parts[1]));

    if (payload.exp && payload.exp * 1000 < Date.now()) {
      throw new Error('Token expired');
    }

    return payload;
  }
}

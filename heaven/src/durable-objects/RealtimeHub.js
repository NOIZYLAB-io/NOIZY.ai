// ═══════════════════════════════════════════════════════════════════════════════
// NOIZY.AI — Realtime Hub Durable Object
// WebSocket connections, pub/sub, and live updates
// ═══════════════════════════════════════════════════════════════════════════════

export class RealtimeHub {
  constructor(state, env) {
    this.state = state;
    this.env = env;

    // Connection management
    this.connections = new Map(); // connectionId -> { ws, userId, subscriptions, metadata }
    this.userConnections = new Map(); // userId -> Set of connectionIds
    this.channels = new Map(); // channel -> Set of connectionIds

    // Message history for channels (limited)
    this.channelHistory = new Map(); // channel -> array of last N messages

    // Configuration
    this.maxHistoryPerChannel = 100;
  }

  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname;

    try {
      // WebSocket upgrade
      if (request.headers.get('Upgrade') === 'websocket') {
        return this.handleWebSocketUpgrade(request);
      }

      // REST API for server-side operations
      switch (path) {
        case '/broadcast':
          return this.broadcast(request);
        case '/send':
          return this.sendToUser(request);
        case '/channel/send':
          return this.sendToChannel(request);
        case '/channel/history':
          return this.getChannelHistory(request);
        case '/connections':
          return this.listConnections(request);
        case '/stats':
          return this.getStats(request);
        case '/kick':
          return this.kickConnection(request);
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
  // WebSocket Handling
  // ─────────────────────────────────────────────────────────────────────────────

  handleWebSocketUpgrade(request) {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');
    const sessionId = url.searchParams.get('sessionId');
    const app = url.searchParams.get('app') || 'portal';

    // Accept the WebSocket
    this.state.acceptWebSocket(server);

    // Create connection metadata
    const connectionId = crypto.randomUUID();
    const metadata = {
      id: connectionId,
      userId,
      sessionId,
      app,
      connectedAt: new Date().toISOString(),
      subscriptions: new Set(),
      ip: request.headers.get('CF-Connecting-IP'),
      userAgent: request.headers.get('User-Agent')
    };

    // Store attachment for Durable Object
    server.serializeAttachment(metadata);

    // Register connection
    this.connections.set(connectionId, { ws: server, ...metadata });

    // Track user connections
    if (userId) {
      if (!this.userConnections.has(userId)) {
        this.userConnections.set(userId, new Set());
      }
      this.userConnections.get(userId).add(connectionId);

      // Auto-subscribe to user's personal channel
      this.subscribeToChannel(connectionId, `user:${userId}`);
    }

    // Auto-subscribe to app channel
    this.subscribeToChannel(connectionId, `app:${app}`);

    // Send welcome message
    server.send(JSON.stringify({
      type: 'connected',
      connectionId,
      timestamp: Date.now()
    }));

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, message) {
    const attachment = ws.deserializeAttachment();
    const connectionId = attachment?.id;

    if (!connectionId) {
      ws.send(JSON.stringify({ type: 'error', message: 'Invalid connection' }));
      return;
    }

    try {
      const data = JSON.parse(message);

      switch (data.type) {
        case 'ping':
          ws.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }));
          break;

        case 'subscribe':
          this.handleSubscribe(connectionId, data.channels);
          break;

        case 'unsubscribe':
          this.handleUnsubscribe(connectionId, data.channels);
          break;

        case 'publish':
          this.handlePublish(connectionId, data.channel, data.message);
          break;

        case 'history':
          this.handleHistory(connectionId, data.channel, data.limit);
          break;

        case 'typing':
          this.handleTyping(connectionId, data.channel, data.isTyping);
          break;

        case 'presence':
          this.handlePresence(connectionId, data);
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
    const connectionId = attachment?.id;

    if (connectionId) {
      this.removeConnection(connectionId);
    }
  }

  async webSocketError(ws, error) {
    console.error('WebSocket error:', error);
    const attachment = ws.deserializeAttachment();
    if (attachment?.id) {
      this.removeConnection(attachment.id);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Subscription Management
  // ─────────────────────────────────────────────────────────────────────────────

  handleSubscribe(connectionId, channels) {
    const connection = this.connections.get(connectionId);
    if (!connection) return;

    const subscribed = [];
    for (const channel of channels) {
      // Validate channel access (could add permission checks here)
      if (this.canSubscribe(connection, channel)) {
        this.subscribeToChannel(connectionId, channel);
        subscribed.push(channel);
      }
    }

    connection.ws.send(JSON.stringify({
      type: 'subscribed',
      channels: subscribed
    }));
  }

  handleUnsubscribe(connectionId, channels) {
    const connection = this.connections.get(connectionId);
    if (!connection) return;

    for (const channel of channels) {
      this.unsubscribeFromChannel(connectionId, channel);
    }

    connection.ws.send(JSON.stringify({
      type: 'unsubscribed',
      channels
    }));
  }

  subscribeToChannel(connectionId, channel) {
    if (!this.channels.has(channel)) {
      this.channels.set(channel, new Set());
    }
    this.channels.get(channel).add(connectionId);

    const connection = this.connections.get(connectionId);
    if (connection) {
      connection.subscriptions.add(channel);
    }
  }

  unsubscribeFromChannel(connectionId, channel) {
    const channelSubs = this.channels.get(channel);
    if (channelSubs) {
      channelSubs.delete(connectionId);
      if (channelSubs.size === 0) {
        this.channels.delete(channel);
      }
    }

    const connection = this.connections.get(connectionId);
    if (connection) {
      connection.subscriptions.delete(channel);
    }
  }

  canSubscribe(connection, channel) {
    // Public channels
    if (channel.startsWith('public:')) return true;
    if (channel.startsWith('app:')) return true;

    // User's own channel
    if (channel === `user:${connection.userId}`) return true;

    // Private channels require authorization (implement as needed)
    if (channel.startsWith('private:')) {
      // Could check permissions here
      return !!connection.userId;
    }

    // Presence channels
    if (channel.startsWith('presence:')) {
      return !!connection.userId;
    }

    return true; // Default allow
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Message Publishing
  // ─────────────────────────────────────────────────────────────────────────────

  handlePublish(connectionId, channel, message) {
    const connection = this.connections.get(connectionId);
    if (!connection) return;

    // Check if user can publish to this channel
    if (!this.canPublish(connection, channel)) {
      connection.ws.send(JSON.stringify({
        type: 'error',
        message: 'Not authorized to publish to this channel'
      }));
      return;
    }

    const event = {
      type: 'message',
      channel,
      message,
      sender: connection.userId || 'anonymous',
      timestamp: Date.now()
    };

    this.publishToChannel(channel, event, connectionId);

    // Store in history
    this.addToHistory(channel, event);
  }

  publishToChannel(channel, event, excludeConnectionId = null) {
    const subscribers = this.channels.get(channel);
    if (!subscribers) return;

    const payload = JSON.stringify(event);
    for (const connId of subscribers) {
      if (connId === excludeConnectionId) continue;

      const conn = this.connections.get(connId);
      if (conn?.ws) {
        try {
          conn.ws.send(payload);
        } catch (error) {
          console.error(`Error sending to ${connId}:`, error);
        }
      }
    }
  }

  canPublish(connection, channel) {
    // Anyone can publish to public channels
    if (channel.startsWith('public:')) return true;

    // Users can publish to their own channel
    if (channel === `user:${connection.userId}`) return true;

    // Private channels require auth
    if (channel.startsWith('private:')) {
      return !!connection.userId;
    }

    // App channels are broadcast-only (server-side)
    if (channel.startsWith('app:')) return false;

    return true;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // History & Typing
  // ─────────────────────────────────────────────────────────────────────────────

  handleHistory(connectionId, channel, limit = 50) {
    const connection = this.connections.get(connectionId);
    if (!connection) return;

    const history = this.channelHistory.get(channel) || [];
    const messages = history.slice(-Math.min(limit, this.maxHistoryPerChannel));

    connection.ws.send(JSON.stringify({
      type: 'history',
      channel,
      messages
    }));
  }

  addToHistory(channel, event) {
    if (!this.channelHistory.has(channel)) {
      this.channelHistory.set(channel, []);
    }

    const history = this.channelHistory.get(channel);
    history.push(event);

    // Trim to max size
    if (history.length > this.maxHistoryPerChannel) {
      history.shift();
    }
  }

  handleTyping(connectionId, channel, isTyping) {
    const connection = this.connections.get(connectionId);
    if (!connection || !connection.userId) return;

    this.publishToChannel(channel, {
      type: 'typing',
      channel,
      userId: connection.userId,
      isTyping,
      timestamp: Date.now()
    }, connectionId);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Presence
  // ─────────────────────────────────────────────────────────────────────────────

  handlePresence(connectionId, data) {
    const connection = this.connections.get(connectionId);
    if (!connection || !connection.userId) return;

    const presenceEvent = {
      type: 'presence',
      userId: connection.userId,
      status: data.status || 'online',
      metadata: data.metadata || {},
      timestamp: Date.now()
    };

    // Broadcast to all presence channels the user is in
    for (const channel of connection.subscriptions) {
      if (channel.startsWith('presence:')) {
        this.publishToChannel(channel, presenceEvent);
      }
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // REST API Handlers
  // ─────────────────────────────────────────────────────────────────────────────

  async broadcast(request) {
    const data = await request.json();
    const { message, excludeUsers = [] } = data;

    const event = {
      type: 'broadcast',
      message,
      timestamp: Date.now()
    };

    const payload = JSON.stringify(event);
    let sent = 0;

    for (const [, connection] of this.connections) {
      if (!excludeUsers.includes(connection.userId)) {
        try {
          connection.ws.send(payload);
          sent++;
        } catch (error) {
          console.error('Broadcast error:', error);
        }
      }
    }

    return new Response(JSON.stringify({ sent }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  async sendToUser(request) {
    const data = await request.json();
    const { userId, message } = data;

    const connectionIds = this.userConnections.get(userId);
    if (!connectionIds || connectionIds.size === 0) {
      return new Response(JSON.stringify({ sent: 0, error: 'User not connected' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const event = {
      type: 'message',
      channel: `user:${userId}`,
      message,
      timestamp: Date.now()
    };

    const payload = JSON.stringify(event);
    let sent = 0;

    for (const connId of connectionIds) {
      const connection = this.connections.get(connId);
      if (connection?.ws) {
        try {
          connection.ws.send(payload);
          sent++;
        } catch (error) {
          console.error(`Error sending to user ${userId}:`, error);
        }
      }
    }

    return new Response(JSON.stringify({ sent }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  async sendToChannel(request) {
    const data = await request.json();
    const { channel, message } = data;

    const event = {
      type: 'message',
      channel,
      message,
      sender: 'system',
      timestamp: Date.now()
    };

    this.publishToChannel(channel, event);
    this.addToHistory(channel, event);

    const subscriberCount = this.channels.get(channel)?.size || 0;

    return new Response(JSON.stringify({ sent: subscriberCount }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  async getChannelHistory(request) {
    const url = new URL(request.url);
    const channel = url.searchParams.get('channel');
    const limit = parseInt(url.searchParams.get('limit') || '50');

    const history = this.channelHistory.get(channel) || [];
    const messages = history.slice(-Math.min(limit, this.maxHistoryPerChannel));

    return new Response(JSON.stringify({ channel, messages }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  async listConnections(request) {
    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');
    const app = url.searchParams.get('app');

    const connections = [];

    for (const [id, conn] of this.connections) {
      if (userId && conn.userId !== userId) continue;
      if (app && conn.app !== app) continue;

      connections.push({
        id,
        userId: conn.userId,
        app: conn.app,
        connectedAt: conn.connectedAt,
        subscriptions: Array.from(conn.subscriptions)
      });
    }

    return new Response(JSON.stringify({ connections, count: connections.length }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  async getStats(request) {
    const stats = {
      totalConnections: this.connections.size,
      uniqueUsers: this.userConnections.size,
      totalChannels: this.channels.size,
      channelStats: {}
    };

    for (const [channel, subs] of this.channels) {
      stats.channelStats[channel] = subs.size;
    }

    return new Response(JSON.stringify(stats), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  async kickConnection(request) {
    const data = await request.json();
    const { connectionId, reason = 'Kicked by admin' } = data;

    const connection = this.connections.get(connectionId);
    if (connection?.ws) {
      connection.ws.send(JSON.stringify({
        type: 'kicked',
        reason,
        timestamp: Date.now()
      }));
      connection.ws.close(1000, reason);
    }

    this.removeConnection(connectionId);

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Helper Methods
  // ─────────────────────────────────────────────────────────────────────────────

  removeConnection(connectionId) {
    const connection = this.connections.get(connectionId);
    if (!connection) return;

    // Remove from user connections
    if (connection.userId) {
      const userConns = this.userConnections.get(connection.userId);
      if (userConns) {
        userConns.delete(connectionId);
        if (userConns.size === 0) {
          this.userConnections.delete(connection.userId);
        }
      }
    }

    // Remove from all channels
    for (const channel of connection.subscriptions) {
      this.unsubscribeFromChannel(connectionId, channel);
    }

    // Remove connection
    this.connections.delete(connectionId);
  }
}

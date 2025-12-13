// ═══════════════════════════════════════════════════════════════════════════════
// NOIZY.AI — Monitoring & Logging Service
// Observability, metrics, and alerting
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Monitoring Service - handles logging, metrics, and alerts
 */
export class MonitoringService {
  constructor(env) {
    this.env = env;
    this.serviceName = 'heaven';
    this.environment = env.ENVIRONMENT || 'development';
    this.logLevel = this.getLogLevel(env.LOG_LEVEL || 'info');
  }

  getLogLevel(level) {
    const levels = { debug: 0, info: 1, warn: 2, error: 3 };
    return levels[level] || 1;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Logging
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Log a message with structured data
   */
  log(level, message, data = {}) {
    const levels = { debug: 0, info: 1, warn: 2, error: 3 };

    if (levels[level] < this.logLevel) {
      return;
    }

    const logEntry = {
      timestamp: new Date().toISOString(),
      level,
      service: this.serviceName,
      environment: this.environment,
      message,
      ...data
    };

    // Output to console (captured by Cloudflare logs)
    console[level === 'debug' ? 'log' : level](JSON.stringify(logEntry));

    // Send to analytics queue for persistent storage
    if (this.env.QUEUE_ANALYTICS && level !== 'debug') {
      this.env.QUEUE_ANALYTICS.send({
        type: 'log',
        entry: logEntry
      }).catch(() => { }); // Don't fail on queue errors
    }

    return logEntry;
  }

  debug(message, data) {
    return this.log('debug', message, data);
  }

  info(message, data) {
    return this.log('info', message, data);
  }

  warn(message, data) {
    return this.log('warn', message, data);
  }

  error(message, data) {
    return this.log('error', message, data);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Request Logging
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Log an HTTP request
   */
  logRequest(request, response, duration) {
    const url = new URL(request.url);

    const logData = {
      type: 'request',
      method: request.method,
      path: url.pathname,
      status: response.status,
      duration,
      ip: request.headers.get('CF-Connecting-IP'),
      userAgent: request.headers.get('User-Agent'),
      country: request.headers.get('CF-IPCountry'),
      rayId: request.headers.get('CF-Ray')
    };

    // Log based on status code
    if (response.status >= 500) {
      this.error('Server error', logData);
    } else if (response.status >= 400) {
      this.warn('Client error', logData);
    } else {
      this.info('Request', logData);
    }

    return logData;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Metrics
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Record a metric
   */
  async recordMetric(name, value, tags = {}) {
    const metric = {
      name,
      value,
      tags: {
        service: this.serviceName,
        environment: this.environment,
        ...tags
      },
      timestamp: Date.now()
    };

    // Store in KV for quick aggregation
    const key = `metric:${name}:${Date.now()}`;
    await this.env.KV_METRICS?.put(key, JSON.stringify(metric), {
      expirationTtl: 86400 // 24 hours
    });

    // Queue for persistent storage
    if (this.env.QUEUE_ANALYTICS) {
      await this.env.QUEUE_ANALYTICS.send({
        type: 'metric',
        metric
      });
    }

    return metric;
  }

  /**
   * Increment a counter
   */
  async incrementCounter(name, increment = 1, tags = {}) {
    return this.recordMetric(name, increment, { type: 'counter', ...tags });
  }

  /**
   * Record a histogram/timing
   */
  async recordTiming(name, durationMs, tags = {}) {
    return this.recordMetric(name, durationMs, { type: 'timing', ...tags });
  }

  /**
   * Record a gauge value
   */
  async recordGauge(name, value, tags = {}) {
    return this.recordMetric(name, value, { type: 'gauge', ...tags });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Event Tracking
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Track an event
   */
  async trackEvent(eventName, properties = {}, context = {}) {
    const event = {
      name: eventName,
      properties,
      context: {
        service: this.serviceName,
        environment: this.environment,
        ...context
      },
      timestamp: new Date().toISOString()
    };

    // Queue for analytics processing
    if (this.env.QUEUE_ANALYTICS) {
      await this.env.QUEUE_ANALYTICS.send({
        type: 'event',
        event
      });
    }

    return event;
  }

  /**
   * Track page view
   */
  async trackPageView(path, userId, sessionId, metadata = {}) {
    return this.trackEvent('page_view', {
      path,
      ...metadata
    }, {
      userId,
      sessionId
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Error Tracking
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Track an error
   */
  async trackError(error, context = {}) {
    const errorData = {
      name: error.name,
      message: error.message,
      stack: error.stack,
      ...context
    };

    this.error('Exception caught', errorData);

    // Store for error aggregation
    const fingerprint = this.generateErrorFingerprint(error);

    if (this.env.QUEUE_ANALYTICS) {
      await this.env.QUEUE_ANALYTICS.send({
        type: 'error',
        error: errorData,
        fingerprint
      });
    }

    return errorData;
  }

  /**
   * Generate fingerprint for error grouping
   */
  generateErrorFingerprint(error) {
    const str = `${error.name}:${error.message}:${error.stack?.split('\n')[1] || ''}`;
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString(16);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Alerting
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Send an alert
   */
  async alert(title, message, severity = 'warning', metadata = {}) {
    const alert = {
      title,
      message,
      severity, // 'info', 'warning', 'error', 'critical'
      service: this.serviceName,
      environment: this.environment,
      metadata,
      timestamp: new Date().toISOString()
    };

    // Log the alert
    const logMethod = severity === 'critical' || severity === 'error' ? 'error' : 'warn';
    this[logMethod](`Alert: ${title}`, { message, severity, metadata });

    // Send to Slack for critical/error alerts
    if ((severity === 'critical' || severity === 'error') && this.env.SLACK_WEBHOOK_URL) {
      await this.sendSlackAlert(alert);
    }

    return alert;
  }

  /**
   * Send alert to Slack
   */
  async sendSlackAlert(alert) {
    const colors = {
      info: '#36a64f',
      warning: '#ffcc00',
      error: '#ff6600',
      critical: '#ff0000'
    };

    const payload = {
      attachments: [{
        color: colors[alert.severity] || colors.warning,
        title: `[${alert.severity.toUpperCase()}] ${alert.title}`,
        text: alert.message,
        fields: [
          { title: 'Service', value: alert.service, short: true },
          { title: 'Environment', value: alert.environment, short: true }
        ],
        footer: 'NOIZY.AI Monitoring',
        ts: Math.floor(Date.now() / 1000)
      }]
    };

    try {
      await fetch(this.env.SLACK_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (error) {
      this.error('Failed to send Slack alert', { error: error.message });
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Health Checks
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Run health checks
   */
  async runHealthChecks() {
    const checks = {
      timestamp: new Date().toISOString(),
      status: 'healthy',
      checks: {}
    };

    // Check D1 databases
    try {
      if (this.env.DB_USERS) {
        await this.env.DB_USERS.prepare('SELECT 1').first();
        checks.checks.db_users = { status: 'healthy' };
      }
    } catch (error) {
      checks.checks.db_users = { status: 'unhealthy', error: error.message };
      checks.status = 'degraded';
    }

    // Check KV
    try {
      if (this.env.KV_SESSIONS) {
        await this.env.KV_SESSIONS.get('health_check');
        checks.checks.kv = { status: 'healthy' };
      }
    } catch (error) {
      checks.checks.kv = { status: 'unhealthy', error: error.message };
      checks.status = 'degraded';
    }

    // Check AI
    try {
      if (this.env.AI) {
        // Light check - just verify binding exists
        checks.checks.ai = { status: 'healthy' };
      }
    } catch (error) {
      checks.checks.ai = { status: 'unhealthy', error: error.message };
      checks.status = 'degraded';
    }

    return checks;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Performance Monitoring
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Create a performance timer
   */
  createTimer(name) {
    const start = performance.now();
    return {
      name,
      start,
      end: async (tags = {}) => {
        const duration = performance.now() - start;
        await this.recordTiming(name, duration, tags);
        return duration;
      }
    };
  }

  /**
   * Wrap a function with timing
   */
  withTiming(name, fn) {
    return async (...args) => {
      const timer = this.createTimer(name);
      try {
        const result = await fn(...args);
        await timer.end({ status: 'success' });
        return result;
      } catch (error) {
        await timer.end({ status: 'error' });
        throw error;
      }
    };
  }
}

/**
 * Create monitoring service instance
 */
export function createMonitoringService(env) {
  return new MonitoringService(env);
}

/**
 * Request logging middleware
 */
export function requestLoggingMiddleware(env) {
  const monitoring = createMonitoringService(env);

  return async (request, response, next) => {
    const start = performance.now();

    try {
      const result = await next();
      const duration = performance.now() - start;
      monitoring.logRequest(request, result, duration);
      return result;
    } catch (error) {
      const duration = performance.now() - start;
      monitoring.trackError(error, {
        path: new URL(request.url).pathname,
        method: request.method
      });
      throw error;
    }
  };
}

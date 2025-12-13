// ═══════════════════════════════════════════════════════════════════════════════
// NOIZY.AI — Communications Service
// Email, SMS, push notifications, and webhooks
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Communications Service - handles all outbound communications
 */
export class CommunicationsService {
  constructor(env) {
    this.env = env;

    // Email config (using Cloudflare Email Workers or external provider)
    this.emailFrom = 'hello@noizy.ai';
    this.emailReplyTo = 'support@noizy.ai';

    // SMS config (Twilio)
    this.twilioAccountSid = env.TWILIO_ACCOUNT_SID;
    this.twilioAuthToken = env.TWILIO_AUTH_TOKEN;
    this.twilioPhoneNumber = env.TWILIO_PHONE_NUMBER;

    // Slack webhook
    this.slackWebhookUrl = env.SLACK_WEBHOOK_URL;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Email
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Send an email
   */
  async sendEmail(to, subject, content, options = {}) {
    const email = {
      to,
      from: options.from || this.emailFrom,
      replyTo: options.replyTo || this.emailReplyTo,
      subject,
      html: this.wrapEmailTemplate(content, options.template),
      text: options.text || this.htmlToText(content)
    };

    // Queue for async sending
    if (this.env.QUEUE_EMAIL) {
      await this.env.QUEUE_EMAIL.send({
        type: 'send_email',
        email,
        timestamp: Date.now()
      });
      return { queued: true };
    }

    // Direct send (fallback)
    return this.sendEmailDirect(email);
  }

  /**
   * Send email directly via API
   */
  async sendEmailDirect(email) {
    // Using Mailgun, SendGrid, or similar
    // This is a placeholder - implement with your email provider
    console.log('Sending email:', email.to, email.subject);

    // Example with Mailgun:
    // const response = await fetch(`https://api.mailgun.net/v3/${domain}/messages`, {
    //   method: 'POST',
    //   headers: { 'Authorization': `Basic ${btoa(`api:${this.mailgunApiKey}`)}` },
    //   body: new URLSearchParams(email)
    // });

    return { sent: true, to: email.to };
  }

  /**
   * Wrap content in email template
   */
  wrapEmailTemplate(content, template = 'default') {
    const templates = {
      default: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background: #0a0a0f; color: #ffffff; }
            .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .logo { font-size: 28px; font-weight: bold; color: #9945ff; }
            .content { background: #1a1a2e; border-radius: 12px; padding: 30px; }
            .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #666; }
            a { color: #9945ff; }
            .button { display: inline-block; background: linear-gradient(135deg, #9945ff, #ff3366); color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">NOIZY.AI</div>
            </div>
            <div class="content">
              ${content}
            </div>
            <div class="footer">
              <p>NOIZY.AI - Nobody Died. Everybody LIVES Here.</p>
              <p><a href="https://noizy.ai">noizy.ai</a></p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    return templates[template] || templates.default;
  }

  /**
   * Convert HTML to plain text
   */
  htmlToText(html) {
    return html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>/gi, '\n\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .trim();
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Email Templates
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Send welcome email
   */
  async sendWelcomeEmail(user) {
    return this.sendEmail(user.email, 'Welcome to NOIZY.AI! 🚀', `
      <h2>Welcome aboard, ${user.displayName || user.username || 'friend'}!</h2>
      <p>You've just joined the NOIZY.AI galaxy - a universe of AI-powered products built with love.</p>
      <p>Here's what you can explore:</p>
      <ul>
        <li><strong>NOIZYVOX</strong> - Voice AI with 75/25 artist split</li>
        <li><strong>FishyBooks</strong> - Magical audiobooks for children</li>
        <li><strong>NOIZYLAB</strong> - $89 flat-rate computer repair</li>
        <li><strong>CodeMaster</strong> - Voice-first coding</li>
        <li><strong>LifeLuv</strong> - Your wellness companion</li>
      </ul>
      <p style="text-align: center; margin-top: 30px;">
        <a href="https://noizy.ai" class="button">Explore the Galaxy</a>
      </p>
    `);
  }

  /**
   * Send password reset email
   */
  async sendPasswordResetEmail(user, resetToken, resetUrl) {
    return this.sendEmail(user.email, 'Reset Your Password', `
      <h2>Password Reset Request</h2>
      <p>We received a request to reset your password. Click the button below to create a new password:</p>
      <p style="text-align: center; margin: 30px 0;">
        <a href="${resetUrl}?token=${resetToken}" class="button">Reset Password</a>
      </p>
      <p style="font-size: 14px; color: #888;">This link expires in 1 hour. If you didn't request this, you can safely ignore this email.</p>
    `);
  }

  /**
   * Send order confirmation email
   */
  async sendOrderConfirmationEmail(user, order) {
    const itemsList = order.items.map(item =>
      `<li>${item.name} x ${item.quantity} - $${item.total.toFixed(2)}</li>`
    ).join('');

    return this.sendEmail(user.email, `Order Confirmed - ${order.orderNumber}`, `
      <h2>Order Confirmed! 🎉</h2>
      <p>Thanks for your order, ${user.displayName || 'friend'}!</p>
      <div style="background: #0a0a0f; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <p><strong>Order Number:</strong> ${order.orderNumber}</p>
        <p><strong>Items:</strong></p>
        <ul>${itemsList}</ul>
        <hr style="border: none; border-top: 1px solid #333; margin: 15px 0;">
        <p><strong>Total:</strong> $${order.total.toFixed(2)} ${order.currency.toUpperCase()}</p>
      </div>
      <p style="text-align: center;">
        <a href="https://noizy.ai/orders/${order.id}" class="button">View Order</a>
      </p>
    `);
  }

  /**
   * Send repair status update email
   */
  async sendRepairStatusEmail(customer, ticket, newStatus) {
    const statusMessages = {
      received: 'We\'ve received your device and it\'s in our queue!',
      diagnosing: 'Our tech team is diagnosing your device now.',
      waiting_approval: 'We\'ve completed diagnosis. Please review and approve the repair.',
      in_repair: 'Your repair is in progress! 🔧',
      testing: 'Repair complete! We\'re running final tests.',
      ready_pickup: 'Great news! Your device is ready for pickup! 🎉',
      completed: 'Your repair has been completed. Thanks for choosing NOIZYLAB!'
    };

    return this.sendEmail(customer.email, `Repair Update - ${ticket.ticketNumber}`, `
      <h2>Repair Status Update</h2>
      <p>Hi ${customer.name},</p>
      <p>${statusMessages[newStatus] || `Your repair status is now: ${newStatus}`}</p>
      <div style="background: #0a0a0f; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <p><strong>Ticket:</strong> ${ticket.ticketNumber}</p>
        <p><strong>Device:</strong> ${ticket.deviceBrand} ${ticket.deviceModel}</p>
        <p><strong>Status:</strong> ${newStatus.replace(/_/g, ' ').toUpperCase()}</p>
      </div>
      <p style="text-align: center;">
        <a href="https://noizylab.ca/repair/${ticket.id}" class="button">Track Repair</a>
      </p>
    `);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // SMS (Twilio)
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Send SMS via Twilio
   */
  async sendSMS(to, message) {
    if (!this.twilioAccountSid || !this.twilioAuthToken) {
      console.log('SMS not configured, skipping:', to);
      return { sent: false, reason: 'not_configured' };
    }

    const url = `https://api.twilio.com/2010-04-01/Accounts/${this.twilioAccountSid}/Messages.json`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${btoa(`${this.twilioAccountSid}:${this.twilioAuthToken}`)}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({
        To: to,
        From: this.twilioPhoneNumber,
        Body: message
      })
    });

    const result = await response.json();

    if (!response.ok) {
      console.error('SMS send failed:', result);
      return { sent: false, error: result.message };
    }

    return { sent: true, sid: result.sid };
  }

  /**
   * Send repair SMS notification
   */
  async sendRepairSMS(customer, ticket, message) {
    if (!customer.phone) return { sent: false, reason: 'no_phone' };

    const smsMessage = `NOIZYLAB: ${message} Ticket: ${ticket.ticketNumber}. Track: noizylab.ca/repair/${ticket.id}`;
    return this.sendSMS(customer.phone, smsMessage);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Slack Notifications
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Send Slack notification
   */
  async sendSlackNotification(message, options = {}) {
    if (!this.slackWebhookUrl) {
      console.log('Slack not configured, skipping');
      return { sent: false, reason: 'not_configured' };
    }

    const payload = {
      text: message,
      ...options
    };

    const response = await fetch(this.slackWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    return { sent: response.ok };
  }

  /**
   * Send Slack alert for important events
   */
  async sendSlackAlert(title, details, color = '#ff3366') {
    return this.sendSlackNotification(null, {
      attachments: [{
        color,
        title,
        fields: Object.entries(details).map(([title, value]) => ({
          title,
          value: String(value),
          short: true
        })),
        footer: 'NOIZY.AI',
        ts: Math.floor(Date.now() / 1000)
      }]
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Webhooks (Outbound)
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Send webhook to a registered endpoint
   */
  async sendWebhook(url, event, payload, options = {}) {
    const { secret, maxRetries = 3 } = options;

    const body = JSON.stringify({
      event,
      payload,
      timestamp: new Date().toISOString()
    });

    const headers = {
      'Content-Type': 'application/json',
      'X-NOIZY-Event': event
    };

    // Add signature if secret provided
    if (secret) {
      const signature = await this.signWebhook(body, secret);
      headers['X-NOIZY-Signature'] = signature;
    }

    // Queue for reliable delivery
    if (this.env.QUEUE_WEBHOOKS) {
      await this.env.QUEUE_WEBHOOKS.send({
        url,
        headers,
        body,
        maxRetries,
        attempt: 1,
        timestamp: Date.now()
      });
      return { queued: true };
    }

    // Direct send
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body
    });

    return {
      sent: response.ok,
      status: response.status
    };
  }

  /**
   * Sign webhook payload
   */
  async signWebhook(payload, secret) {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
    return `sha256=${Array.from(new Uint8Array(signature)).map(b => b.toString(16).padStart(2, '0')).join('')}`;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Push Notifications
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Send push notification (Web Push)
   */
  async sendPushNotification(userId, notification) {
    // Get user's push subscriptions
    const subscriptions = await this.env.KV_NOTIFICATIONS.get(`push:${userId}`, 'json');

    if (!subscriptions || subscriptions.length === 0) {
      return { sent: 0, reason: 'no_subscriptions' };
    }

    let sent = 0;
    for (const subscription of subscriptions) {
      try {
        // In real implementation, use Web Push API with VAPID
        // This is a placeholder
        console.log('Sending push to:', subscription.endpoint);
        sent++;
      } catch (error) {
        console.error('Push failed:', error);
      }
    }

    return { sent };
  }

  /**
   * Register push subscription
   */
  async registerPushSubscription(userId, subscription) {
    const key = `push:${userId}`;
    const existing = await this.env.KV_NOTIFICATIONS.get(key, 'json') || [];

    // Check if subscription already exists
    const exists = existing.some(s => s.endpoint === subscription.endpoint);
    if (!exists) {
      existing.push(subscription);
      await this.env.KV_NOTIFICATIONS.put(key, JSON.stringify(existing));
    }

    return { registered: true };
  }
}

/**
 * Create communications service instance
 */
export function createCommunicationsService(env) {
  return new CommunicationsService(env);
}

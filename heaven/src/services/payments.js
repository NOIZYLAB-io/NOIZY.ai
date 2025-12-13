// ═══════════════════════════════════════════════════════════════════════════════
// NOIZY.AI — Payments Service
// Stripe integration for payments, subscriptions, and payouts
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Payments Service - handles all payment operations
 */
export class PaymentsService {
  constructor(env) {
    this.env = env;
    this.stripeApiBase = 'https://api.stripe.com/v1';
    this.stripeSecretKey = env.STRIPE_SECRET_KEY;
    this.webhookSecret = env.STRIPE_WEBHOOK_SECRET;

    // Platform settings
    this.artistSplit = parseFloat(env.ARTIST_SPLIT || '0.75'); // 75% to artists
    this.platformSplit = parseFloat(env.PLATFORM_SPLIT || '0.25'); // 25% platform
    this.repairPrice = parseFloat(env.REPAIR_PRICE || '89'); // $89 flat rate
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Stripe API Helpers
  // ─────────────────────────────────────────────────────────────────────────────

  async stripeRequest(endpoint, method = 'GET', data = null) {
    const url = `${this.stripeApiBase}${endpoint}`;
    const options = {
      method,
      headers: {
        'Authorization': `Bearer ${this.stripeSecretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    };

    if (data) {
      options.body = new URLSearchParams(this.flattenObject(data)).toString();
    }

    const response = await fetch(url, options);
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error?.message || 'Stripe API error');
    }

    return result;
  }

  flattenObject(obj, prefix = '') {
    const result = {};
    for (const key in obj) {
      const newKey = prefix ? `${prefix}[${key}]` : key;
      if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
        Object.assign(result, this.flattenObject(obj[key], newKey));
      } else if (Array.isArray(obj[key])) {
        obj[key].forEach((item, index) => {
          if (typeof item === 'object') {
            Object.assign(result, this.flattenObject(item, `${newKey}[${index}]`));
          } else {
            result[`${newKey}[${index}]`] = item;
          }
        });
      } else {
        result[newKey] = obj[key];
      }
    }
    return result;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Customer Management
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Create or get Stripe customer
   */
  async getOrCreateCustomer(user) {
    // Check if customer already exists
    const existingCustomerId = await this.env.KV_SESSIONS.get(`stripe:customer:${user.id}`);
    if (existingCustomerId) {
      try {
        return await this.stripeRequest(`/customers/${existingCustomerId}`);
      } catch (error) {
        // Customer might have been deleted, create new one
      }
    }

    // Create new customer
    const customer = await this.stripeRequest('/customers', 'POST', {
      email: user.email,
      name: user.displayName || user.username,
      metadata: {
        userId: user.id,
        platform: 'noizy.ai'
      }
    });

    // Store mapping
    await this.env.KV_SESSIONS.put(`stripe:customer:${user.id}`, customer.id);

    return customer;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Checkout Sessions
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Create a checkout session for a product
   */
  async createCheckoutSession(user, items, options = {}) {
    const {
      successUrl,
      cancelUrl,
      mode = 'payment', // 'payment', 'subscription', 'setup'
      metadata = {}
    } = options;

    const customer = await this.getOrCreateCustomer(user);

    const sessionData = {
      customer: customer.id,
      mode,
      success_url: successUrl,
      cancel_url: cancelUrl,
      line_items: items.map(item => ({
        price_data: {
          currency: item.currency || 'usd',
          unit_amount: Math.round(item.price * 100), // Convert to cents
          product_data: {
            name: item.name,
            description: item.description,
            metadata: item.metadata
          }
        },
        quantity: item.quantity || 1
      })),
      metadata: {
        userId: user.id,
        ...metadata
      }
    };

    if (mode === 'subscription') {
      sessionData.line_items = items.map(item => ({
        price: item.stripePriceId,
        quantity: item.quantity || 1
      }));
    }

    return await this.stripeRequest('/checkout/sessions', 'POST', sessionData);
  }

  /**
   * Create a checkout session for NOIZYLAB repair
   */
  async createRepairCheckout(user, ticket, options = {}) {
    return this.createCheckoutSession(user, [{
      name: `NOIZYLAB Repair - ${ticket.ticketNumber}`,
      description: `Computer repair service for ${ticket.deviceBrand} ${ticket.deviceModel}`,
      price: this.repairPrice,
      currency: 'cad',
      metadata: {
        ticketId: ticket.id,
        ticketNumber: ticket.ticketNumber
      }
    }], {
      ...options,
      mode: 'payment',
      metadata: {
        type: 'repair',
        ticketId: ticket.id
      }
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Subscriptions
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Create a subscription
   */
  async createSubscription(user, priceId, options = {}) {
    const customer = await this.getOrCreateCustomer(user);

    const subscriptionData = {
      customer: customer.id,
      items: [{ price: priceId }],
      metadata: {
        userId: user.id,
        ...options.metadata
      }
    };

    if (options.trialDays) {
      subscriptionData.trial_period_days = options.trialDays;
    }

    if (options.paymentMethodId) {
      subscriptionData.default_payment_method = options.paymentMethodId;
    }

    return await this.stripeRequest('/subscriptions', 'POST', subscriptionData);
  }

  /**
   * Cancel a subscription
   */
  async cancelSubscription(subscriptionId, options = {}) {
    if (options.immediately) {
      return await this.stripeRequest(`/subscriptions/${subscriptionId}`, 'DELETE');
    }

    // Cancel at period end
    return await this.stripeRequest(`/subscriptions/${subscriptionId}`, 'POST', {
      cancel_at_period_end: true
    });
  }

  /**
   * Update a subscription
   */
  async updateSubscription(subscriptionId, updates) {
    return await this.stripeRequest(`/subscriptions/${subscriptionId}`, 'POST', updates);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Payment Intents
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Create a payment intent
   */
  async createPaymentIntent(amount, currency, options = {}) {
    const data = {
      amount: Math.round(amount * 100),
      currency,
      automatic_payment_methods: { enabled: true },
      metadata: options.metadata || {}
    };

    if (options.customerId) {
      data.customer = options.customerId;
    }

    return await this.stripeRequest('/payment_intents', 'POST', data);
  }

  /**
   * Confirm a payment intent
   */
  async confirmPaymentIntent(paymentIntentId, paymentMethodId) {
    return await this.stripeRequest(`/payment_intents/${paymentIntentId}/confirm`, 'POST', {
      payment_method: paymentMethodId
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Royalties & Payouts (NOIZYVOX)
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Calculate royalty for a voice usage
   */
  calculateRoyalty(grossAmount) {
    const artistAmount = grossAmount * this.artistSplit;
    const platformFee = grossAmount * this.platformSplit;

    return {
      grossAmount,
      artistAmount: Math.round(artistAmount * 100) / 100,
      platformFee: Math.round(platformFee * 100) / 100
    };
  }

  /**
   * Record a royalty earning
   */
  async recordRoyalty(artistUserId, usage, grossAmount) {
    const royalty = this.calculateRoyalty(grossAmount);

    const record = {
      id: crypto.randomUUID(),
      artistUserId,
      usageId: usage.id,
      ...royalty,
      status: 'pending',
      earnedAt: new Date().toISOString()
    };

    // Store in D1
    // In real implementation, insert into DB_PAYMENTS.royalties

    // Update artist's pending balance in KV for quick access
    const pendingKey = `royalty:pending:${artistUserId}`;
    const currentPending = parseFloat(await this.env.KV_ROYALTIES.get(pendingKey) || '0');
    await this.env.KV_ROYALTIES.put(pendingKey, (currentPending + royalty.artistAmount).toString());

    return record;
  }

  /**
   * Create a payout to an artist
   */
  async createPayout(artistUserId, amount, options = {}) {
    // Get artist's connected Stripe account
    const stripeAccountId = await this.env.KV_SESSIONS.get(`stripe:connect:${artistUserId}`);

    if (!stripeAccountId) {
      throw new Error('Artist has no connected payout account');
    }

    // Create transfer to connected account
    const transfer = await this.stripeRequest('/transfers', 'POST', {
      amount: Math.round(amount * 100),
      currency: options.currency || 'usd',
      destination: stripeAccountId,
      metadata: {
        artistUserId,
        type: 'royalty_payout'
      }
    });

    // Update pending balance
    const pendingKey = `royalty:pending:${artistUserId}`;
    const currentPending = parseFloat(await this.env.KV_ROYALTIES.get(pendingKey) || '0');
    await this.env.KV_ROYALTIES.put(pendingKey, Math.max(0, currentPending - amount).toString());

    return transfer;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Stripe Connect (for artist payouts)
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Create a Stripe Connect onboarding link
   */
  async createConnectOnboardingLink(user, returnUrl, refreshUrl) {
    // Check if account exists
    let accountId = await this.env.KV_SESSIONS.get(`stripe:connect:${user.id}`);

    if (!accountId) {
      // Create connected account
      const account = await this.stripeRequest('/accounts', 'POST', {
        type: 'express',
        email: user.email,
        metadata: {
          userId: user.id,
          platform: 'noizy.ai',
          type: 'artist'
        }
      });
      accountId = account.id;
      await this.env.KV_SESSIONS.put(`stripe:connect:${user.id}`, accountId);
    }

    // Create account link
    const accountLink = await this.stripeRequest('/account_links', 'POST', {
      account: accountId,
      refresh_url: refreshUrl,
      return_url: returnUrl,
      type: 'account_onboarding'
    });

    return accountLink;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Webhook Handling
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Verify webhook signature
   */
  async verifyWebhook(payload, signature) {
    const elements = signature.split(',');
    const signatureMap = {};

    for (const element of elements) {
      const [key, value] = element.split('=');
      signatureMap[key] = value;
    }

    const timestamp = signatureMap.t;
    const expectedSignature = signatureMap.v1;

    // Verify timestamp (5 minute tolerance)
    const now = Math.floor(Date.now() / 1000);
    if (Math.abs(now - parseInt(timestamp)) > 300) {
      throw new Error('Webhook timestamp too old');
    }

    // Compute expected signature
    const signedPayload = `${timestamp}.${payload}`;
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(this.webhookSecret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const signatureBytes = await crypto.subtle.sign('HMAC', key, encoder.encode(signedPayload));
    const computedSignature = Array.from(new Uint8Array(signatureBytes))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');

    if (computedSignature !== expectedSignature) {
      throw new Error('Invalid webhook signature');
    }

    return JSON.parse(payload);
  }

  /**
   * Handle webhook event
   */
  async handleWebhookEvent(event) {
    switch (event.type) {
      case 'checkout.session.completed':
        return this.handleCheckoutComplete(event.data.object);

      case 'customer.subscription.created':
      case 'customer.subscription.updated':
        return this.handleSubscriptionUpdate(event.data.object);

      case 'customer.subscription.deleted':
        return this.handleSubscriptionCanceled(event.data.object);

      case 'invoice.paid':
        return this.handleInvoicePaid(event.data.object);

      case 'invoice.payment_failed':
        return this.handleInvoicePaymentFailed(event.data.object);

      case 'transfer.created':
        return this.handleTransferCreated(event.data.object);

      default:
        console.log(`Unhandled webhook event: ${event.type}`);
    }
  }

  async handleCheckoutComplete(session) {
    const userId = session.metadata?.userId;
    const type = session.metadata?.type;

    if (type === 'repair') {
      // Update repair ticket payment status
      // In real implementation, update DB_REPAIRS.repair_tickets
      console.log(`Repair payment completed for ticket: ${session.metadata.ticketId}`);
    }

    // Send confirmation email
    // await this.env.QUEUE_EMAIL.send({ type: 'payment_confirmation', userId, session });
  }

  async handleSubscriptionUpdate(subscription) {
    const userId = subscription.metadata?.userId;
    // Update user's subscription status
    // In real implementation, update DB_PAYMENTS.subscriptions
    console.log(`Subscription updated for user: ${userId}`);
  }

  async handleSubscriptionCanceled(subscription) {
    const userId = subscription.metadata?.userId;
    // Downgrade user's access
    console.log(`Subscription canceled for user: ${userId}`);
  }

  async handleInvoicePaid(invoice) {
    console.log(`Invoice paid: ${invoice.id}`);
  }

  async handleInvoicePaymentFailed(invoice) {
    // Send payment failed notification
    console.log(`Invoice payment failed: ${invoice.id}`);
  }

  async handleTransferCreated(transfer) {
    // Record payout completion
    console.log(`Transfer created: ${transfer.id}`);
  }
}

/**
 * Create payments service instance
 */
export function createPaymentsService(env) {
  return new PaymentsService(env);
}

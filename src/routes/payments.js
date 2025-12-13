/**
 * NOIZY.ai - Payment Routes
 * Stripe integration for subscriptions and one-time payments
 */

import { Hono } from 'hono';
import { NotFoundError, ApiError } from '../middleware/errorHandler.js';
import { createPaymentIntentSchema } from '../utils/validation.js';

export const paymentRoutes = new Hono();

// Stripe helper
async function getStripe(env) {
  return {
    async request(endpoint, method = 'GET', body = null) {
      const options = {
        method,
        headers: {
          'Authorization': `Bearer ${env.STRIPE_SECRET_KEY}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      };

      if (body) {
        options.body = new URLSearchParams(body).toString();
      }

      const response = await fetch(`https://api.stripe.com/v1${endpoint}`, options);
      return response.json();
    },
  };
}

// Get subscription plans
paymentRoutes.get('/plans', async (c) => {
  const stripe = await getStripe(c.env);

  const prices = await stripe.request('/prices?active=true&expand[]=data.product');

  const plans = prices.data
    .filter(p => p.product?.active)
    .map(p => ({
      id: p.id,
      name: p.product.name,
      description: p.product.description,
      amount: p.unit_amount,
      currency: p.currency,
      interval: p.recurring?.interval,
      features: p.product.metadata?.features?.split(',') || [],
    }));

  return c.json({ plans });
});

// Get current subscription
paymentRoutes.get('/subscription', async (c) => {
  const user = c.get('user');

  // Get user's org subscription
  const subscription = await c.env.DB.prepare(`
    SELECT s.*, o.name as organization_name
    FROM subscriptions s
    JOIN organizations o ON s.organization_id = o.id
    JOIN organization_members om ON o.id = om.organization_id
    WHERE om.user_id = ? AND s.status IN ('active', 'trialing', 'past_due')
    LIMIT 1
  `).bind(user.id).first();

  if (!subscription) {
    return c.json({ subscription: null, plan: 'free' });
  }

  return c.json({
    subscription: {
      id: subscription.id,
      planId: subscription.plan_id,
      planName: subscription.plan_name,
      status: subscription.status,
      amount: subscription.amount,
      currency: subscription.currency,
      interval: subscription.interval,
      currentPeriodEnd: subscription.current_period_end,
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
    },
  });
});

// Create checkout session
paymentRoutes.post('/checkout', async (c) => {
  const user = c.get('user');
  const { priceId, organizationId, successUrl, cancelUrl } = await c.req.json();

  const stripe = await getStripe(c.env);

  // Get or create Stripe customer
  let customerId;
  const org = organizationId
    ? await c.env.DB.prepare(
        'SELECT stripe_customer_id FROM organizations WHERE id = ?'
      ).bind(organizationId).first()
    : null;

  if (org?.stripe_customer_id) {
    customerId = org.stripe_customer_id;
  } else {
    const customer = await stripe.request('/customers', 'POST', {
      email: user.email,
      name: `${user.first_name || ''} ${user.last_name || ''}`.trim(),
      metadata: {
        userId: user.id,
        organizationId: organizationId || '',
      },
    });
    customerId = customer.id;

    if (organizationId) {
      await c.env.DB.prepare(`
        UPDATE organizations SET stripe_customer_id = ? WHERE id = ?
      `).bind(customerId, organizationId).run();
    }
  }

  // Create checkout session
  const session = await stripe.request('/checkout/sessions', 'POST', {
    customer: customerId,
    mode: 'subscription',
    'line_items[0][price]': priceId,
    'line_items[0][quantity]': 1,
    success_url: successUrl || `${c.env.APP_URL}/dashboard?checkout=success`,
    cancel_url: cancelUrl || `${c.env.APP_URL}/pricing?checkout=cancelled`,
    'subscription_data[metadata][organizationId]': organizationId || '',
    'subscription_data[metadata][userId]': user.id,
  });

  return c.json({ checkoutUrl: session.url, sessionId: session.id });
});

// Create customer portal session
paymentRoutes.post('/portal', async (c) => {
  const user = c.get('user');
  const { organizationId, returnUrl } = await c.req.json();

  const org = await c.env.DB.prepare(`
    SELECT stripe_customer_id FROM organizations WHERE id = ?
  `).bind(organizationId).first();

  if (!org?.stripe_customer_id) {
    throw new ApiError('No billing account found', 400, 'NO_BILLING');
  }

  const stripe = await getStripe(c.env);

  const session = await stripe.request('/billing_portal/sessions', 'POST', {
    customer: org.stripe_customer_id,
    return_url: returnUrl || `${c.env.APP_URL}/settings/billing`,
  });

  return c.json({ portalUrl: session.url });
});

// Create payment intent (one-time payments)
paymentRoutes.post('/intents', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();
  const data = createPaymentIntentSchema.parse(body);

  const stripe = await getStripe(c.env);

  const intent = await stripe.request('/payment_intents', 'POST', {
    amount: data.amount,
    currency: data.currency || 'usd',
    description: data.description,
    'metadata[userId]': user.id,
    ...(data.metadata && Object.entries(data.metadata).reduce((acc, [k, v]) => {
      acc[`metadata[${k}]`] = v;
      return acc;
    }, {})),
  });

  return c.json({
    clientSecret: intent.client_secret,
    intentId: intent.id,
  });
});

// Get payment methods
paymentRoutes.get('/methods', async (c) => {
  const user = c.get('user');

  const methods = await c.env.DB.prepare(`
    SELECT * FROM payment_methods WHERE user_id = ?
    ORDER BY is_default DESC, created_at DESC
  `).bind(user.id).all();

  return c.json({
    methods: methods.results.map(m => ({
      id: m.id,
      type: m.type,
      brand: m.brand,
      lastFour: m.last_four,
      expMonth: m.exp_month,
      expYear: m.exp_year,
      isDefault: !!m.is_default,
    })),
  });
});

// Add payment method
paymentRoutes.post('/methods', async (c) => {
  const user = c.get('user');
  const { paymentMethodId, setDefault = false } = await c.req.json();

  const stripe = await getStripe(c.env);

  // Get payment method details
  const pm = await stripe.request(`/payment_methods/${paymentMethodId}`);

  if (pm.error) {
    throw new ApiError('Invalid payment method', 400, 'INVALID_PAYMENT_METHOD');
  }

  // Get or create customer
  let customerId;
  const existingMethod = await c.env.DB.prepare(
    'SELECT stripe_payment_method_id FROM payment_methods WHERE user_id = ? LIMIT 1'
  ).bind(user.id).first();

  if (!existingMethod) {
    const customer = await stripe.request('/customers', 'POST', {
      email: user.email,
      name: `${user.first_name || ''} ${user.last_name || ''}`.trim(),
    });
    customerId = customer.id;
  } else {
    const existingPm = await stripe.request(`/payment_methods/${existingMethod.stripe_payment_method_id}`);
    customerId = existingPm.customer;
  }

  // Attach to customer
  await stripe.request(`/payment_methods/${paymentMethodId}/attach`, 'POST', {
    customer: customerId,
  });

  // Save to database
  const methodId = crypto.randomUUID();

  if (setDefault) {
    await c.env.DB.prepare(
      'UPDATE payment_methods SET is_default = 0 WHERE user_id = ?'
    ).bind(user.id).run();
  }

  await c.env.DB.prepare(`
    INSERT INTO payment_methods (
      id, user_id, stripe_payment_method_id, type, brand,
      last_four, exp_month, exp_year, is_default
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    methodId,
    user.id,
    paymentMethodId,
    pm.type,
    pm.card?.brand,
    pm.card?.last4,
    pm.card?.exp_month,
    pm.card?.exp_year,
    setDefault ? 1 : 0
  ).run();

  return c.json({ methodId }, 201);
});

// Delete payment method
paymentRoutes.delete('/methods/:id', async (c) => {
  const user = c.get('user');
  const methodId = c.req.param('id');

  const method = await c.env.DB.prepare(`
    SELECT stripe_payment_method_id FROM payment_methods
    WHERE id = ? AND user_id = ?
  `).bind(methodId, user.id).first();

  if (!method) throw new NotFoundError('Payment method');

  const stripe = await getStripe(c.env);
  await stripe.request(`/payment_methods/${method.stripe_payment_method_id}/detach`, 'POST');

  await c.env.DB.prepare(
    'DELETE FROM payment_methods WHERE id = ?'
  ).bind(methodId).run();

  return c.json({ message: 'Payment method removed' });
});

// Get invoices
paymentRoutes.get('/invoices', async (c) => {
  const user = c.get('user');
  const { organizationId, page = 1, limit = 20 } = c.req.query();
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let sql = `
    SELECT i.* FROM invoices i
    JOIN organizations o ON i.organization_id = o.id
    JOIN organization_members om ON o.id = om.organization_id
    WHERE om.user_id = ?
  `;
  const params = [user.id];

  if (organizationId) {
    sql += ' AND i.organization_id = ?';
    params.push(organizationId);
  }

  sql += ' ORDER BY i.created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), offset);

  const invoices = await c.env.DB.prepare(sql).bind(...params).all();

  return c.json({
    invoices: invoices.results,
    pagination: { page: parseInt(page), limit: parseInt(limit) },
  });
});

// Get payments
paymentRoutes.get('/history', async (c) => {
  const user = c.get('user');
  const { page = 1, limit = 20 } = c.req.query();
  const offset = (parseInt(page) - 1) * parseInt(limit);

  const payments = await c.env.DB.prepare(`
    SELECT * FROM payments WHERE user_id = ?
    ORDER BY created_at DESC LIMIT ? OFFSET ?
  `).bind(user.id, parseInt(limit), offset).all();

  return c.json({
    payments: payments.results,
    pagination: { page: parseInt(page), limit: parseInt(limit) },
  });
});

// Cancel subscription
paymentRoutes.post('/subscription/cancel', async (c) => {
  const user = c.get('user');
  const { organizationId, cancelAtPeriodEnd = true } = await c.req.json();

  const subscription = await c.env.DB.prepare(`
    SELECT s.* FROM subscriptions s
    JOIN organization_members om ON s.organization_id = om.organization_id
    WHERE om.user_id = ? AND s.organization_id = ? AND om.role = 'owner'
  `).bind(user.id, organizationId).first();

  if (!subscription) {
    throw new ApiError('Subscription not found or no permission', 404, 'NOT_FOUND');
  }

  const stripe = await getStripe(c.env);

  if (cancelAtPeriodEnd) {
    await stripe.request(`/subscriptions/${subscription.stripe_subscription_id}`, 'POST', {
      cancel_at_period_end: 'true',
    });

    await c.env.DB.prepare(`
      UPDATE subscriptions SET cancel_at_period_end = 1 WHERE id = ?
    `).bind(subscription.id).run();
  } else {
    await stripe.request(`/subscriptions/${subscription.stripe_subscription_id}`, 'DELETE');

    await c.env.DB.prepare(`
      UPDATE subscriptions SET status = 'canceled', canceled_at = datetime('now') WHERE id = ?
    `).bind(subscription.id).run();
  }

  return c.json({ message: 'Subscription cancelled' });
});

// Usage stats
paymentRoutes.get('/usage', async (c) => {
  const user = c.get('user');
  const { organizationId, period = 'month' } = c.req.query();

  const dateFilter = period === 'month'
    ? "datetime('now', '-30 days')"
    : "datetime('now', '-7 days')";

  const usage = await c.env.DB.prepare(`
    SELECT metric, SUM(quantity) as total
    FROM usage_records
    WHERE organization_id = ? AND timestamp >= ${dateFilter}
    GROUP BY metric
  `).bind(organizationId).all();

  return c.json({
    usage: usage.results.reduce((acc, u) => {
      acc[u.metric] = u.total;
      return acc;
    }, {}),
    period,
  });
});

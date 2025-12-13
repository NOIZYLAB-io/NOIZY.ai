/**
 * ═══════════════════════════════════════════════════════════════════
 *
 *   NOIZY.AI STRIPE PAYMENT MODULE
 *
 *   Apple Pay + Stripe Integration for Cloudflare Workers
 *
 *   Features:
 *   - Stripe Payment Intents API
 *   - Apple Pay / Google Pay via Stripe Payment Request Button
 *   - Card payments fallback
 *   - Webhook handling
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════
 */

const STRIPE_API_BASE = 'https://api.stripe.com/v1';

/**
 * Creates a Stripe Payment Intent for Apple Pay / Card payments
 * @param {string} secretKey - Stripe secret key
 * @param {Object} options - Payment options
 * @returns {Promise<Object>} Payment Intent response
 */
export async function createPaymentIntent(secretKey, options) {
  const {
    amount,           // Amount in cents (e.g., 8900 for $89.00)
    currency = 'cad', // Currency code
    description,      // Payment description
    metadata = {},    // Custom metadata
    customer_email,   // Customer email for receipt
  } = options;

  const params = new URLSearchParams({
    amount: amount.toString(),
    currency,
    description,
    'automatic_payment_methods[enabled]': 'true',
    'metadata[source]': 'noizy-ai',
    ...Object.entries(metadata).reduce((acc, [k, v]) => {
      acc[`metadata[${k}]`] = v;
      return acc;
    }, {}),
  });

  if (customer_email) {
    params.append('receipt_email', customer_email);
  }

  const response = await fetch(`${STRIPE_API_BASE}/payment_intents`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new PaymentError(data.error?.message || 'Payment intent creation failed', data.error);
  }

  return data;
}

/**
 * Retrieves a Payment Intent by ID
 * @param {string} secretKey - Stripe secret key
 * @param {string} paymentIntentId - Payment Intent ID
 * @returns {Promise<Object>} Payment Intent
 */
export async function getPaymentIntent(secretKey, paymentIntentId) {
  const response = await fetch(`${STRIPE_API_BASE}/payment_intents/${paymentIntentId}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${secretKey}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new PaymentError(data.error?.message || 'Failed to retrieve payment intent', data.error);
  }

  return data;
}

/**
 * Confirms a Payment Intent (server-side confirmation)
 * @param {string} secretKey - Stripe secret key
 * @param {string} paymentIntentId - Payment Intent ID
 * @param {string} paymentMethod - Payment method ID
 * @returns {Promise<Object>} Confirmed Payment Intent
 */
export async function confirmPaymentIntent(secretKey, paymentIntentId, paymentMethod) {
  const params = new URLSearchParams({
    payment_method: paymentMethod,
  });

  const response = await fetch(`${STRIPE_API_BASE}/payment_intents/${paymentIntentId}/confirm`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new PaymentError(data.error?.message || 'Payment confirmation failed', data.error);
  }

  return data;
}

/**
 * Verifies Stripe webhook signature
 * @param {string} payload - Raw request body
 * @param {string} signature - Stripe-Signature header
 * @param {string} webhookSecret - Webhook endpoint secret
 * @returns {Promise<Object>} Verified event object
 */
export async function verifyWebhookSignature(payload, signature, webhookSecret) {
  const elements = signature.split(',').reduce((acc, part) => {
    const [key, value] = part.split('=');
    acc[key] = value;
    return acc;
  }, {});

  const timestamp = elements['t'];
  const receivedSignature = elements['v1'];

  if (!timestamp || !receivedSignature) {
    throw new PaymentError('Invalid webhook signature format');
  }

  // Verify timestamp is within tolerance (5 minutes)
  const tolerance = 300; // 5 minutes
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - parseInt(timestamp)) > tolerance) {
    throw new PaymentError('Webhook timestamp outside tolerance');
  }

  // Compute expected signature
  const signedPayload = `${timestamp}.${payload}`;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(webhookSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signatureBuffer = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(signedPayload)
  );

  const expectedSignature = Array.from(new Uint8Array(signatureBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

  if (expectedSignature !== receivedSignature) {
    throw new PaymentError('Invalid webhook signature');
  }

  return JSON.parse(payload);
}

/**
 * Custom Payment Error class
 */
export class PaymentError extends Error {
  constructor(message, stripeError = null) {
    super(message);
    this.name = 'PaymentError';
    this.stripeError = stripeError;
    this.code = stripeError?.code || 'payment_error';
  }
}

/**
 * NOIZYLAB specific: Create $89 repair booking payment
 * @param {string} secretKey - Stripe secret key
 * @param {Object} booking - Booking details
 * @returns {Promise<Object>} Payment Intent with client secret
 */
export async function createRepairPayment(secretKey, booking) {
  const {
    customerEmail,
    customerName,
    deviceType,
    issueDescription,
  } = booking;

  return createPaymentIntent(secretKey, {
    amount: 8900, // $89.00 CAD
    currency: 'cad',
    description: `NOIZYLAB CPU Repair - ${deviceType}`,
    customer_email: customerEmail,
    metadata: {
      service: 'noizylab-repair',
      customer_name: customerName,
      device_type: deviceType,
      issue: issueDescription?.substring(0, 500) || 'General repair',
    },
  });
}

/**
 * Generate Stripe.js client configuration for Apple Pay
 * @param {string} publishableKey - Stripe publishable key
 * @returns {Object} Client config
 */
export function getClientConfig(publishableKey) {
  return {
    publishableKey,
    paymentRequest: {
      country: 'CA',
      currency: 'cad',
      total: {
        label: 'NOIZYLAB Repair',
        amount: 8900, // $89.00
      },
      requestPayerName: true,
      requestPayerEmail: true,
    },
  };
}

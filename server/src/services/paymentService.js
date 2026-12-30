const crypto = require('crypto');
const config = require('../config/env');
const { fetchWithRetry, logProviderEvent } = require('../utils/httpCache');

function isRazorpayConfigured() {
  return Boolean(config.integrations.razorpayKeyId && config.integrations.razorpayKeySecret);
}

function getRazorpayAuthHeader() {
  const encoded = Buffer.from(
    `${config.integrations.razorpayKeyId}:${config.integrations.razorpayKeySecret}`
  ).toString('base64');
  return `Basic ${encoded}`;
}

async function createPaymentOrder({ amountINR, receipt, notes = {}, currency = 'INR' }) {
  if (!isRazorpayConfigured()) {
    await logProviderEvent({
      service: 'payment',
      provider: 'Razorpay',
      action: 'create_order',
      status: 'unconfigured',
      message: 'RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET not configured. No fake payment order created.',
    });
    return {
      configured: false,
      provider: 'razorpay',
      status: 'credentials_required',
      message:
        'Online checkout requires Razorpay API credentials (use rzp_test_ keys during development). No simulated charge or fake payment success will be recorded.',
      requiredEnvVars: ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET'],
      setupUrl: 'https://dashboard.razorpay.com/',
    };
  }

  const amountSubunit = Math.max(100, Math.round(Number(amountINR) * 100));
  const started = Date.now();
  const res = await fetchWithRetry(
    'https://api.razorpay.com/v1/orders',
    {
      method: 'POST',
      headers: {
        Authorization: getRazorpayAuthHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountSubunit,
        currency,
        receipt,
        notes,
      }),
    },
    { timeoutMs: 10000, retries: 1 }
  );

  const latencyMs = Date.now() - started;
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const msg = errBody?.error?.description || `Razorpay HTTP ${res.status}`;
    await logProviderEvent({ service: 'payment', provider: 'Razorpay', action: 'create_order', status: 'error', statusCode: res.status, latencyMs, message: msg });
    const err = new Error(msg);
    err.statusCode = 502;
    throw err;
  }

  const order = await res.json();
  await logProviderEvent({ service: 'payment', provider: 'Razorpay', action: 'create_order', status: 'ok', statusCode: res.status, latencyMs, message: `Order ${order.id} created` });

  return {
    configured: true,
    provider: 'razorpay',
    mode: config.integrations.razorpayKeyId.startsWith('rzp_test_') ? 'test' : 'live',
    keyId: config.integrations.razorpayKeyId, // Public key only — secret never leaves backend
    orderId: order.id,
    amountSubunit: order.amount,
    currency: order.currency,
  };
}

function verifyRazorpaySignature({ orderId, paymentId, signature }) {
  if (!isRazorpayConfigured() || !orderId || !paymentId || !signature) return false;
  const expected = crypto
    .createHmac('sha256', config.integrations.razorpayKeySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(signature)));
  } catch {
    return false;
  }
}

function verifyWebhookSignature(rawBody, signatureHeader) {
  if (!config.integrations.razorpayWebhookSecret || !signatureHeader) return false;
  const expected = crypto
    .createHmac('sha256', config.integrations.razorpayWebhookSecret)
    .update(rawBody)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(signatureHeader)));
  } catch {
    return false;
  }
}

async function createRefund({ paymentId, amountINR, notes = {} }) {
  if (!isRazorpayConfigured()) {
    return {
      configured: false,
      status: 'credentials_required',
      message: 'Razorpay refund API requires RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.',
    };
  }
  const body = { notes };
  if (amountINR && Number(amountINR) > 0) {
    body.amount = Math.round(Number(amountINR) * 100);
  }
  const res = await fetchWithRetry(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/refund`,
    {
      method: 'POST',
      headers: {
        Authorization: getRazorpayAuthHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    },
    { timeoutMs: 10000, retries: 0 }
  );
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error?.description || `Refund API HTTP ${res.status}`);
  }
  const refund = await res.json();
  await logProviderEvent({ service: 'payment', provider: 'Razorpay', action: 'refund', status: 'ok', statusCode: res.status, message: `Refund ${refund.id} initiated` });
  return { configured: true, refund };
}

module.exports = {
  isRazorpayConfigured,
  createPaymentOrder,
  verifyRazorpaySignature,
  verifyWebhookSignature,
  createRefund,
};

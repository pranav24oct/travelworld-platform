const config = require('../config/env');
const { fetchWithRetry, logProviderEvent } = require('../utils/httpCache');

let cachedToken = null;
let tokenExpiresAt = 0;

function isAmadeusConfigured() {
  return Boolean(config.integrations.amadeusClientId && config.integrations.amadeusClientSecret);
}

function getBaseUrl() {
  return config.integrations.amadeusEnv === 'production'
    ? 'https://api.amadeus.com'
    : 'https://test.api.amadeus.com';
}

async function getAccessToken() {
  if (!isAmadeusConfigured()) {
    const err = new Error('Amadeus API credentials are not configured.');
    err.code = 'CREDENTIALS_REQUIRED';
    throw err;
  }
  if (cachedToken && Date.now() < tokenExpiresAt - 60_000) {
    return cachedToken;
  }
  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: config.integrations.amadeusClientId,
    client_secret: config.integrations.amadeusClientSecret,
  });

  const started = Date.now();
  const res = await fetchWithRetry(
    `${getBaseUrl()}/v1/security/oauth2/token`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    },
    { timeoutMs: 8000, retries: 1 }
  );

  if (!res.ok) {
    await logProviderEvent({
      service: 'flight',
      provider: 'Amadeus',
      action: 'oauth2_token',
      status: 'error',
      statusCode: res.status,
      latencyMs: Date.now() - started,
      message: `OAuth token request failed with HTTP ${res.status}`,
    });
    throw new Error(`Amadeus authentication failed (HTTP ${res.status}). Verify AMADEUS_CLIENT_ID and AMADEUS_CLIENT_SECRET.`);
  }
  const data = await res.json();
  cachedToken = data.access_token;
  tokenExpiresAt = Date.now() + (data.expires_in || 1799) * 1000;
  return cachedToken;
}

async function amadeusGet(path, params = {}, service = 'flight', action = 'get') {
  const token = await getAccessToken();
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  });
  const url = `${getBaseUrl()}${path}?${qs.toString()}`;
  const started = Date.now();
  const res = await fetchWithRetry(url, { headers: { Authorization: `Bearer ${token}` } }, { timeoutMs: 10000, retries: 1 });
  const latencyMs = Date.now() - started;

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const detail = errBody?.errors?.[0]?.detail || `HTTP ${res.status}`;
    await logProviderEvent({ service, provider: 'Amadeus', action, status: res.status === 429 ? 'rate_limited' : 'error', statusCode: res.status, latencyMs, message: detail });
    const err = new Error(detail);
    err.statusCode = res.status >= 400 && res.status < 500 ? res.status : 502;
    throw err;
  }

  await logProviderEvent({ service, provider: 'Amadeus', action, status: 'ok', statusCode: res.status, latencyMs, message: 'Live response received' });
  return res.json();
}

async function amadeusPost(path, payload, service = 'flight', action = 'post') {
  const token = await getAccessToken();
  const url = `${getBaseUrl()}${path}`;
  const started = Date.now();
  const res = await fetchWithRetry(
    url,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    },
    { timeoutMs: 12000, retries: 0 }
  );
  const latencyMs = Date.now() - started;

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const detail = errBody?.errors?.[0]?.detail || `HTTP ${res.status}`;
    await logProviderEvent({ service, provider: 'Amadeus', action, status: res.status === 429 ? 'rate_limited' : 'error', statusCode: res.status, latencyMs, message: detail });
    const err = new Error(detail);
    err.statusCode = res.status >= 400 && res.status < 500 ? res.status : 502;
    throw err;
  }

  await logProviderEvent({ service, provider: 'Amadeus', action, status: 'ok', statusCode: res.status, latencyMs, message: 'Live POST completed' });
  return res.json();
}

module.exports = {
  isAmadeusConfigured,
  getBaseUrl,
  amadeusGet,
  amadeusPost,
};

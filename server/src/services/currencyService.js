const config = require('../config/env');
const { TtlCache, fetchWithRetry, logProviderEvent } = require('../utils/httpCache');

const rateCache = new TtlCache(3600); // 1 hour cache for FX rates
const SUPPORTED_CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD', 'THB', 'JPY', 'MYR', 'CHF', 'IDR'];

async function getExchangeRates(base = 'INR') {
  const cleanBase = SUPPORTED_CURRENCIES.includes(String(base).toUpperCase())
    ? String(base).toUpperCase()
    : 'INR';

  const cacheKey = `fx_${cleanBase}`;
  const hit = rateCache.get(cacheKey);
  if (hit) {
    return { ...hit.value, fromCache: true };
  }

  const started = Date.now();
  try {
    const targets = SUPPORTED_CURRENCIES.filter((c) => c !== cleanBase).join(',');
    const url = `${config.integrations.currencyApiBaseUrl.replace(/\/$/, '')}/latest?from=${cleanBase}&to=${targets}`;
    const res = await fetchWithRetry(url, {}, { timeoutMs: 6000, retries: 1 });
    if (!res.ok) {
      throw new Error(`Currency API HTTP ${res.status}`);
    }
    const data = await res.json();
    const payload = {
      source: 'frankfurter_live_ecb',
      isLive: true,
      base: cleanBase,
      date: data.date,
      lastCheckedAt: new Date().toISOString(),
      rates: { [cleanBase]: 1, ...(data.rates || {}) },
      supportedCurrencies: SUPPORTED_CURRENCIES,
    };
    rateCache.set(cacheKey, payload);
    await logProviderEvent({
      service: 'currency',
      provider: 'Frankfurter ECB',
      action: 'exchange_rates',
      status: 'ok',
      statusCode: res.status,
      latencyMs: Date.now() - started,
      message: `Fetched FX rates for base ${cleanBase}`,
    });
    return payload;
  } catch (err) {
    await logProviderEvent({
      service: 'currency',
      provider: 'Frankfurter ECB',
      action: 'exchange_rates',
      status: 'error',
      latencyMs: Date.now() - started,
      message: err.message,
    });
    return {
      source: 'unavailable',
      isLive: false,
      base: cleanBase,
      lastCheckedAt: new Date().toISOString(),
      rates: { [cleanBase]: 1 },
      supportedCurrencies: SUPPORTED_CURRENCIES,
      message: 'Live exchange-rate service is currently unreachable. Showing prices in base currency.',
    };
  }
}

async function convertAmount(amount, from = 'INR', to = 'USD') {
  const num = Number(amount) || 0;
  const f = String(from).toUpperCase();
  const t = String(to).toUpperCase();
  if (f === t) return { amount: num, from: f, to: t, rate: 1, isLive: true };
  const fx = await getExchangeRates(f);
  const rate = fx.rates?.[t];
  if (!rate) {
    return { amount: num, from: f, to: f, rate: 1, isLive: false, message: `Live rate for ${t} unavailable.` };
  }
  return {
    amount: Math.round(num * rate * 100) / 100,
    from: f,
    to: t,
    rate,
    date: fx.date,
    isLive: fx.isLive,
    lastCheckedAt: fx.lastCheckedAt,
  };
}

module.exports = { getExchangeRates, convertAmount, SUPPORTED_CURRENCIES };

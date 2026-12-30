const ProviderLog = require('../models/ProviderLog');

// In-memory TTL cache for expensive provider lookups (never used as confirmed checkout price!)
class TtlCache {
  constructor(defaultTtlSeconds = 180) {
    this.store = new Map();
    this.defaultTtlMs = defaultTtlSeconds * 1000;
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry;
  }

  set(key, value, ttlSeconds) {
    const ttlMs = (ttlSeconds || this.defaultTtlMs / 1000) * 1000;
    this.store.set(key, {
      value,
      cachedAt: new Date().toISOString(),
      expiresAt: Date.now() + ttlMs,
    });
  }

  size() {
    return this.store.size;
  }
}

async function fetchWithRetry(url, options = {}, { timeoutMs = 8000, retries = 1 } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timer);
      if (res.status >= 500 && attempt < retries) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        continue;
      }
      return res;
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      }
    }
  }
  throw lastErr;
}

async function logProviderEvent({ service, provider, action, status, statusCode = null, latencyMs = 0, message = '', meta = null }) {
  try {
    // Ensure we never log secrets or tokens
    const safeMessage = String(message || '').replace(/(Bearer\s+|secret|password|key=)[^\s&]+/gi, '[REDACTED]');
    await ProviderLog.create({
      service,
      provider,
      action,
      status,
      statusCode,
      latencyMs,
      message: safeMessage.slice(0, 500),
      meta,
    });
  } catch {
    // Avoid failing main request if logging fails
  }
}

module.exports = { TtlCache, fetchWithRetry, logProviderEvent };

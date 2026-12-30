const { TtlCache, fetchWithRetry, logProviderEvent } = require('../utils/httpCache');

const countryCache = new TtlCache(86400); // 24h

async function getLiveCountryInfo(countryName) {
  if (!countryName) return null;
  const key = String(countryName).trim().toLowerCase();
  const hit = countryCache.get(key);
  if (hit) return hit.value;

  const started = Date.now();
  try {
    const res = await fetchWithRetry(
      `https://restcountries.com/v3.1/name/${encodeURIComponent(countryName)}?fullText=true&fields=name,cca2,currencies,languages,timezones,idd,flags,capital`,
      {},
      { timeoutMs: 5000, retries: 1 }
    );
    if (!res.ok) return null;
    const arr = await res.json();
    const c = arr?.[0];
    if (!c) return null;
    const currencyCode = Object.keys(c.currencies || {})[0] || '';
    const currency = currencyCode ? `${currencyCode} (${c.currencies[currencyCode]?.symbol || ''})` : '';
    const info = {
      source: 'restcountries_live',
      isLive: true,
      name: c.name?.common || countryName,
      code: c.cca2 || '',
      capital: c.capital?.[0] || '',
      currency,
      currencyCode,
      languages: Object.values(c.languages || {}).slice(0, 3),
      callingCode: c.idd?.root ? `${c.idd.root}${(c.idd.suffixes || [])[0] || ''}` : '',
      timezone: c.timezones?.[0] || '',
      flagUrl: c.flags?.png || '',
    };
    countryCache.set(key, info);
    await logProviderEvent({
      service: 'map',
      provider: 'REST Countries Live API',
      action: 'country_info',
      status: 'ok',
      statusCode: res.status,
      latencyMs: Date.now() - started,
      message: `Loaded metadata for ${countryName}`,
    });
    return info;
  } catch (err) {
    await logProviderEvent({ service: 'map', provider: 'REST Countries Live API', action: 'country_info', status: 'error', message: err.message });
    return null;
  }
}

module.exports = { getLiveCountryInfo };

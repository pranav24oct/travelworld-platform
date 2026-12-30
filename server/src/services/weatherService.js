const config = require('../config/env');
const { fetchWithRetry, logProviderEvent } = require('../utils/httpCache');

const WMO_CODES = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Slight snowfall',
  73: 'Moderate snowfall',
  75: 'Heavy snowfall',
  80: 'Rain showers',
  81: 'Moderate rain showers',
  95: 'Thunderstorm',
};

async function getWeatherForDestination(destination) {
  const { lat, lng } = destination.coordinates || { lat: 20.5937, lng: 78.9629 };
  const apiKey = config.integrations.openWeatherKey;

  // 1) OpenWeatherMap if user supplied an API key
  if (apiKey) {
    const started = Date.now();
    try {
      const url = `https://api.openweathermap.org/data/2.5/weather?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&units=metric&appid=${encodeURIComponent(apiKey)}`;
      const res = await fetchWithRetry(url, {}, { timeoutMs: 6000, retries: 1 });
      if (res.ok) {
        const data = await res.json();
        await logProviderEvent({
          service: 'weather',
          provider: 'OpenWeatherMap',
          action: 'current_weather',
          status: 'ok',
          statusCode: res.status,
          latencyMs: Date.now() - started,
          message: `Fetched weather for ${destination.name}`,
        });
        return {
          source: 'openweathermap_live',
          isLive: true,
          providerLabel: 'OpenWeatherMap Live',
          lastCheckedAt: new Date().toISOString(),
          tempC: Math.round(data.main?.temp ?? destination.weatherProfile?.avgTempC ?? 24),
          feelsLikeC: Math.round(data.main?.feels_like ?? data.main?.temp ?? 24),
          humidity: data.main?.humidity ?? 55,
          windKph: Math.round((data.wind?.speed ?? 3) * 3.6),
          condition: data.weather?.[0]?.description || 'Clear',
          bestSeason: destination.bestSeason,
          climate: destination.weatherProfile?.climate || 'Temperate',
        };
      }
    } catch (err) {
      await logProviderEvent({ service: 'weather', provider: 'OpenWeatherMap', action: 'current_weather', status: 'error', message: err.message });
    }
  }

  // 2) FREE REAL LIVE Open-Meteo Weather API (no key required!)
  const startedMeteo = Date.now();
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lng)}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&forecast_days=5&timezone=auto`;
    const res = await fetchWithRetry(url, {}, { timeoutMs: 6000, retries: 1 });
    if (res.ok) {
      const data = await res.json();
      const cur = data.current || {};
      const daily = data.daily || {};
      const forecast = (daily.time || []).map((date, idx) => ({
        date,
        maxC: Math.round(daily.temperature_2m_max?.[idx] ?? 0),
        minC: Math.round(daily.temperature_2m_min?.[idx] ?? 0),
        condition: WMO_CODES[daily.weather_code?.[idx]] || 'Fair',
      }));
      await logProviderEvent({
        service: 'weather',
        provider: 'Open-Meteo Live API',
        action: 'forecast_5d',
        status: 'ok',
        statusCode: res.status,
        latencyMs: Date.now() - startedMeteo,
        message: `Live weather fetched for ${destination.name}`,
      });
      return {
        source: 'open_meteo_live',
        isLive: true,
        providerLabel: 'Open-Meteo Live',
        lastCheckedAt: new Date().toISOString(),
        tempC: Math.round(cur.temperature_2m ?? destination.weatherProfile?.avgTempC ?? 24),
        feelsLikeC: Math.round(cur.apparent_temperature ?? cur.temperature_2m ?? 24),
        humidity: Math.round(cur.relative_humidity_2m ?? 55),
        windKph: Math.round(cur.wind_speed_10m ?? 10),
        condition: WMO_CODES[cur.weather_code] || 'Pleasant',
        forecast,
        bestSeason: destination.bestSeason,
        climate: destination.weatherProfile?.climate || 'Temperate',
      };
    }
  } catch (err) {
    await logProviderEvent({
      service: 'weather',
      provider: 'Open-Meteo Live API',
      action: 'forecast_5d',
      status: 'error',
      latencyMs: Date.now() - startedMeteo,
      message: err.message,
    });
  }

  // 3) Graceful fallback if offline
  const currentMonth = new Date().getMonth() + 1;
  return {
    source: 'seasonal_estimate',
    isLive: false,
    providerLabel: 'Seasonal Estimate',
    note: 'Live weather APIs are temporarily unreachable. Showing typical seasonal climate profile.',
    lastCheckedAt: new Date().toISOString(),
    tempC: destination.weatherProfile?.avgTempC ?? 24,
    feelsLikeC: destination.weatherProfile?.avgTempC ?? 24,
    humidity: 58,
    windKph: 12,
    condition: destination.weatherProfile?.condition || 'Pleasant & Partly Cloudy',
    bestSeason: destination.bestSeason,
    climate: destination.weatherProfile?.climate || 'Temperate',
    isOptimalMonth: (destination.bestMonths || []).includes(currentMonth),
  };
}

module.exports = { getWeatherForDestination };

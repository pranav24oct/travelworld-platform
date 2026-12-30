const config = require('../config/env');
const { fetchWithRetry, logProviderEvent } = require('../utils/httpCache');

const DUFFEL_BASE = 'https://api.duffel.com';
const DUFFEL_VERSION = 'v2';

function isDuffelConfigured() {
  return Boolean(config.integrations.duffelAccessToken && config.integrations.duffelAccessToken.trim().length > 10);
}

function getDuffelMode() {
  const tok = (config.integrations.duffelAccessToken || '').trim();
  if (tok.startsWith('duffel_test_')) return 'test';
  if (tok.startsWith('duffel_live_')) return 'live';
  return 'configured';
}

function getHeaders() {
  return {
    Authorization: `Bearer ${config.integrations.duffelAccessToken.trim()}`,
    'Duffel-Version': DUFFEL_VERSION,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
}

function mapCabin(travelClass) {
  const c = String(travelClass || 'ECONOMY').toUpperCase();
  if (c === 'PREMIUM_ECONOMY') return 'premium_economy';
  if (c === 'BUSINESS') return 'business';
  if (c === 'FIRST') return 'first';
  return 'economy';
}

async function searchDuffelFlights({
  origin,
  destination,
  departureDate,
  returnDate,
  adults = 1,
  children = 0,
  infants = 0,
  travelClass = 'ECONOMY',
  tripType = 'one_way',
  segments = [],
}) {
  const slices = [];
  if (tripType === 'multi_city' && Array.isArray(segments) && segments.length >= 2) {
    segments.forEach((s) => {
      if (s.origin && s.destination && s.date) {
        slices.push({
          origin: String(s.origin).toUpperCase().trim(),
          destination: String(s.destination).toUpperCase().trim(),
          departure_date: s.date,
        });
      }
    });
  } else {
    slices.push({
      origin: String(origin || '').toUpperCase().trim(),
      destination: String(destination || '').toUpperCase().trim(),
      departure_date: departureDate,
    });
    if (tripType === 'round_trip' && returnDate) {
      slices.push({
        origin: String(destination || '').toUpperCase().trim(),
        destination: String(origin || '').toUpperCase().trim(),
        departure_date: returnDate,
      });
    }
  }

  const passengers = [];
  for (let i = 0; i < Math.max(1, Number(adults) || 1); i += 1) passengers.push({ type: 'adult' });
  for (let i = 0; i < Math.max(0, Number(children) || 0); i += 1) passengers.push({ age: 8 });
  for (let i = 0; i < Math.max(0, Number(infants) || 0); i += 1) passengers.push({ type: 'infant_without_seat' });

  const started = Date.now();
  const res = await fetchWithRetry(
    `${DUFFEL_BASE}/air/offer_requests?return_offers=true&supplier_timeout=15000`,
    {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({
        data: {
          slices,
          passengers,
          cabin_class: mapCabin(travelClass),
          max_connections: 2,
        },
      }),
    },
    { timeoutMs: 20000, retries: 0 }
  );

  const latencyMs = Date.now() - started;
  const body = await res.json().catch(() => ({}));

  if (!res.ok) {
    const detail = body?.errors?.[0]?.message || body?.errors?.[0]?.title || `Duffel HTTP ${res.status}`;
    await logProviderEvent({
      service: 'flight',
      provider: 'Duffel API v2',
      action: 'offer_requests',
      status: res.status === 429 ? 'rate_limited' : 'error',
      statusCode: res.status,
      latencyMs,
      message: detail,
    });
    const err = new Error(`Duffel error: ${detail}`);
    err.statusCode = res.status >= 400 && res.status < 500 ? res.status : 502;
    throw err;
  }

  const offers = body?.data?.offers || [];
  await logProviderEvent({
    service: 'flight',
    provider: 'Duffel API v2',
    action: 'offer_requests',
    status: 'ok',
    statusCode: res.status,
    latencyMs,
    message: `Returned ${offers.length} Duffel (${getDuffelMode()}) offers`,
  });

  return offers.slice(0, 30).map((offer) => {
    const firstSlice = offer.slices?.[0];
    const firstSeg = firstSlice?.segments?.[0];
    const lastSeg = firstSlice?.segments?.[firstSlice.segments.length - 1];
    const carrier = offer.owner || firstSeg?.marketing_carrier || {};
    const passengerSeg = firstSeg?.passengers?.[0];
    const bags = passengerSeg?.baggages || [];
    const checkedBag = bags.find((b) => b.type === 'checked');
    const refundCond = offer.conditions?.refund_before_departure;

    return {
      id: offer.id,
      provider: `Duffel (${getDuffelMode()})`,
      carrierCode: carrier.iata_code || '',
      airlineName: carrier.name || carrier.iata_code || 'Airline',
      airlineLogoUrl: carrier.logo_symbol_url || carrier.logo_lockup_url || '',
      currency: offer.total_currency || 'USD',
      totalPrice: Number(offer.total_amount || 0),
      basePrice: Number(offer.base_amount || 0),
      taxAmount: Number(offer.tax_amount || 0),
      numberOfBookableSeats: null,
      expiresAt: offer.expires_at || null,
      cabin: (passengerSeg?.cabin_class_marketing_name || passengerSeg?.cabin_class || mapCabin(travelClass)).toUpperCase(),
      baggageAllowance: checkedBag
        ? `${checkedBag.quantity} checked bag(s)`
        : 'Carry-on / check fare rules',
      departureTime: firstSeg?.departing_at || '',
      arrivalTime: lastSeg?.arriving_at || '',
      originAirport: firstSeg?.origin?.iata_code || origin,
      destinationAirport: lastSeg?.destination?.iata_code || destination,
      duration: firstSlice?.duration || '',
      stops: Math.max(0, (firstSlice?.segments?.length || 1) - 1),
      itineraries: offer.slices || [],
      refundable: refundCond ? Boolean(refundCond.allowed) : null,
      refundPenalty: refundCond?.penalty_amount ? `${refundCond.penalty_amount} ${refundCond.penalty_currency}` : null,
      rawOffer: { provider: 'duffel', offerId: offer.id },
    };
  });
}

async function revalidateDuffelOffer(offerId) {
  const started = Date.now();
  const res = await fetchWithRetry(`${DUFFEL_BASE}/air/offers/${encodeURIComponent(offerId)}`, { headers: getHeaders() }, { timeoutMs: 10000, retries: 1 });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    await logProviderEvent({
      service: 'flight',
      provider: 'Duffel API v2',
      action: 'revalidate_offer',
      status: 'error',
      statusCode: res.status,
      latencyMs: Date.now() - started,
      message: body?.errors?.[0]?.message || `HTTP ${res.status}`,
    });
    return { configured: true, verified: false, message: body?.errors?.[0]?.message || 'Offer expired or unavailable.' };
  }
  const offer = body?.data;
  return {
    configured: true,
    verified: Boolean(offer?.id),
    provider: 'Duffel API v2',
    currency: offer?.total_currency,
    verifiedTotal: Number(offer?.total_amount || 0),
    expiresAt: offer?.expires_at,
    lastCheckedAt: new Date().toISOString(),
  };
}

module.exports = { isDuffelConfigured, getDuffelMode, searchDuffelFlights, revalidateDuffelOffer };

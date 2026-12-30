const config = require('../config/env');
const { isAmadeusConfigured, amadeusGet, amadeusPost } = require('../adapters/amadeusAdapter');
const { isDuffelConfigured, getDuffelMode, searchDuffelFlights, revalidateDuffelOffer } = require('../adapters/duffelAdapter');
const { convertAmount } = require('./currencyService');
const { TtlCache, logProviderEvent } = require('../utils/httpCache');

const flightCache = new TtlCache(config.cacheTtlSeconds);

const PRICE_DISCLAIMER = 'Prices and availability are subject to change until booking confirmation.';

async function searchFlights(params) {
  const {
    origin,
    destination,
    departureDate,
    returnDate,
    adults = 1,
    children = 0,
    infants = 0,
    travelClass = 'ECONOMY',
    currencyCode = 'INR',
    tripType = 'one_way',
    segments = [],
  } = params;

  const checkedAt = new Date().toISOString();

  // 1) Primary: Duffel API v2 (free instant test mode)
  if (isDuffelConfigured()) {
    const cacheKey = JSON.stringify({ p: 'duffel', origin, destination, departureDate, returnDate, adults, children, infants, travelClass, currencyCode, tripType, segments });
    const hit = flightCache.get(cacheKey);
    if (hit) return { ...hit.value, fromCache: true, cachedAt: hit.cachedAt };

    const rawResults = await searchDuffelFlights({
      origin, destination, departureDate, returnDate, adults, children, infants, travelClass, tripType, segments,
    });

    // Optional currency conversion to user's selected currency (e.g., INR) using live ECB rates
    const convertedResults = await Promise.all(
      rawResults.map(async (f) => {
        if (currencyCode && f.currency && f.currency !== currencyCode) {
          const fx = await convertAmount(f.totalPrice, f.currency, currencyCode);
          if (fx.isLive) {
            return { ...f, originalPrice: f.totalPrice, originalCurrency: f.currency, totalPrice: fx.amount, currency: currencyCode };
          }
        }
        return f;
      })
    );

    const payload = {
      configured: true,
      provider: `Duffel Flights API v2 (${getDuffelMode().toUpperCase()} Mode)`,
      environment: getDuffelMode(),
      status: 'live',
      isLiveInventory: true,
      disclaimer: getDuffelMode() === 'test'
        ? 'Duffel Test Mode: Real API structure with sandbox test offers (no real ticket issued or card charged).'
        : PRICE_DISCLAIMER,
      lastCheckedAt: checkedAt,
      count: convertedResults.length,
      results: convertedResults,
    };
    flightCache.set(cacheKey, payload);
    return payload;
  }

  // 2) Secondary: Amadeus if legacy/enterprise keys exist
  if (!isAmadeusConfigured()) {
    await logProviderEvent({
      service: 'flight',
      provider: 'Duffel API v2',
      action: 'search_flights',
      status: 'unconfigured',
      message: 'DUFFEL_ACCESS_TOKEN not configured.',
    });
    return {
      configured: false,
      provider: 'Duffel Flights API v2 (Free Test Mode)',
      environment: 'test',
      status: 'credentials_required',
      isLiveInventory: false,
      disclaimer: PRICE_DISCLAIMER,
      message:
        'Paste your free Duffel Test Access Token into server/.env as DUFFEL_ACCESS_TOKEN and restart the backend. No fake flights or hardcoded prices are shown.',
      requiredEnvVars: ['DUFFEL_ACCESS_TOKEN'],
      setupUrl: 'https://app.duffel.com/join',
      lastCheckedAt: checkedAt,
      results: [],
    };
  }

  const cacheKey = JSON.stringify({ origin, destination, departureDate, returnDate, adults, children, infants, travelClass, currencyCode, tripType, segments });
  const hit = flightCache.get(cacheKey);
  if (hit) {
    return { ...hit.value, fromCache: true, cachedAt: hit.cachedAt };
  }

  let raw;
  if (tripType === 'multi_city' && Array.isArray(segments) && segments.length >= 2) {
    const travelers = [];
    let tid = 1;
    for (let i = 0; i < Number(adults); i += 1) travelers.push({ id: String(tid++), travelerType: 'ADULT' });
    for (let i = 0; i < Number(children); i += 1) travelers.push({ id: String(tid++), travelerType: 'CHILD' });
    for (let i = 0; i < Number(infants); i += 1) travelers.push({ id: String(tid++), travelerType: 'HELD_INFANT', associatedAdultId: '1' });

    raw = await amadeusPost(
      '/v2/shopping/flight-offers',
      {
        currencyCode,
        originDestinations: segments.map((s, idx) => ({
          id: String(idx + 1),
          originLocationCode: String(s.origin).toUpperCase(),
          destinationLocationCode: String(s.destination).toUpperCase(),
          departureDateTimeRange: { date: s.date },
        })),
        travelers,
        sources: ['GDS'],
        searchCriteria: {
          maxFlightOffers: 25,
          flightFilters: {
            cabinRestrictions: [{ cabin: travelClass, coverage: 'MOST_SEGMENTS', originDestinationIds: segments.map((_, i) => String(i + 1)) }],
          },
        },
      },
      'flight',
      'multi_city_search'
    );
  } else {
    raw = await amadeusGet(
      '/v2/shopping/flight-offers',
      {
        originLocationCode: String(origin || '').toUpperCase(),
        destinationLocationCode: String(destination || '').toUpperCase(),
        departureDate,
        returnDate: tripType === 'round_trip' ? returnDate : undefined,
        adults: Number(adults) || 1,
        children: Number(children) || 0,
        infants: Number(infants) || 0,
        travelClass,
        currencyCode,
        max: 25,
      },
      'flight',
      'search_flights'
    );
  }

  const carriers = raw?.dictionaries?.carriers || {};
  const results = (raw?.data || []).map((offer) => {
    const firstItin = offer.itineraries?.[0];
    const firstSeg = firstItin?.segments?.[0];
    const lastSeg = firstItin?.segments?.[firstItin.segments.length - 1];
    const carrierCode = firstSeg?.carrierCode || offer.validatingAirlineCodes?.[0] || '';
    const baggage = offer.travelerPricings?.[0]?.fareDetailsBySegment?.[0]?.includedCheckedBags || {};

    return {
      id: offer.id,
      carrierCode,
      airlineName: carriers[carrierCode] || carrierCode,
      airlineLogoUrl: carrierCode ? `https://pics.avs.io/120/40/${carrierCode}.png` : '',
      currency: offer.price?.currency || currencyCode,
      totalPrice: Number(offer.price?.grandTotal || offer.price?.total || 0),
      basePrice: Number(offer.price?.base || 0),
      numberOfBookableSeats: offer.numberOfBookableSeats ?? null,
      lastTicketingDate: offer.lastTicketingDate || null,
      cabin: offer.travelerPricings?.[0]?.fareDetailsBySegment?.[0]?.cabin || travelClass,
      baggageAllowance: baggage.weight
        ? `${baggage.weight} ${baggage.weightUnit || 'KG'}`
        : baggage.quantity
          ? `${baggage.quantity} checked bag(s)`
          : 'Check fare rules',
      departureTime: firstSeg?.departure?.at || '',
      arrivalTime: lastSeg?.arrival?.at || '',
      originAirport: firstSeg?.departure?.iataCode || origin,
      destinationAirport: lastSeg?.arrival?.iataCode || destination,
      duration: firstItin?.duration || '',
      stops: Math.max(0, (firstItin?.segments?.length || 1) - 1),
      itineraries: offer.itineraries || [],
      refundable: offer.pricingOptions?.refundableFare ?? null,
      rawOffer: offer,
    };
  });

  const payload = {
    configured: true,
    provider: 'Amadeus Self-Service API',
    environment: config.integrations.amadeusEnv,
    status: 'live',
    isLiveInventory: true,
    disclaimer: PRICE_DISCLAIMER,
    lastCheckedAt: checkedAt,
    count: results.length,
    results,
  };
  flightCache.set(cacheKey, payload);
  return payload;
}

async function revalidateFlightOffer(rawOffer) {
  if (rawOffer?.provider === 'duffel' && rawOffer?.offerId && isDuffelConfigured()) {
    return revalidateDuffelOffer(rawOffer.offerId);
  }
  if (!isAmadeusConfigured()) {
    return {
      configured: false,
      verified: false,
      message: 'Live fare revalidation requires DUFFEL_ACCESS_TOKEN (or Amadeus Enterprise credentials).',
    };
  }
  const data = await amadeusPost(
    '/v1/shopping/flight-offers/pricing',
    { data: { type: 'flight-offers-pricing', flightOffers: [rawOffer] } },
    'flight',
    'price_revalidation'
  );
  const priced = data?.data?.flightOffers?.[0];
  return {
    configured: true,
    verified: Boolean(priced),
    lastCheckedAt: new Date().toISOString(),
    currency: priced?.price?.currency || rawOffer?.price?.currency,
    verifiedTotal: Number(priced?.price?.grandTotal || 0),
    priceChanged: Number(priced?.price?.grandTotal || 0) !== Number(rawOffer?.price?.grandTotal || 0),
    pricedOffer: priced,
  };
}

async function searchAirports(keyword) {
  if (!isAmadeusConfigured()) {
    return { configured: false, results: [] };
  }
  const data = await amadeusGet('/v1/reference-data/locations', { subType: 'AIRPORT,CITY', keyword, 'page[limit]': 10 }, 'flight', 'airport_lookup');
  return {
    configured: true,
    results: (data?.data || []).map((l) => ({
      iataCode: l.iataCode,
      name: l.name,
      cityName: l.address?.cityName || '',
      countryCode: l.address?.countryCode || '',
    })),
  };
}

module.exports = { searchFlights, revalidateFlightOffer, searchAirports };

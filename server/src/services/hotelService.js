const config = require('../config/env');
const { isAmadeusConfigured, amadeusGet } = require('../adapters/amadeusAdapter');
const { TtlCache, logProviderEvent } = require('../utils/httpCache');

const hotelCache = new TtlCache(config.cacheTtlSeconds);
const PRICE_DISCLAIMER = 'Prices and availability are subject to change until booking confirmation.';

async function searchHotels({ cityCode, destination, checkIn, checkOut, rooms = 1, adults = 2, currency = 'INR' }) {
  const checkedAt = new Date().toISOString();

  if (!isAmadeusConfigured()) {
    await logProviderEvent({
      service: 'hotel',
      provider: 'Amadeus Hotel Offers API',
      action: 'search_hotels',
      status: 'unconfigured',
      message: 'Live hotel inventory credentials not configured.',
    });
    return {
      configured: false,
      provider: 'Amadeus Hotel Offers API (secondary slot: Hotelbeds APItude)',
      environment: config.integrations.amadeusEnv,
      status: 'credentials_required',
      isLiveInventory: false,
      disclaimer: PRICE_DISCLAIMER,
      message:
        'Live hotel inventory and confirmed room availability require authorized API credentials (Amadeus, Hotelbeds, Booking.com Demand API, or Expedia Rapid). No dummy hotels or fake room availability are returned.',
      requiredEnvVars: ['AMADEUS_CLIENT_ID', 'AMADEUS_CLIENT_SECRET'],
      optionalProviders: [
        { name: 'Hotelbeds APItude', envVars: ['HOTELBEDS_API_KEY', 'HOTELBEDS_SECRET'], docs: 'https://developer.hotelbeds.com/' },
        { name: 'Booking.com Demand API', envVars: ['BOOKING_COM_API_KEY'], docs: 'https://developers.booking.com/' },
        { name: 'Expedia Rapid API', envVars: ['EXPEDIA_RAPID_KEY', 'EXPEDIA_RAPID_SECRET'], docs: 'https://developers.expediagroup.com/' },
      ],
      lastCheckedAt: checkedAt,
      results: [],
    };
  }

  let resolvedCityCode = String(cityCode || '').toUpperCase().trim();
  if (!resolvedCityCode && destination) {
    const loc = await amadeusGet('/v1/reference-data/locations', { subType: 'CITY', keyword: destination, 'page[limit]': 1 }, 'hotel', 'city_lookup');
    resolvedCityCode = loc?.data?.[0]?.iataCode || '';
  }
  if (!resolvedCityCode) {
    return {
      configured: true,
      provider: 'Amadeus Hotel Offers API',
      status: 'invalid_location',
      isLiveInventory: true,
      disclaimer: PRICE_DISCLAIMER,
      message: 'Could not resolve an IATA city code for that destination. Try entering a 3-letter code like DEL, BOM, DXB, PAR, or DPS.',
      lastCheckedAt: checkedAt,
      results: [],
    };
  }

  const cacheKey = JSON.stringify({ resolvedCityCode, checkIn, checkOut, rooms, adults, currency });
  const hit = hotelCache.get(cacheKey);
  if (hit) {
    return { ...hit.value, fromCache: true, cachedAt: hit.cachedAt };
  }

  // Step 1: get hotel IDs in city
  const listRes = await amadeusGet('/v1/reference-data/locations/hotels/by-city', { cityCode: resolvedCityCode }, 'hotel', 'hotels_by_city');
  const hotelIds = (listRes?.data || []).slice(0, 20).map((h) => h.hotelId).filter(Boolean);
  if (hotelIds.length === 0) {
    return {
      configured: true,
      provider: 'Amadeus Hotel Offers API',
      status: 'no_results',
      isLiveInventory: true,
      disclaimer: PRICE_DISCLAIMER,
      lastCheckedAt: checkedAt,
      results: [],
    };
  }

  // Step 2: query live room offers & availability
  const offersRes = await amadeusGet(
    '/v3/shopping/hotel-offers',
    {
      hotelIds: hotelIds.join(','),
      checkInDate: checkIn,
      checkOutDate: checkOut,
      adults: Number(adults) || 2,
      roomQuantity: Number(rooms) || 1,
      currency,
      bestRateOnly: true,
    },
    'hotel',
    'hotel_offers'
  );

  const results = (offersRes?.data || []).map((entry) => {
    const h = entry.hotel || {};
    const offer = entry.offers?.[0] || {};
    return {
      hotelId: h.hotelId,
      name: h.name,
      cityCode: h.cityCode,
      rating: h.rating ? Number(h.rating) : null,
      coordinates: { lat: h.latitude, lng: h.longitude },
      available: Boolean(entry.available),
      offerId: offer.id || '',
      currency: offer.price?.currency || currency,
      totalPrice: Number(offer.price?.total || 0),
      basePrice: Number(offer.price?.base || 0),
      roomCategory: offer.room?.typeEstimated?.category || 'Standard Room',
      roomDescription: offer.room?.description?.text || '',
      boardType: offer.boardType || 'ROOM_ONLY',
      cancellationPolicy: offer.policies?.cancellations?.[0]?.description?.text || offer.policies?.cancellation?.type || 'Check provider policy',
      refundable: offer.policies?.paymentType !== 'deposit',
      checkIn: offer.checkInDate || checkIn,
      checkOut: offer.checkOutDate || checkOut,
      provider: 'Amadeus Hotel Offers API',
      rawOffer: offer,
    };
  });

  const payload = {
    configured: true,
    provider: 'Amadeus Hotel Offers API',
    environment: config.integrations.amadeusEnv,
    status: 'live',
    isLiveInventory: true,
    cityCode: resolvedCityCode,
    disclaimer: PRICE_DISCLAIMER,
    lastCheckedAt: checkedAt,
    count: results.length,
    results,
  };
  hotelCache.set(cacheKey, payload);
  return payload;
}

async function revalidateHotelOffer(offerId) {
  if (!isAmadeusConfigured()) {
    return { configured: false, verified: false, message: 'Live hotel offer revalidation requires Amadeus API credentials.' };
  }
  const res = await amadeusGet(`/v3/shopping/hotel-offers/${encodeURIComponent(offerId)}`, {}, 'hotel', 'revalidate_offer');
  const offer = res?.data?.offers?.[0];
  return {
    configured: true,
    verified: Boolean(offer && res?.data?.available),
    available: Boolean(res?.data?.available),
    currency: offer?.price?.currency,
    verifiedTotal: Number(offer?.price?.total || 0),
    lastCheckedAt: new Date().toISOString(),
  };
}

module.exports = { searchHotels, revalidateHotelOffer };

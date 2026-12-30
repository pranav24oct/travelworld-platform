const config = require('../config/env');
const { fetchWithRetry, logProviderEvent } = require('../utils/httpCache');

const OFFICIAL_IRCTC_URL = 'https://www.irctc.co.in/nget/train-search';
const OFFICIAL_PNR_URL = 'https://www.indianrail.gov.in/enquiry/PNR/PnrEnquiry.html';

function isRailwayPartnerConfigured() {
  return Boolean(config.integrations.railwayApiBaseUrl && config.integrations.railwayApiKey);
}

async function searchTrains({ fromStation, toStation, journeyDate, travelClass = '3A' }) {
  const checkedAt = new Date().toISOString();

  if (!isRailwayPartnerConfigured()) {
    await logProviderEvent({
      service: 'train',
      provider: 'IRCTC / Authorized Partner',
      action: 'search_trains',
      status: 'unconfigured',
      message: 'Authorized Indian railway partner credentials not configured. Never scraping IRCTC.',
    });
    return {
      configured: false,
      provider: 'Official IRCTC / Authorized Railway Partner',
      status: 'authorized_partner_required',
      bookingSupported: false,
      isLiveInventory: false,
      disclaimer:
        'TravelWorld never scrapes IRCTC or invents Indian railway availability, fares, or RAC/waitlist status. Connect an authorized IRCTC B2B partner API to enable live train search and booking.',
      officialRedirectUrl: OFFICIAL_IRCTC_URL,
      officialPnrUrl: OFFICIAL_PNR_URL,
      requiredEnvVars: ['RAILWAY_PARTNER_NAME', 'RAILWAY_API_BASE_URL', 'RAILWAY_API_KEY'],
      searchParams: { fromStation, toStation, journeyDate, travelClass },
      supportedClasses: ['SL', '3A', '2A', '1A', 'CC', 'EC', '2S'],
      lastCheckedAt: checkedAt,
      results: [],
    };
  }

  const started = Date.now();
  const qs = new URLSearchParams({ from: fromStation, to: toStation, date: journeyDate, class: travelClass });
  const url = `${config.integrations.railwayApiBaseUrl.replace(/\/$/, '')}/trains/search?${qs.toString()}`;
  const res = await fetchWithRetry(
    url,
    { headers: { Authorization: `Bearer ${config.integrations.railwayApiKey}` } },
    { timeoutMs: 10000, retries: 1 }
  );
  const latencyMs = Date.now() - started;

  if (!res.ok) {
    await logProviderEvent({
      service: 'train',
      provider: config.integrations.railwayPartnerName || 'Authorized Railway Partner',
      action: 'search_trains',
      status: 'error',
      statusCode: res.status,
      latencyMs,
      message: `Partner API returned HTTP ${res.status}`,
    });
    throw new Error(`Authorized railway partner API failed (HTTP ${res.status}).`);
  }

  const data = await res.json();
  await logProviderEvent({
    service: 'train',
    provider: config.integrations.railwayPartnerName || 'Authorized Railway Partner',
    action: 'search_trains',
    status: 'ok',
    statusCode: res.status,
    latencyMs,
    message: 'Live train search completed',
  });

  return {
    configured: true,
    provider: config.integrations.railwayPartnerName || 'Authorized Railway Partner',
    status: 'live',
    bookingSupported: Boolean(data.bookingSupported),
    isLiveInventory: true,
    officialRedirectUrl: OFFICIAL_IRCTC_URL,
    officialPnrUrl: OFFICIAL_PNR_URL,
    lastCheckedAt: checkedAt,
    results: Array.isArray(data.trains) ? data.trains : [],
  };
}

async function checkPnrStatus(pnr) {
  if (!/^\d{10}$/.test(String(pnr || '').trim())) {
    const err = new Error('Please enter a valid 10-digit Indian Railways PNR number.');
    err.statusCode = 400;
    throw err;
  }
  if (!isRailwayPartnerConfigured()) {
    return {
      configured: false,
      pnr,
      status: 'authorized_partner_required',
      message: 'Live PNR lookup requires an authorized IRCTC partner API. Use the official Indian Railways PNR portal below.',
      officialPnrUrl: OFFICIAL_PNR_URL,
    };
  }
  const url = `${config.integrations.railwayApiBaseUrl.replace(/\/$/, '')}/pnr/${encodeURIComponent(pnr)}`;
  const res = await fetchWithRetry(
    url,
    { headers: { Authorization: `Bearer ${config.integrations.railwayApiKey}` } },
    { timeoutMs: 8000, retries: 1 }
  );
  if (!res.ok) throw new Error(`PNR provider returned HTTP ${res.status}`);
  const data = await res.json();
  return { configured: true, pnr, status: 'live', data, lastCheckedAt: new Date().toISOString() };
}

module.exports = { searchTrains, checkPnrStatus, isRailwayPartnerConfigured, OFFICIAL_IRCTC_URL, OFFICIAL_PNR_URL };

const config = require('../config/env');
const { isAmadeusConfigured } = require('../adapters/amadeusAdapter');
const { isDuffelConfigured, getDuffelMode } = require('../adapters/duffelAdapter');
const { isRailwayPartnerConfigured } = require('./trainService');
const { isRazorpayConfigured } = require('./paymentService');
const { isSmtpConfigured } = require('./notificationService');

function getIntegrationStatus() {
  return {
    flights: {
      configured: isDuffelConfigured() || isAmadeusConfigured(),
      provider: isDuffelConfigured()
        ? `Duffel Flights API v2 (${getDuffelMode().toUpperCase()})`
        : isAmadeusConfigured()
          ? `Amadeus (${config.integrations.amadeusEnv})`
          : 'Duffel Flights API v2 (Free Test Mode)',
      requiredEnvVars: ['DUFFEL_ACCESS_TOKEN'],
      docsUrl: 'https://app.duffel.com/join',
      status: isDuffelConfigured() || isAmadeusConfigured() ? 'connected' : 'credentials_required',
    },
    hotels: {
      configured: isAmadeusConfigured() || Boolean(config.integrations.hotelbedsApiKey && config.integrations.hotelbedsSecret),
      provider: isAmadeusConfigured()
        ? `Amadeus Hotel Offers (${config.integrations.amadeusEnv})`
        : 'Amadeus / Hotelbeds / Booking.com Demand API',
      requiredEnvVars: ['AMADEUS_CLIENT_ID', 'AMADEUS_CLIENT_SECRET'],
      docsUrl: 'https://developers.amadeus.com/',
      status: isAmadeusConfigured() ? 'connected' : 'credentials_required',
    },
    trains: {
      configured: isRailwayPartnerConfigured(),
      provider: isRailwayPartnerConfigured() ? config.integrations.railwayPartnerName || 'Authorized Railway Partner' : 'Official IRCTC / Authorized B2B Partner',
      requiredEnvVars: ['RAILWAY_PARTNER_NAME', 'RAILWAY_API_BASE_URL', 'RAILWAY_API_KEY'],
      docsUrl: 'https://www.irctc.co.in/nget/train-search',
      status: isRailwayPartnerConfigured() ? 'connected' : 'authorized_partner_required',
    },
    payments: {
      configured: isRazorpayConfigured(),
      provider: isRazorpayConfigured()
        ? `Razorpay (${config.integrations.razorpayKeyId.startsWith('rzp_test_') ? 'Test Mode' : 'Live Mode'})`
        : 'Razorpay (UPI, Cards, Net Banking, Wallets)',
      requiredEnvVars: ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET'],
      docsUrl: 'https://dashboard.razorpay.com/',
      status: isRazorpayConfigured() ? 'connected' : 'credentials_required',
    },
    currency: {
      configured: true,
      provider: 'Frankfurter ECB Exchange Rates (Live Public API)',
      requiredEnvVars: [],
      docsUrl: 'https://www.frankfurter.app/',
      status: 'connected',
    },
    maps: {
      configured: true,
      provider: config.integrations.googleMapsKey ? 'Google Maps Platform' : 'OpenStreetMap / Leaflet (Free Interactive)',
      googleMapsBrowserReady: Boolean(config.integrations.googleMapsKey),
      requiredEnvVars: config.integrations.googleMapsKey ? [] : ['GOOGLE_MAPS_API_KEY (optional)'],
      status: 'connected',
    },
    weather: {
      configured: true,
      provider: config.integrations.openWeatherKey
        ? 'OpenWeatherMap (Live) + Open-Meteo'
        : 'Open-Meteo Live Weather API (Free Public, 5-Day Forecast)',
      requiredEnvVars: [],
      docsUrl: 'https://open-meteo.com/',
      status: 'connected',
    },
    countryInfo: {
      configured: true,
      provider: 'REST Countries Live API (Currency, Flags, Timezones)',
      requiredEnvVars: [],
      docsUrl: 'https://restcountries.com/',
      status: 'connected',
    },
    notifications: {
      configured: isSmtpConfigured(),
      provider: isSmtpConfigured() ? `SMTP (${config.integrations.smtpHost})` : 'In-App Log (Connect SMTP for Email Delivery)',
      requiredEnvVars: ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM'],
      status: isSmtpConfigured() ? 'connected' : 'in_app_only',
    },
  };
}

module.exports = { getIntegrationStatus };

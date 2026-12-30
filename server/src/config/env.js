const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/travelworld',
  jwtSecret: process.env.JWT_SECRET || 'travelworld-dev-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@travelworld.example',
  adminPassword: process.env.ADMIN_PASSWORD || 'AdminTravel@2026',
  demoUserEmail: process.env.DEMO_USER_EMAIL || 'traveler@travelworld.example',
  demoUserPassword: process.env.DEMO_USER_PASSWORD || 'TravelUser@2026',
  integrations: {
    // Primary Flights provider: Duffel API v2 (free instant test mode!)
    duffelAccessToken: process.env.DUFFEL_ACCESS_TOKEN || '',
    // Optional Hotels provider: LiteAPI / Nuitee Connect (free instant sandbox!)
    liteApiKey: process.env.LITEAPI_API_KEY || '',
    // Flight & Hotel enterprise fallback: Amadeus API
    amadeusClientId: process.env.AMADEUS_CLIENT_ID || '',
    amadeusClientSecret: process.env.AMADEUS_CLIENT_SECRET || '',
    amadeusEnv: process.env.AMADEUS_ENV === 'production' ? 'production' : 'test',
    // Secondary hotel adapter slot (Hotelbeds / Booking / Expedia)
    hotelbedsApiKey: process.env.HOTELBEDS_API_KEY || '',
    hotelbedsSecret: process.env.HOTELBEDS_SECRET || '',
    // Authorized Indian Railway partner API slot (IRCTC / B2B Partner)
    railwayApiBaseUrl: process.env.RAILWAY_API_BASE_URL || '',
    railwayApiKey: process.env.RAILWAY_API_KEY || '',
    railwayPartnerName: process.env.RAILWAY_PARTNER_NAME || '',
    // Payments: Razorpay
    razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
    razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
    razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
    // Weather & Maps
    openWeatherKey: process.env.OPENWEATHER_API_KEY || '',
    googleMapsKey: process.env.GOOGLE_MAPS_API_KEY || '',
    // Currency
    currencyApiBaseUrl: process.env.CURRENCY_API_BASE_URL || 'https://api.frankfurter.app',
    // Email / SMTP Notifications
    smtpHost: process.env.SMTP_HOST || '',
    smtpPort: Number(process.env.SMTP_PORT) || 587,
    smtpUser: process.env.SMTP_USER || '',
    smtpPass: process.env.SMTP_PASS || '',
    smtpFrom: process.env.SMTP_FROM || 'no-reply@travelworld.example',
  },
  cacheTtlSeconds: Number(process.env.CACHE_TTL_SECONDS) || 180,
};

module.exports = config;

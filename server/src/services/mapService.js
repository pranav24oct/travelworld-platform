const config = require('../config/env');

// Major Indian & Global reference transport hubs (reference coordinates only — no fake availability)
const MAJOR_HUBS = [
  { code: 'DEL', name: 'Indira Gandhi International Airport', city: 'New Delhi', type: 'airport', lat: 28.5562, lng: 77.1 },
  { code: 'BOM', name: 'Chhatrapati Shivaji Maharaj Airport', city: 'Mumbai', type: 'airport', lat: 19.0896, lng: 72.8656 },
  { code: 'BLR', name: 'Kempegowda International Airport', city: 'Bengaluru', type: 'airport', lat: 13.1986, lng: 77.7066 },
  { code: 'GOI', name: 'Dabolim Airport Goa', city: 'Goa', type: 'airport', lat: 15.3808, lng: 73.8314 },
  { code: 'SXR', name: 'Sheikh ul-Alam Airport', city: 'Srinagar', type: 'airport', lat: 33.9871, lng: 74.7743 },
  { code: 'COK', name: 'Cochin International Airport', city: 'Kochi', type: 'airport', lat: 10.152, lng: 76.4019 },
  { code: 'NDLS', name: 'New Delhi Railway Station', city: 'New Delhi', type: 'railway', lat: 28.6429, lng: 77.2191 },
  { code: 'CSMT', name: 'Chhatrapati Shivaji Maharaj Terminus', city: 'Mumbai', type: 'railway', lat: 18.9398, lng: 72.8355 },
  { code: 'JP', name: 'Jaipur Junction Railway Station', city: 'Jaipur', type: 'railway', lat: 26.9196, lng: 75.7878 },
  { code: 'MAO', name: 'Madgaon Junction Railway Station', city: 'Goa', type: 'railway', lat: 15.2706, lng: 73.9685 },
  { code: 'DXB', name: 'Dubai International Airport', city: 'Dubai', type: 'airport', lat: 25.2532, lng: 55.3657 },
  { code: 'CDG', name: 'Paris Charles de Gaulle Airport', city: 'Paris', type: 'airport', lat: 49.0097, lng: 2.5479 },
  { code: 'DPS', name: 'Ngurah Rai International Airport', city: 'Bali', type: 'airport', lat: -8.7482, lng: 115.1672 },
  { code: 'ZRH', name: 'Zurich Airport', city: 'Zurich', type: 'airport', lat: 47.4582, lng: 8.5555 },
  { code: 'SIN', name: 'Singapore Changi Airport', city: 'Singapore', type: 'airport', lat: 1.3644, lng: 103.9915 },
];

function getMapConfig() {
  return {
    googleMapsConfigured: Boolean(config.integrations.googleMapsKey),
    provider: config.integrations.googleMapsKey ? 'Google Maps Platform' : 'OpenStreetMap / Leaflet',
    hubs: MAJOR_HUBS,
  };
}

function haversineKm(a, b) {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s)));
}

module.exports = { getMapConfig, MAJOR_HUBS, haversineKm };

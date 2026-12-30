const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const config = require('../config/env');
const User = require('../models/User');
const Destination = require('../models/Destination');
const Package = require('../models/Package');
const Hotel = require('../models/Hotel');
const Transport = require('../models/Transport');
const Review = require('../models/Review');
const SeasonalRecommendation = require('../models/SeasonalRecommendation');
const destinationsData = require('./destinationsData');
const packagesData = require('./packagesData');

const hotelsSeed = [
  { name: 'Vivanta Dal View Srinagar', destinationSlug: 'kashmir', destinationName: 'Kashmir', city: 'Srinagar', rating: 5, pricePerNightINR: 13800, roomTypes: [{ name: 'Superior Lake View', pricePerNightINR: 13800, capacity: 2 }, { name: 'Family Suite', pricePerNightINR: 21500, capacity: 4 }], amenities: ['Heating', 'Lake View', 'Spa', 'Restaurant'], address: 'Kralsangri, Brein, Srinagar', coordinates: { lat: 34.1012, lng: 74.8722 }, availableRooms: 8, image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80' },
  { name: 'Cedar Ridge Mountain Resort', destinationSlug: 'manali', destinationName: 'Manali', city: 'Manali', rating: 4, pricePerNightINR: 4400, roomTypes: [{ name: 'Deluxe Valley Room', pricePerNightINR: 4400, capacity: 2 }, { name: 'Attic Family Loft', pricePerNightINR: 6900, capacity: 4 }], amenities: ['Heater', 'Bonfire Lawn', 'Wi-Fi', 'Breakfast'], address: 'Hadimba Road, Old Manali', coordinates: { lat: 32.2508, lng: 77.1886 }, availableRooms: 12, image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80' },
  { name: 'SeaBreeze Boutique Beach Resort', destinationSlug: 'goa', destinationName: 'Goa', city: 'Calangute', rating: 4, pricePerNightINR: 5200, roomTypes: [{ name: 'Pool Access King', pricePerNightINR: 5200, capacity: 2 }, { name: 'Cabana Villa', pricePerNightINR: 8900, capacity: 3 }], amenities: ['Pool', 'Beach Access', 'Restaurant', 'Parking'], address: 'Calangute–Baga Stretch, North Goa', coordinates: { lat: 15.5439, lng: 73.7553 }, availableRooms: 15, image: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=900&q=80' },
  { name: 'Kumarakom Lagoon Resort', destinationSlug: 'kerala', destinationName: 'Kerala', city: 'Alleppey', rating: 5, pricePerNightINR: 16500, roomTypes: [{ name: 'Heritage Lake Villa', pricePerNightINR: 16500, capacity: 2 }], amenities: ['Ayurveda Spa', 'Infinity Pool', 'Kayaks'], address: 'Vembanad Lake Shore, Kerala', coordinates: { lat: 9.6175, lng: 76.4301 }, availableRooms: 6, image: 'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=900&q=80' },
  { name: 'Alaya Jungle Villa Ubud', destinationSlug: 'bali', destinationName: 'Bali', city: 'Ubud', rating: 5, pricePerNightINR: 10800, roomTypes: [{ name: 'Private Pool Villa', pricePerNightINR: 10800, capacity: 2 }], amenities: ['Private Pool', 'Spa', 'Floating Breakfast'], address: 'Hanoman Street, Ubud, Bali', coordinates: { lat: -8.5142, lng: 115.2633 }, availableRooms: 7, image: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=900&q=80' },
  { name: 'Hôtel La Comtesse Eiffel', destinationSlug: 'paris', destinationName: 'Paris', city: 'Paris', rating: 4, pricePerNightINR: 19200, roomTypes: [{ name: 'Classic Eiffel View', pricePerNightINR: 19200, capacity: 2 }], amenities: ['Eiffel View', 'Metro Nearby', 'Breakfast'], address: '29 Avenue de Tourville, Paris', coordinates: { lat: 48.8543, lng: 2.309 }, availableRooms: 9, image: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=900&q=80' },
  { name: 'Address Marina Skyline', destinationSlug: 'dubai', destinationName: 'Dubai', city: 'Dubai', rating: 5, pricePerNightINR: 16200, roomTypes: [{ name: 'Marina View Deluxe', pricePerNightINR: 16200, capacity: 2 }], amenities: ['Infinity Pool', 'Business Center', 'Spa'], address: 'Dubai Marina, UAE', coordinates: { lat: 25.0764, lng: 55.1407 }, availableRooms: 14, image: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=900&q=80' },
  { name: 'Hotel Bellevue Lucerne', destinationSlug: 'switzerland', destinationName: 'Switzerland', city: 'Lucerne', rating: 4, pricePerNightINR: 22500, roomTypes: [{ name: 'Lake Balcony Double', pricePerNightINR: 22500, capacity: 2 }], amenities: ['Lake View', 'Rail Access', 'Breakfast'], address: 'Pilatusstrasse, Lucerne', coordinates: { lat: 47.0502, lng: 8.3093 }, availableRooms: 5, image: 'https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=900&q=80' },
];

const transportsSeed = [
  { type: 'flight', provider: 'IndiGo (Sample)', code: '6E-204', routeFrom: 'Delhi', routeTo: 'Srinagar', destinationSlug: 'kashmir', departureTime: '06:45', arrivalTime: '08:20', duration: '1h 35m', pricePerPersonINR: 5400, seatsAvailable: 24, cabinOrClass: 'Economy' },
  { type: 'flight', provider: 'Air India (Sample)', code: 'AI-825', routeFrom: 'Mumbai', routeTo: 'Goa', destinationSlug: 'goa', departureTime: '09:15', arrivalTime: '10:30', duration: '1h 15m', pricePerPersonINR: 3800, seatsAvailable: 32, cabinOrClass: 'Economy' },
  { type: 'flight', provider: 'Vistara (Sample)', code: 'UK-881', routeFrom: 'Delhi', routeTo: 'Kochi', destinationSlug: 'kerala', departureTime: '07:20', arrivalTime: '10:40', duration: '3h 20m', pricePerPersonINR: 6200, seatsAvailable: 19, cabinOrClass: 'Economy' },
  { type: 'flight', provider: 'Emirates (Sample)', code: 'EK-511', routeFrom: 'Delhi', routeTo: 'Dubai', destinationSlug: 'dubai', departureTime: '04:15', arrivalTime: '06:45', duration: '4h 00m', pricePerPersonINR: 15900, seatsAvailable: 18, cabinOrClass: 'Economy' },
  { type: 'flight', provider: 'Air France (Sample)', code: 'AF-225', routeFrom: 'Delhi', routeTo: 'Paris', destinationSlug: 'paris', departureTime: '01:50', arrivalTime: '07:35', duration: '9h 15m', pricePerPersonINR: 38500, seatsAvailable: 14, cabinOrClass: 'Economy' },
  { type: 'flight', provider: 'Batik Air (Sample)', code: 'ID-6012', routeFrom: 'Mumbai', routeTo: 'Bali', destinationSlug: 'bali', departureTime: '22:10', arrivalTime: '08:45', duration: '8h 05m', pricePerPersonINR: 19400, seatsAvailable: 16, cabinOrClass: 'Economy' },
  { type: 'flight', provider: 'SWISS (Sample)', code: 'LX-147', routeFrom: 'Delhi', routeTo: 'Zurich', destinationSlug: 'switzerland', departureTime: '01:15', arrivalTime: '06:30', duration: '8h 45m', pricePerPersonINR: 42900, seatsAvailable: 11, cabinOrClass: 'Economy' },
  { type: 'flight', provider: 'Singapore Airlines (Sample)', code: 'SQ-403', routeFrom: 'Delhi', routeTo: 'Singapore', destinationSlug: 'singapore', departureTime: '21:55', arrivalTime: '06:10', duration: '5h 45m', pricePerPersonINR: 17800, seatsAvailable: 20, cabinOrClass: 'Economy' },
  { type: 'train', provider: 'Vande Bharat Express', code: '22439', routeFrom: 'Delhi', routeTo: 'Katra', destinationSlug: 'kashmir', departureTime: '06:00', arrivalTime: '14:00', duration: '8h 00m', pricePerPersonINR: 1650, seatsAvailable: 40, cabinOrClass: 'Chair Car' },
  { type: 'bus', provider: 'HPTDC Volvo AC', code: 'HP-V09', routeFrom: 'Delhi', routeTo: 'Manali', destinationSlug: 'manali', departureTime: '18:30', arrivalTime: '07:30', duration: '13h 00m', pricePerPersonINR: 1450, seatsAvailable: 28, cabinOrClass: 'Semi-Sleeper' },
];

const seasonalSeed = [
  {
    season: 'Summer',
    monthsLabel: 'March – June',
    months: [3, 4, 5, 6],
    headline: 'Beat the Heat in Alpine Escapes & Breezy Islands',
    description: 'Escape rising plains temperatures with crisp Himalayan valleys, European spring blooms, and dry Balinese sunsets.',
    weatherSummary: '10°C – 22°C in mountain regions; pleasant shoulder warmth internationally.',
    destinationSlugs: ['kashmir', 'manali', 'ladakh', 'shimla', 'switzerland', 'bali', 'japan'],
    festivals: ['Tulip Festival (Kashmir)', 'Cherry Blossom Sakura (Japan)', 'Hemis Festival (Ladakh)'],
    activities: ['High-pass road trips', 'Glacier gondolas', 'Sunrise hikes', 'Cherry blossom walks'],
    image: 'https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=1000&q=80',
  },
  {
    season: 'Monsoon',
    monthsLabel: 'July – September',
    months: [7, 8, 9],
    headline: 'Emerald Waterfalls, Ayurveda & High-Altitude Wonders',
    description: 'Experience lush rainforests, misty valleys, and rain-shadow Ladakh in peak beauty while saving up to 30% on stays.',
    weatherSummary: 'Refreshing tropical showers in coastal India; clear sunny skies in Ladakh & Bali.',
    destinationSlugs: ['meghalaya', 'kerala', 'ladakh', 'bali', 'singapore', 'malaysia'],
    festivals: ['Onam Harvest Festival (Kerala)', 'Ubud Writers & Arts Season (Bali)'],
    activities: ['Ayurveda retreats', 'Waterfall trekking', 'Crystal canyon drives', 'Backwater canoeing'],
    image: 'https://images.unsplash.com/photo-1623945359666-e6f0c11b2a14?auto=format&fit=crop&w=1000&q=80',
  },
  {
    season: 'Winter',
    monthsLabel: 'November – February',
    months: [11, 12, 1, 2],
    headline: 'Golden Beaches, Royal Heritage & Snowy Wonderlands',
    description: 'Ideal weather sweeps across Goa, Rajasthan, Dubai, and Maldives — while Gulmarg and Switzerland transform into ski paradises.',
    weatherSummary: '22°C – 29°C across beaches & desert hubs; crisp snow in northern peaks.',
    destinationSlugs: ['goa', 'jaipur', 'dubai', 'maldives', 'thailand', 'andaman', 'switzerland'],
    festivals: ['Jaipur Literature Festival', 'Dubai Shopping Festival', 'Goa Carnival'],
    activities: ['Desert safaris', 'Scuba diving', 'Skiing & snowboarding', 'Royal fort walks'],
    image: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1000&q=80',
  },
  {
    season: 'Holidays',
    monthsLabel: 'October – January (Festive)',
    months: [10, 11, 12, 1],
    headline: 'Curated Festive & Year-End Getaways',
    description: 'Celebrate Diwali, Christmas, and New Year across twinkling European boulevards, tropical island villas, and cozy heritage havelis.',
    weatherSummary: 'Comfortable sightseeing weather across India, UAE, SE Asia & festive Europe.',
    destinationSlugs: ['paris', 'dubai', 'goa', 'kerala', 'bali', 'singapore', 'jaipur'],
    festivals: ['Diwali Illuminations (India)', 'Christmas Markets (Europe)', 'NYE Marina Fireworks (Dubai)'],
    activities: ['Gala dinners', 'Family resort retreats', 'Festive shopping', 'Sunset cruises'],
    image: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1000&q=80',
  },
  {
    season: 'Spring',
    monthsLabel: 'March – May',
    months: [3, 4, 5],
    headline: 'Blossoms, Mild Skies & Shoulder-Season Savings',
    description: 'Savor golden mornings before peak summer crowds in Paris, Italy, Japan, Rishikesh, and Kashmir’s tulip gardens.',
    weatherSummary: '15°C – 25°C mild sunny days with crisp evenings.',
    destinationSlugs: ['japan', 'paris', 'italy', 'kashmir', 'rishikesh', 'shimla'],
    festivals: ['International Yoga Festival (Rishikesh)', 'Hanami Blossom Picnic (Japan)', 'Tulip Show'],
    activities: ['River rafting', 'Cycling city tours', 'Café terrace afternoons', 'Heritage walks'],
    image: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1000&q=80',
  },
];

const reviewsSeed = [
  { authorName: 'Aarav Sharma', targetType: 'destination', targetSlug: 'kashmir', targetName: 'Kashmir', rating: 5, title: 'Unforgettable Dal Lake morning!', comment: 'Every transfer ran like clockwork and our family loved the Pahalgam meadows. The houseboat stay felt timeless.', tripType: 'Family', verifiedBooking: true, photos: ['https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=600&q=80'] },
  { authorName: 'Priya Menon', targetType: 'package', targetSlug: 'bali-couple-escape', targetName: 'Bali Romantic Pool Villa Escape', rating: 5, title: 'Dreamiest villa & floating breakfast', comment: 'Ubud private villa and Nusa Penida boat day were seamless. Transparent pricing with zero surprise add-ons.', tripType: 'Couple', verifiedBooking: true, photos: ['https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=600&q=80'] },
  { authorName: 'Rohan Kapoor', targetType: 'destination', targetSlug: 'switzerland', targetName: 'Switzerland', rating: 5, title: 'Scenic rail perfection', comment: 'TravelWorld’s Smart Trip Planner saved us hours picking the Swiss Pass route around Lucerne and Interlaken.', tripType: 'Friends', verifiedBooking: true, photos: [] },
  { authorName: 'Sneha Kulkarni', targetType: 'package', targetSlug: 'kerala-family-backwaters', targetName: 'Kerala Family Hills & Backwaters', rating: 5, title: 'Smooth trip for kids and grandparents', comment: 'Pacing between Munnar and Alleppey was thoughtful. Our houseboat chef cooked an incredible vegetarian Sadya.', tripType: 'Family', verifiedBooking: true, photos: [] },
  { authorName: 'Vikram Nair', targetType: 'destination', targetSlug: 'goa', targetName: 'Goa', rating: 4, title: 'Great mix of adventure and chill', comment: 'Loved the water sports and Fontainhas walking route. South Goa beaches were super clean at sunrise.', tripType: 'Friends', verifiedBooking: false, photos: [] },
  { authorName: 'Meera Joshi', targetType: 'destination', targetSlug: 'paris', targetName: 'Paris', rating: 5, title: 'Effortless European holiday', comment: 'Evening Seine cruise and pre-booked Louvre timing made Paris totally stress-free.', tripType: 'Couple', verifiedBooking: true, photos: [] },
];

async function seedDatabase({ closeOnDone = true } = {}) {
  await connectDB();
  console.log('[Seed] Seeding TravelWorld database...');

  // Users
  const adminHash = await bcrypt.hash(config.adminPassword, 10);
  const demoHash = await bcrypt.hash(config.demoUserPassword, 10);

  await User.findOneAndUpdate(
    { email: config.adminEmail.toLowerCase() },
    {
      name: 'TravelWorld Admin',
      email: config.adminEmail.toLowerCase(),
      passwordHash: adminHash,
      role: 'admin',
      emailVerified: true,
      phone: '+91 98765 00001',
      city: 'Mumbai',
    },
    { upsert: true, new: true }
  );

  await User.findOneAndUpdate(
    { email: config.demoUserEmail.toLowerCase() },
    {
      name: 'Ananya Verma',
      email: config.demoUserEmail.toLowerCase(),
      passwordHash: demoHash,
      role: 'user',
      phone: '+91 98765 43210',
      city: 'Bengaluru',
    },
    { upsert: true, new: true }
  );

  // Destinations
  const destIdMap = {};
  for (const dest of destinationsData) {
    const saved = await Destination.findOneAndUpdate({ slug: dest.slug }, dest, { upsert: true, new: true });
    destIdMap[dest.slug] = saved._id;
  }
  console.log(`[Seed] Upserted ${destinationsData.length} destinations.`);

  // Packages
  for (const pkg of packagesData) {
    await Package.findOneAndUpdate(
      { slug: pkg.slug },
      { ...pkg, destination: destIdMap[pkg.destinationSlug] || null },
      { upsert: true, new: true }
    );
  }
  console.log(`[Seed] Upserted ${packagesData.length} travel packages.`);

  // Hotels
  const existingHotels = await Hotel.countDocuments();
  if (existingHotels === 0) {
    await Hotel.insertMany(hotelsSeed);
    console.log(`[Seed] Inserted ${hotelsSeed.length} sample hotels.`);
  }

  // Transports
  const existingTransports = await Transport.countDocuments();
  if (existingTransports === 0) {
    await Transport.insertMany(transportsSeed);
    console.log(`[Seed] Inserted ${transportsSeed.length} sample transports.`);
  }

  // Seasonal recommendations
  for (const s of seasonalSeed) {
    await SeasonalRecommendation.findOneAndUpdate({ season: s.season }, s, { upsert: true, new: true });
  }
  console.log(`[Seed] Upserted ${seasonalSeed.length} seasonal recommendations.`);

  // Reviews
  const existingReviews = await Review.countDocuments();
  if (existingReviews === 0) {
    await Review.insertMany(reviewsSeed);
    console.log(`[Seed] Inserted ${reviewsSeed.length} sample reviews.`);
  }

  console.log('[Seed] Done!');
  if (closeOnDone) {
    process.exit(0);
  }
}

if (require.main === module) {
  seedDatabase({ closeOnDone: true }).catch((err) => {
    console.error('[Seed] Failed:', err.message);
    process.exit(1);
  });
}

module.exports = seedDatabase;

const mongoose = require('mongoose');

const poiSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    type: { type: String, enum: ['attraction', 'hotel', 'restaurant', 'activity'], default: 'attraction' },
    description: { type: String, default: '' },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    priceRange: { type: String, default: '' },
  },
  { _id: false }
);

const destinationSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    region: { type: String, enum: ['India', 'International'], required: true },
    category: {
      type: String,
      enum: ['Beaches', 'Mountains', 'Heritage', 'Luxury', 'Adventure', 'Nature', 'City', 'Wellness', 'Honeymoon'],
      default: 'Nature',
    },
    tagline: { type: String, default: '' },
    description: { type: String, required: true },
    image: { type: String, required: true },
    gallery: [{ type: String }],
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    startingPriceINR: { type: Number, required: true, min: 0 },
    priceLabel: { type: String, default: 'Estimated' },
    bestSeason: { type: String, required: true },
    bestMonths: [{ type: Number, min: 1, max: 12 }],
    recommendedDuration: { type: String, required: true },
    estimatedDailyBudgetINR: {
      budget: { type: Number, default: 2500 },
      standard: { type: Number, default: 5500 },
      luxury: { type: Number, default: 14000 },
    },
    attractions: [{ type: String }],
    hiddenGems: [{ type: String }],
    nearbyAttractions: [{ type: String }],
    activities: [{ type: String }],
    accommodations: [
      {
        name: String,
        tier: { type: String, enum: ['Budget', 'Standard', 'Luxury'] },
        estimatedPerNightINR: Number,
      },
    ],
    foodAndCulture: { type: String, default: '' },
    travelTips: [{ type: String }],
    safetyInfo: { type: String, default: '' },
    pointsOfInterest: [poiSchema],
    weatherProfile: {
      avgTempC: { type: Number, default: 24 },
      climate: { type: String, default: 'Temperate' },
      condition: { type: String, default: 'Pleasant & Clear' },
    },
    featured: { type: Boolean, default: false },
    popular: { type: Boolean, default: false },
    rating: { type: Number, default: 4.6, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

destinationSchema.index({ region: 1, category: 1, startingPriceINR: 1 });
destinationSchema.index({ name: 'text', country: 'text', description: 'text' });

module.exports = mongoose.model('Destination', destinationSchema);

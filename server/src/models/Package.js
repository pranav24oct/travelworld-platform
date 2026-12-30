const mongoose = require('mongoose');

const packageSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    destination: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination' },
    destinationName: { type: String, required: true, trim: true },
    destinationSlug: { type: String, required: true, trim: true },
    country: { type: String, required: true },
    region: { type: String, enum: ['India', 'International'], required: true },
    groupCategory: {
      type: String,
      enum: ['Family', 'Friends', 'Couple', 'Solo', 'Student', 'Corporate', 'Business', 'Adventure', 'Weekend', 'Religious'],
      required: true,
    },
    durationDays: { type: Number, required: true, min: 1 },
    durationNights: { type: Number, required: true, min: 0 },
    durationLabel: { type: String, required: true },
    pricePerPersonINR: { type: Number, required: true, min: 0 },
    originalPriceINR: { type: Number, default: 0 },
    priceLabel: { type: String, default: 'Estimated' },
    minTravellers: { type: Number, default: 1 },
    maxTravellers: { type: Number, default: 20 },
    image: { type: String, required: true },
    summary: { type: String, required: true },
    hotelInfo: {
      name: { type: String, required: true },
      rating: { type: Number, default: 4 },
      roomType: { type: String, default: 'Deluxe Room' },
      amenities: [{ type: String }],
    },
    transportInfo: {
      mode: { type: String, default: 'Private Cab / Flight' },
      details: { type: String, default: 'Airport/station pickup & drop plus local transfers' },
    },
    mealPlan: { type: String, default: 'Daily Breakfast & Dinner' },
    serviceBreakdown: {
      transportation: { type: String, default: '' },
      accommodation: { type: String, default: '' },
      dailyMeals: { type: String, default: '' },
      localSightseeing: { type: String, default: '' },
      tourGuide: { type: String, default: '' },
      entryTickets: { type: String, default: '' },
      activities: { type: String, default: '' },
      pickupDrop: { type: String, default: '' },
      travelAssistance: { type: String, default: '24/7 Trip Support Desk' },
      inclusionsSummary: { type: String, default: '' },
    },
    inclusions: [{ type: String }],
    exclusions: [{ type: String }],
    optionalServices: [
      {
        name: { type: String, required: true },
        priceINR: { type: Number, required: true },
        description: { type: String, default: '' },
      },
    ],
    itinerary: [
      {
        day: Number,
        title: String,
        description: String,
        meals: String,
        stay: String,
      },
    ],
    availableSlots: { type: Number, default: 15, min: 0 },
    availableDates: [{ type: String }],
    featured: { type: Boolean, default: false },
    rating: { type: Number, default: 4.7, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

packageSchema.index({ groupCategory: 1, region: 1, pricePerPersonINR: 1, durationDays: 1 });

module.exports = mongoose.model('Package', packageSchema);

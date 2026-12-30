const mongoose = require('mongoose');

const hotelSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    destinationSlug: { type: String, required: true, trim: true },
    destinationName: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    rating: { type: Number, default: 4, min: 1, max: 5 },
    pricePerNightINR: { type: Number, required: true, min: 0 },
    priceLabel: { type: String, default: 'Estimated' },
    roomTypes: [
      {
        name: String,
        pricePerNightINR: Number,
        capacity: Number,
      },
    ],
    amenities: [{ type: String }],
    address: { type: String, default: '' },
    coordinates: {
      lat: { type: Number, default: 20.5937 },
      lng: { type: Number, default: 78.9629 },
    },
    cancellationPolicy: { type: String, default: 'Free cancellation up to 48 hours prior to check-in (estimate)' },
    availableRooms: { type: Number, default: 10, min: 0 },
    image: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Hotel', hotelSchema);

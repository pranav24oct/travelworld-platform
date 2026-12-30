const mongoose = require('mongoose');

const transportSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['flight', 'train', 'bus', 'cab'], required: true },
    provider: { type: String, required: true, trim: true },
    code: { type: String, default: '' },
    routeFrom: { type: String, required: true, trim: true },
    routeTo: { type: String, required: true, trim: true },
    destinationSlug: { type: String, default: '' },
    departureTime: { type: String, default: '08:00' },
    arrivalTime: { type: String, default: '10:30' },
    duration: { type: String, default: '2h 30m' },
    pricePerPersonINR: { type: Number, required: true, min: 0 },
    seatsAvailable: { type: Number, default: 20, min: 0 },
    cabinOrClass: { type: String, default: 'Standard' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Transport', transportSchema);

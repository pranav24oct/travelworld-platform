const mongoose = require('mongoose');

const savedTripSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    origin: { type: String, default: '' },
    destination: { type: String, required: true },
    destinationSlug: { type: String, default: '' },
    startDate: { type: String, default: '' },
    returnDate: { type: String, default: '' },
    travellers: { type: Number, default: 2 },
    category: { type: String, default: 'Balanced' },
    budgetTier: { type: String, default: 'Standard' },
    transport: { type: String, default: 'Flight' },
    accommodation: { type: String, default: '3-4 Star Hotel' },
    itinerary: [{ type: mongoose.Schema.Types.Mixed }],
    estimatedCost: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SavedTrip', savedTripSchema);

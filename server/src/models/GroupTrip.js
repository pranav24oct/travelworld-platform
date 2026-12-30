const mongoose = require('mongoose');

const groupTripSchema = new mongoose.Schema(
  {
    creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    destination: { type: String, required: true, trim: true },
    destinationSlug: { type: String, default: '' },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    inviteCode: { type: String, required: true, unique: true },
    budgetPerPersonINR: { type: Number, default: 25000 },
    status: { type: String, enum: ['planning', 'active', 'completed', 'cancelled'], default: 'planning' },
    bookingRef: { type: String, default: '' },
    bookingStatus: { type: String, default: 'Not booked yet' },
    itinerary: [
      {
        day: Number,
        title: String,
        activity: String,
        costINR: { type: Number, default: 0 },
      },
    ],
    participants: [
      {
        name: { type: String, required: true },
        email: { type: String, required: true, lowercase: true },
        role: { type: String, enum: ['organizer', 'member'], default: 'member' },
        status: { type: String, enum: ['invited', 'confirmed', 'declined'], default: 'invited' },
        paidAmountINR: { type: Number, default: 0 },
      },
    ],
    expenses: [
      {
        title: { type: String, required: true },
        category: { type: String, default: 'General' },
        amountINR: { type: Number, required: true, min: 0 },
        paidBy: { type: String, required: true },
        splitCount: { type: Number, default: 1 },
        date: { type: String, default: '' },
      },
    ],
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('GroupTrip', groupTripSchema);

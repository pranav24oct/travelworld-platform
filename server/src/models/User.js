const mongoose = require('mongoose');

const savedTravellerSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    dateOfBirth: { type: String, default: '' },
    gender: { type: String, enum: ['Male', 'Female', 'Other', ''], default: '' },
    nationality: { type: String, default: 'IN' },
    passportNumber: { type: String, default: '' },
    passportExpiry: { type: String, default: '' },
    berthPreference: { type: String, default: '' },
    mealPreference: { type: String, default: '' },
  },
  { timestamps: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, trim: true, default: '' },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    city: { type: String, trim: true, default: '' },
    emailVerified: { type: Boolean, default: false },
    emailVerificationToken: { type: String, select: false, default: null },
    passwordResetToken: { type: String, select: false, default: null },
    passwordResetExpires: { type: Date, select: false, default: null },
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Destination' }],
    favouriteHotels: [
      {
        hotelId: String,
        name: String,
        city: String,
        provider: String,
        savedAt: { type: Date, default: Date.now },
      },
    ],
    favouriteFlights: [
      {
        flightKey: String,
        origin: String,
        destination: String,
        airline: String,
        provider: String,
        savedAt: { type: Date, default: Date.now },
      },
    ],
    savedTravellers: [savedTravellerSchema],
    preferences: {
      budgetTier: { type: String, enum: ['Budget', 'Standard', 'Luxury'], default: 'Standard' },
      travelStyle: { type: String, default: 'Balanced' },
      currency: { type: String, default: 'INR' },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);

const mongoose = require('mongoose');

const passengerSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    age: { type: Number, default: null },
    gender: { type: String, default: '' },
    type: { type: String, enum: ['ADULT', 'CHILD', 'INFANT'], default: 'ADULT' },
    dateOfBirth: { type: String, default: '' },
    nationality: { type: String, default: 'IN' },
    documentNumber: { type: String, default: '' },
    berthPreference: { type: String, default: '' },
    seatPreference: { type: String, default: '' },
    mealPreference: { type: String, default: '' },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    bookingRef: { type: String, required: true, unique: true },
    invoiceNumber: { type: String, default: '' },
    idempotencyKey: { type: String, unique: true, sparse: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    package: { type: mongoose.Schema.Types.ObjectId, ref: 'Package', default: null },
    bookingType: {
      type: String,
      enum: ['package', 'custom', 'planner', 'flight', 'hotel', 'train'],
      default: 'package',
    },
    provider: { type: String, default: 'travelworld_request' },
    providerBookingRef: { type: String, default: '' },
    pnr: { type: String, default: '' },
    customerName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    destination: { type: String, required: true, trim: true },
    origin: { type: String, default: '' },
    travelDate: { type: String, required: true },
    returnDate: { type: String, default: '' },
    travellers: { type: Number, required: true, min: 1, max: 100 },
    passengers: [passengerSchema],
    packageName: { type: String, default: 'Custom Trip Request' },
    selectedOptionalServices: [
      {
        name: String,
        priceINR: Number,
      },
    ],
    providerOfferSnapshot: { type: mongoose.Schema.Types.Mixed, default: null },
    customDetails: { type: mongoose.Schema.Types.Mixed, default: null },
    specialRequirements: { type: String, default: '' },
    priceBreakdown: {
      perPersonINR: { type: Number, default: 0 },
      optionalAddonsINR: { type: Number, default: 0 },
      subtotalINR: { type: Number, default: 0 },
      taxesAndFeesINR: { type: Number, default: 0 },
      totalINR: { type: Number, default: 0 },
      currency: { type: String, default: 'INR' },
      isEstimate: { type: Boolean, default: true },
      originalQuotedTotalINR: { type: Number, default: 0 },
      priceChanged: { type: Boolean, default: false },
      lastPriceCheckedAt: { type: Date, default: null },
    },
    componentStatus: {
      flight: { type: String, enum: ['not_included', 'pending_verification', 'confirmed', 'unavailable'], default: 'not_included' },
      hotel: { type: String, enum: ['not_included', 'pending_verification', 'confirmed', 'unavailable'], default: 'not_included' },
      train: { type: String, enum: ['not_included', 'pending_verification', 'confirmed', 'unavailable'], default: 'not_included' },
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'order_created', 'paid', 'failed', 'refund_requested', 'refunded'],
      default: 'pending',
    },
    paymentProvider: { type: String, enum: ['none', 'razorpay'], default: 'none' },
    paymentOrderId: { type: String, default: '' },
    paymentId: { type: String, default: '' },
    paymentMethod: { type: String, default: '' },
    paymentUtr: { type: String, default: '' },
    paymentSignatureVerified: { type: Boolean, default: false },
    refund: {
      refundId: { type: String, default: '' },
      amountINR: { type: Number, default: 0 },
      status: { type: String, enum: ['none', 'requested', 'processing', 'processed', 'rejected'], default: 'none' },
      reason: { type: String, default: '' },
      refundUpiOrPhone: { type: String, default: '' },
      transactionRef: { type: String, default: '' },
      adminNote: { type: String, default: '' },
      requestedAt: { type: Date, default: null },
      processedAt: { type: Date, default: null },
    },
    cancellation: {
      requested: { type: Boolean, default: false },
      reason: { type: String, default: '' },
      requestedAt: { type: Date, default: null },
      cancelledAt: { type: Date, default: null },
    },
    isSimulated: { type: Boolean, default: false },
    providerConfirmationId: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending_review', 'awaiting_payment', 'confirmed', 'cancellation_requested', 'cancelled'],
      default: 'pending_review',
    },
    adminNotes: { type: String, default: '' },
    statusHistory: [
      {
        status: String,
        note: String,
        updatedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

bookingSchema.index({ user: 1, createdAt: -1 });
bookingSchema.index({ status: 1, createdAt: -1 });
bookingSchema.index({ bookingType: 1, createdAt: -1 });

module.exports = mongoose.model('Booking', bookingSchema);

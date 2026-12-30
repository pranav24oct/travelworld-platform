const mongoose = require('mongoose');

const merchantSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    businessName: { type: String, default: 'TravelWorld' },
    paymentPhone: { type: String, default: '', trim: true },
    upiId: { type: String, default: '', trim: true },
    beneficiaryName: { type: String, default: '', trim: true },
    enableDirectUpi: { type: Boolean, default: false },
    paymentNote: {
      type: String,
      default: 'After completing a direct UPI transfer, submit your 12-digit UTR/transaction reference for manual admin verification.',
    },
    refundPolicySummary: {
      type: String,
      default:
        'Cancellations requested 7+ days before travel are eligible for review toward a full refund (less any non-refundable supplier fees). Processed refunds typically reflect within 5–7 business days.',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('MerchantSettings', merchantSettingsSchema);

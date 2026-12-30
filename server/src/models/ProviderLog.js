const mongoose = require('mongoose');

const providerLogSchema = new mongoose.Schema(
  {
    service: {
      type: String,
      enum: ['flight', 'train', 'hotel', 'payment', 'weather', 'currency', 'notification', 'map'],
      required: true,
    },
    provider: { type: String, required: true },
    action: { type: String, required: true },
    status: { type: String, enum: ['ok', 'error', 'unconfigured', 'rate_limited'], required: true },
    statusCode: { type: Number, default: null },
    latencyMs: { type: Number, default: 0 },
    message: { type: String, default: '' },
    meta: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

providerLogSchema.index({ createdAt: -1 });
providerLogSchema.index({ service: 1, status: 1 });

module.exports = mongoose.model('ProviderLog', providerLogSchema);

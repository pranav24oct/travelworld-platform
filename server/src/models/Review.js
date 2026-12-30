const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    authorName: { type: String, required: true, trim: true },
    targetType: { type: String, enum: ['destination', 'package', 'hotel'], required: true },
    targetSlug: { type: String, required: true, trim: true },
    targetName: { type: String, required: true, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    comment: { type: String, required: true, trim: true, maxlength: 1500 },
    photos: [{ type: String }],
    tripType: { type: String, default: 'Leisure' },
    verifiedBooking: { type: Boolean, default: false },
    status: { type: String, enum: ['published', 'hidden'], default: 'published' },
  },
  { timestamps: true }
);

reviewSchema.index({ targetType: 1, targetSlug: 1, status: 1 });

module.exports = mongoose.model('Review', reviewSchema);

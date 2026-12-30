const mongoose = require('mongoose');

const seasonalRecommendationSchema = new mongoose.Schema(
  {
    season: {
      type: String,
      enum: ['Summer', 'Winter', 'Monsoon', 'Holidays', 'Spring'],
      required: true,
      unique: true,
    },
    monthsLabel: { type: String, required: true },
    months: [{ type: Number, min: 1, max: 12 }],
    headline: { type: String, required: true },
    description: { type: String, required: true },
    weatherSummary: { type: String, default: '' },
    destinationSlugs: [{ type: String }],
    festivals: [{ type: String }],
    activities: [{ type: String }],
    image: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SeasonalRecommendation', seasonalRecommendationSchema);

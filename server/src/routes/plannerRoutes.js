const express = require('express');
const Destination = require('../models/Destination');
const SavedTrip = require('../models/SavedTrip');
const SeasonalRecommendation = require('../models/SeasonalRecommendation');
const { authRequired } = require('../middleware/auth');
const { generateItinerary } = require('../services/plannerService');

const router = express.Router();

router.post('/generate', async (req, res, next) => {
  try {
    const {
      origin = 'Delhi',
      destinationSlug,
      destinationName,
      startDate,
      returnDate,
      travellers = 2,
      category = 'Balanced',
      budgetTier = 'Standard',
      transport = 'Flight',
      accommodation = '3-4 Star Hotel',
    } = req.body;

    let destination = null;
    if (destinationSlug) {
      destination = await Destination.findOne({ slug: String(destinationSlug).toLowerCase(), isActive: true }).lean();
    }
    if (!destination && destinationName) {
      const safe = new RegExp(String(destinationName).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      destination = await Destination.findOne({ name: safe, isActive: true }).lean();
    }
    if (!destination) {
      return res.status(404).json({ error: 'Selected destination was not found.' });
    }

    const plan = generateItinerary({
      origin,
      destination,
      startDate,
      returnDate,
      travellers,
      category,
      budgetTier,
      transport,
      accommodation,
    });

    return res.json({ plan });
  } catch (err) {
    return next(err);
  }
});

router.post('/saved', authRequired, async (req, res, next) => {
  try {
    const { title, origin, destination, destinationSlug, startDate, returnDate, travellers, category, budgetTier, transport, accommodation, itinerary, estimatedCost } = req.body;
    if (!destination) {
      return res.status(400).json({ error: 'Destination is required to save a trip.' });
    }
    const trip = await SavedTrip.create({
      user: req.user._id,
      title: title || `${destination} Smart Trip`,
      origin: origin || '',
      destination,
      destinationSlug: destinationSlug || '',
      startDate: startDate || '',
      returnDate: returnDate || '',
      travellers: Number(travellers) || 2,
      category: category || 'Balanced',
      budgetTier: budgetTier || 'Standard',
      transport: transport || 'Flight',
      accommodation: accommodation || '3-4 Star Hotel',
      itinerary: Array.isArray(itinerary) ? itinerary : [],
      estimatedCost: estimatedCost || null,
    });
    return res.status(201).json({ trip });
  } catch (err) {
    return next(err);
  }
});

router.get('/saved', authRequired, async (req, res, next) => {
  try {
    const trips = await SavedTrip.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    return res.json({ trips });
  } catch (err) {
    return next(err);
  }
});

router.delete('/saved/:id', authRequired, async (req, res, next) => {
  try {
    const deleted = await SavedTrip.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!deleted) return res.status(404).json({ error: 'Saved trip not found.' });
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

router.get('/seasonal', async (_req, res, next) => {
  try {
    const currentMonth = new Date().getMonth() + 1;
    const seasons = await SeasonalRecommendation.find({ isActive: true }).lean();
    const allDestinations = await Destination.find({ isActive: true })
      .select('slug name country region image category startingPriceINR bestSeason bestMonths rating weatherProfile')
      .lean();

    const destMap = Object.fromEntries(allDestinations.map((d) => [d.slug, d]));
    const enriched = seasons.map((s) => ({
      ...s,
      isCurrentSeason: (s.months || []).includes(currentMonth),
      destinations: (s.destinationSlugs || []).map((slug) => destMap[slug]).filter(Boolean),
    }));

    const bestThisMonth = allDestinations.filter((d) => (d.bestMonths || []).includes(currentMonth));

    return res.json({
      currentMonth,
      currentMonthName: new Date().toLocaleString('en-US', { month: 'long' }),
      seasons: enriched,
      bestThisMonth,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

const express = require('express');
const Review = require('../models/Review');
const Destination = require('../models/Destination');
const Package = require('../models/Package');
const Booking = require('../models/Booking');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { targetType, targetSlug, limit = 20 } = req.query;
    const filter = { status: 'published' };
    if (targetType) filter.targetType = targetType;
    if (targetSlug) filter.targetSlug = targetSlug;
    const reviews = await Review.find(filter)
      .sort({ createdAt: -1 })
      .limit(Math.min(50, Number(limit) || 20))
      .lean();
    return res.json({ reviews });
  } catch (err) {
    return next(err);
  }
});

router.post('/', optionalAuth, async (req, res, next) => {
  try {
    const { authorName, targetType = 'destination', targetSlug, targetName, rating, title, comment, photos = [], tripType = 'Leisure' } = req.body;
    const name = req.user ? req.user.name : String(authorName || '').trim();
    if (!name || !targetSlug || !rating || !title || !comment) {
      return res.status(400).json({ error: 'Name, target, rating, title, and review comment are required.' });
    }
    const cleanPhotos = Array.isArray(photos)
      ? photos.filter((url) => typeof url === 'string' && /^https?:\/\//i.test(url.trim())).slice(0, 4)
      : [];

    let verifiedBooking = false;
    if (req.user) {
      const bookingMatch = await Booking.findOne({
        $or: [{ user: req.user._id }, { email: req.user.email }],
        status: 'confirmed',
      }).lean();
      verifiedBooking = Boolean(bookingMatch);
    }

    const review = await Review.create({
      user: req.user ? req.user._id : null,
      authorName: name,
      targetType: ['destination', 'package', 'hotel'].includes(targetType) ? targetType : 'destination',
      targetSlug: String(targetSlug).toLowerCase().trim(),
      targetName: String(targetName || targetSlug).trim(),
      rating: Math.max(1, Math.min(5, Number(rating))),
      title: String(title).trim(),
      comment: String(comment).trim(),
      photos: cleanPhotos,
      tripType,
      verifiedBooking,
      status: 'published',
    });

    // Update average rating on destination/package
    const stats = await Review.aggregate([
      { $match: { targetType: review.targetType, targetSlug: review.targetSlug, status: 'published' } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    if (stats[0]) {
      const rounded = Math.round(stats[0].avg * 10) / 10;
      if (review.targetType === 'destination') {
        await Destination.findOneAndUpdate({ slug: review.targetSlug }, { rating: rounded, reviewCount: stats[0].count });
      } else if (review.targetType === 'package') {
        await Package.findOneAndUpdate({ slug: review.targetSlug }, { rating: rounded, reviewCount: stats[0].count });
      }
    }

    return res.status(201).json({ review });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

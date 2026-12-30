const express = require('express');
const Package = require('../models/Package');
const Review = require('../models/Review');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { search, destination, region, groupCategory, minPrice, maxPrice, maxDuration, minDuration, featured, sort } =
      req.query;
    const filter = { isActive: true };

    if (region && region !== 'All') filter.region = region;
    if (groupCategory && groupCategory !== 'All') filter.groupCategory = groupCategory;
    if (featured === 'true') filter.featured = true;

    if (destination && destination !== 'All') {
      const safe = new RegExp(String(destination).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ destinationName: safe }, { destinationSlug: safe }, { country: safe }];
    }

    if (search) {
      const safe = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$and = filter.$and || [];
      filter.$and.push({
        $or: [{ name: safe }, { destinationName: safe }, { summary: safe }, { groupCategory: safe }],
      });
    }

    if (minPrice || maxPrice) {
      filter.pricePerPersonINR = {};
      if (minPrice) filter.pricePerPersonINR.$gte = Number(minPrice);
      if (maxPrice) filter.pricePerPersonINR.$lte = Number(maxPrice);
    }

    if (minDuration || maxDuration) {
      filter.durationDays = {};
      if (minDuration) filter.durationDays.$gte = Number(minDuration);
      if (maxDuration) filter.durationDays.$lte = Number(maxDuration);
    }

    let sortObj = { featured: -1, rating: -1 };
    if (sort === 'price_asc') sortObj = { pricePerPersonINR: 1 };
    else if (sort === 'price_desc') sortObj = { pricePerPersonINR: -1 };
    else if (sort === 'duration_asc') sortObj = { durationDays: 1 };
    else if (sort === 'duration_desc') sortObj = { durationDays: -1 };
    else if (sort === 'rating') sortObj = { rating: -1 };

    const packages = await Package.find(filter).sort(sortObj).lean();
    return res.json({ count: packages.length, packages });
  } catch (err) {
    return next(err);
  }
});

router.get('/:slug', async (req, res, next) => {
  try {
    const pkg = await Package.findOne({ slug: req.params.slug.toLowerCase(), isActive: true })
      .populate('destination')
      .lean();
    if (!pkg) {
      return res.status(404).json({ error: 'Travel package not found.' });
    }
    const reviews = await Review.find({ targetType: 'package', targetSlug: pkg.slug, status: 'published' })
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ package: pkg, reviews });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

const express = require('express');
const Destination = require('../models/Destination');
const Package = require('../models/Package');
const Review = require('../models/Review');
const Hotel = require('../models/Hotel');
const { getWeatherForDestination } = require('../services/weatherService');
const { getLiveCountryInfo } = require('../services/countryService');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { search, region, category, featured, popular, minPrice, maxPrice, month, sort } = req.query;
    const filter = { isActive: true };

    if (region && region !== 'All') filter.region = region;
    if (category && category !== 'All') filter.category = category;
    if (featured === 'true') filter.featured = true;
    if (popular === 'true') filter.popular = true;
    if (month) filter.bestMonths = Number(month);

    if (minPrice || maxPrice) {
      filter.startingPriceINR = {};
      if (minPrice) filter.startingPriceINR.$gte = Number(minPrice);
      if (maxPrice) filter.startingPriceINR.$lte = Number(maxPrice);
    }

    if (search) {
      const safe = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: safe }, { country: safe }, { tagline: safe }, { category: safe }, { description: safe }];
    }

    let sortObj = { featured: -1, popular: -1, rating: -1 };
    if (sort === 'price_asc') sortObj = { startingPriceINR: 1 };
    else if (sort === 'price_desc') sortObj = { startingPriceINR: -1 };
    else if (sort === 'rating') sortObj = { rating: -1, reviewCount: -1 };
    else if (sort === 'name') sortObj = { name: 1 };

    const destinations = await Destination.find(filter).sort(sortObj).lean();
    return res.json({ count: destinations.length, destinations });
  } catch (err) {
    return next(err);
  }
});

router.get('/:slug', async (req, res, next) => {
  try {
    const destination = await Destination.findOne({ slug: req.params.slug.toLowerCase(), isActive: true }).lean();
    if (!destination) {
      return res.status(404).json({ error: 'Destination not found.' });
    }

    const [weather, countryInfo, relatedPackages, reviews, hotels] = await Promise.all([
      getWeatherForDestination(destination),
      getLiveCountryInfo(destination.country),
      Package.find({ destinationSlug: destination.slug, isActive: true }).sort({ featured: -1, pricePerPersonINR: 1 }).lean(),
      Review.find({ targetType: 'destination', targetSlug: destination.slug, status: 'published' })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
      Hotel.find({ destinationSlug: destination.slug, isActive: true }).sort({ rating: -1 }).lean(),
    ]);

    return res.json({ destination, weather, countryInfo, relatedPackages, reviews, hotels });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

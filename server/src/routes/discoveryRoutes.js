const express = require('express');
const Destination = require('../models/Destination');
const Package = require('../models/Package');
const Enquiry = require('../models/Enquiry');
const Newsletter = require('../models/Newsletter');
const { getIntegrationStatus } = require('../services/travelProviderService');
const flightService = require('../services/flightService');
const hotelService = require('../services/hotelService');

const router = express.Router();

// Honest pass-through to live provider adapters (NO fake/dummy flights or hotels returned!)
router.get('/hotels', async (req, res, next) => {
  try {
    const data = await hotelService.searchHotels({
      destination: req.query.destination,
      cityCode: req.query.cityCode,
      checkIn: req.query.checkIn,
      checkOut: req.query.checkOut,
      adults: req.query.guests || req.query.adults || 2,
      rooms: req.query.rooms || 1,
      currency: req.query.currency || 'INR',
    });
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

router.get('/flights', async (req, res, next) => {
  try {
    const data = await flightService.searchFlights({
      origin: req.query.origin,
      destination: req.query.destination,
      departureDate: req.query.departureDate,
      returnDate: req.query.returnDate,
      adults: req.query.passengers || req.query.adults || 1,
      children: req.query.children || 0,
      infants: req.query.infants || 0,
      travelClass: req.query.travelClass || 'ECONOMY',
      tripType: req.query.returnDate ? 'round_trip' : 'one_way',
      currencyCode: req.query.currency || 'INR',
    });
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

router.get('/integrations', (_req, res) => {
  return res.json({ integrations: getIntegrationStatus() });
});

router.get('/map-data', async (_req, res, next) => {
  try {
    const destinations = await Destination.find({ isActive: true })
      .select('slug name country region category image coordinates startingPriceINR bestSeason rating pointsOfInterest')
      .lean();
    return res.json({ destinations });
  } catch (err) {
    return next(err);
  }
});

router.post('/enquiries', async (req, res, next) => {
  try {
    const { name, email, phone = '', subject = 'General Enquiry', destination = '', message } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({ error: 'Name, email, and message are required.' });
    }
    const enquiry = await Enquiry.create({
      name: String(name).trim(),
      email: String(email).toLowerCase().trim(),
      phone: String(phone).trim(),
      subject: String(subject).trim(),
      destination: String(destination).trim(),
      message: String(message).trim(),
    });
    return res.status(201).json({ enquiry, message: 'Thank you! Our travel team received your enquiry.' });
  } catch (err) {
    return next(err);
  }
});

router.post('/newsletter', async (req, res, next) => {
  try {
    const { email, source = 'homepage' } = req.body;
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    const clean = String(email).toLowerCase().trim();
    const existing = await Newsletter.findOne({ email: clean });
    if (existing) {
      return res.json({ alreadySubscribed: true, message: 'You are already subscribed to TravelWorld updates.' });
    }
    await Newsletter.create({ email: clean, source });
    return res.status(201).json({ subscribed: true, message: 'Welcome aboard! Seasonal deals and destination guides will arrive in your inbox.' });
  } catch (err) {
    return next(err);
  }
});

router.post('/assistant', async (req, res, next) => {
  try {
    const query = String(req.body.query || '').toLowerCase().trim();
    if (!query) return res.status(400).json({ error: 'Please ask a travel question.' });

    const [destinations, packages] = await Promise.all([
      Destination.find({ isActive: true }).select('slug name country region category startingPriceINR bestSeason bestMonths attractions').lean(),
      Package.find({ isActive: true }).select('slug name destinationName groupCategory pricePerPersonINR durationLabel').lean(),
    ]);

    const matchedDest = destinations.filter(
      (d) => query.includes(d.name.toLowerCase()) || query.includes(d.country.toLowerCase()) || query.includes(d.category.toLowerCase())
    );
    const matchedPkg = packages.filter(
      (p) => query.includes(p.groupCategory.toLowerCase()) || query.includes(p.destinationName.toLowerCase())
    );

    let reply = '';
    let suggestions = [];
    if (matchedDest.length > 0) {
      const top = matchedDest[0];
      reply = `${top.name}, ${top.country} is ideal during ${top.bestSeason}. Reference budgets start around ₹${top.startingPriceINR.toLocaleString('en-IN')} (estimated — verify live fares before booking). Highlights: ${(top.attractions || []).slice(0, 3).join(', ')}.`;
      suggestions = matchedDest.slice(0, 3).map((d) => ({ label: `Explore ${d.name}`, to: `/destinations/${d.slug}` }));
      suggestions.push({ label: `Plan ${top.name} Trip`, to: `/planner?destination=${top.slug}` });
    } else if (matchedPkg.length > 0) {
      const top = matchedPkg[0];
      reply = `Consider "${top.name}" (${top.durationLabel}) — curated guide estimate around ₹${top.pricePerPersonINR.toLocaleString('en-IN')}/person.`;
      suggestions = matchedPkg.slice(0, 3).map((p) => ({ label: p.name, to: `/packages/${p.slug}` }));
    } else if (query.includes('train') || query.includes('irctc') || query.includes('pnr')) {
      reply = 'For Indian Railways, visit our Trains & PNR module. We never scrape IRCTC; it supports authorized partner APIs and links straight to the official IRCTC portal.';
      suggestions = [{ label: 'Trains & PNR', to: '/live-search?tab=trains' }];
    } else {
      reply = `Ask me about any of our ${destinations.length} destinations, ${packages.length} curated packages, live flight/hotel/train API readiness, seasons, or budgeting!`;
      suggestions = [
        { label: 'Live Flights / Hotels / Trains', to: '/live-search' },
        { label: 'Smart Trip Planner', to: '/planner' },
        { label: 'Best Places to Explore', to: '/best-places' },
      ];
    }

    return res.json({ reply, suggestions });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

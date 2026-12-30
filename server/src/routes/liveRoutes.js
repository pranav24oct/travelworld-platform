const express = require('express');
const flightService = require('../services/flightService');
const hotelService = require('../services/hotelService');
const trainService = require('../services/trainService');
const currencyService = require('../services/currencyService');
const mapService = require('../services/mapService');
const { getIntegrationStatus } = require('../services/travelProviderService');

const router = express.Router();

// ---------- FLIGHTS ----------
router.get('/flights/search', async (req, res, next) => {
  try {
    const data = await flightService.searchFlights(req.query);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

router.post('/flights/search', async (req, res, next) => {
  try {
    const data = await flightService.searchFlights(req.body);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

router.post('/flights/revalidate', async (req, res, next) => {
  try {
    const { rawOffer } = req.body;
    if (!rawOffer) return res.status(400).json({ error: 'Flight offer payload is required for price revalidation.' });
    const data = await flightService.revalidateFlightOffer(rawOffer);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

router.get('/flights/airports', async (req, res, next) => {
  try {
    const keyword = String(req.query.q || '').trim();
    if (keyword.length < 2) return res.json({ configured: true, results: [] });
    const data = await flightService.searchAirports(keyword);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

// ---------- HOTELS ----------
router.get('/hotels/search', async (req, res, next) => {
  try {
    const data = await hotelService.searchHotels(req.query);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

router.post('/hotels/revalidate', async (req, res, next) => {
  try {
    const { offerId } = req.body;
    if (!offerId) return res.status(400).json({ error: 'Hotel offerId is required for availability revalidation.' });
    const data = await hotelService.revalidateHotelOffer(offerId);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

// ---------- TRAINS (INDIA) ----------
router.get('/trains/search', async (req, res, next) => {
  try {
    const data = await trainService.searchTrains(req.query);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

router.get('/trains/pnr/:pnr', async (req, res, next) => {
  try {
    const data = await trainService.checkPnrStatus(req.params.pnr);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

// ---------- CURRENCY ----------
router.get('/currency/rates', async (req, res, next) => {
  try {
    const data = await currencyService.getExchangeRates(req.query.base || 'INR');
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

router.get('/currency/convert', async (req, res, next) => {
  try {
    const { amount = 0, from = 'INR', to = 'USD' } = req.query;
    const data = await currencyService.convertAmount(amount, from, to);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

// ---------- MAPS & HUBS ----------
router.get('/maps/config', (_req, res) => {
  return res.json(mapService.getMapConfig());
});

router.get('/integrations/status', (_req, res) => {
  return res.json({ integrations: getIntegrationStatus() });
});

module.exports = router;

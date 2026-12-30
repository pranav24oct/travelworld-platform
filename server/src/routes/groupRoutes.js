const crypto = require('crypto');
const express = require('express');
const GroupTrip = require('../models/GroupTrip');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

function makeInviteCode() {
  return `GRP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function summarizeGroup(trip) {
  const totalExpensesINR = (trip.expenses || []).reduce((sum, e) => sum + (Number(e.amountINR) || 0), 0);
  const confirmedCount = (trip.participants || []).filter((p) => p.status === 'confirmed').length;
  const activeCount = Math.max(1, (trip.participants || []).filter((p) => p.status !== 'declined').length);
  const perPersonShareINR = Math.round(totalExpensesINR / activeCount);

  const balances = (trip.participants || []).map((p) => {
    const paid = (trip.expenses || [])
      .filter((e) => e.paidBy.toLowerCase() === p.name.toLowerCase() || e.paidBy.toLowerCase() === p.email.toLowerCase())
      .reduce((sum, e) => sum + (Number(e.amountINR) || 0), 0);
    const share = p.status === 'declined' ? 0 : perPersonShareINR;
    return { name: p.name, email: p.email, status: p.status, paidINR: paid, shareINR: share, netINR: paid - share };
  });

  return { totalExpensesINR, confirmedCount, activeCount, perPersonShareINR, balances };
}

router.get('/', authRequired, async (req, res, next) => {
  try {
    const groups = await GroupTrip.find({
      $or: [{ creator: req.user._id }, { 'participants.email': req.user.email }],
    })
      .sort({ createdAt: -1 })
      .lean();
    return res.json({
      groups: groups.map((g) => ({ ...g, summary: summarizeGroup(g) })),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/', authRequired, async (req, res, next) => {
  try {
    const { title, destination, destinationSlug = '', startDate, endDate, budgetPerPersonINR = 25000, notes = '' } = req.body;
    if (!title || !destination || !startDate || !endDate) {
      return res.status(400).json({ error: 'Title, destination, start date, and end date are required.' });
    }
    const trip = await GroupTrip.create({
      creator: req.user._id,
      title: String(title).trim(),
      destination: String(destination).trim(),
      destinationSlug,
      startDate,
      endDate,
      inviteCode: makeInviteCode(),
      budgetPerPersonINR: Number(budgetPerPersonINR) || 25000,
      notes,
      participants: [
        {
          name: req.user.name,
          email: req.user.email,
          role: 'organizer',
          status: 'confirmed',
        },
      ],
    });
    return res.status(201).json({ group: { ...trip.toObject(), summary: summarizeGroup(trip) } });
  } catch (err) {
    return next(err);
  }
});

router.post('/join', authRequired, async (req, res, next) => {
  try {
    const { inviteCode } = req.body;
    if (!inviteCode) return res.status(400).json({ error: 'Invite code is required.' });
    const trip = await GroupTrip.findOne({ inviteCode: String(inviteCode).toUpperCase().trim() });
    if (!trip) return res.status(404).json({ error: 'No group trip found with that invite code.' });

    const existing = trip.participants.find((p) => p.email === req.user.email);
    if (existing) {
      existing.status = 'confirmed';
    } else {
      trip.participants.push({
        name: req.user.name,
        email: req.user.email,
        role: 'member',
        status: 'confirmed',
      });
    }
    await trip.save();
    return res.json({ group: { ...trip.toObject(), summary: summarizeGroup(trip) } });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', authRequired, async (req, res, next) => {
  try {
    const trip = await GroupTrip.findById(req.params.id).lean();
    if (!trip) return res.status(404).json({ error: 'Group trip not found.' });
    const allowed =
      String(trip.creator) === String(req.user._id) ||
      req.user.role === 'admin' ||
      trip.participants.some((p) => p.email === req.user.email);
    if (!allowed) return res.status(403).json({ error: 'You do not have access to this group trip.' });
    return res.json({ group: { ...trip, summary: summarizeGroup(trip) } });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/participants', authRequired, async (req, res, next) => {
  try {
    const { name, email } = req.body;
    if (!name || !email) return res.status(400).json({ error: 'Participant name and email are required.' });
    const trip = await GroupTrip.findById(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Group trip not found.' });

    const lower = String(email).toLowerCase().trim();
    if (!trip.participants.some((p) => p.email === lower)) {
      trip.participants.push({ name: String(name).trim(), email: lower, role: 'member', status: 'invited' });
      await trip.save();
    }
    return res.json({ group: { ...trip.toObject(), summary: summarizeGroup(trip) } });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/rsvp', authRequired, async (req, res, next) => {
  try {
    const { email, status } = req.body;
    if (!['invited', 'confirmed', 'declined'].includes(status)) {
      return res.status(400).json({ error: 'Invalid confirmation status.' });
    }
    const trip = await GroupTrip.findById(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Group trip not found.' });
    const target = trip.participants.find((p) => p.email === String(email || req.user.email).toLowerCase());
    if (!target) return res.status(404).json({ error: 'Participant not found.' });
    target.status = status;
    await trip.save();
    return res.json({ group: { ...trip.toObject(), summary: summarizeGroup(trip) } });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/expenses', authRequired, async (req, res, next) => {
  try {
    const { title, category = 'General', amountINR, paidBy, date = '' } = req.body;
    if (!title || !amountINR || !paidBy) {
      return res.status(400).json({ error: 'Expense title, amount, and payer are required.' });
    }
    const trip = await GroupTrip.findById(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Group trip not found.' });
    trip.expenses.push({
      title: String(title).trim(),
      category: String(category),
      amountINR: Math.max(0, Number(amountINR)),
      paidBy: String(paidBy).trim(),
      splitCount: Math.max(1, trip.participants.filter((p) => p.status !== 'declined').length),
      date: date || new Date().toISOString().slice(0, 10),
    });
    await trip.save();
    return res.json({ group: { ...trip.toObject(), summary: summarizeGroup(trip) } });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/itinerary', authRequired, async (req, res, next) => {
  try {
    const { day, title, activity, costINR = 0 } = req.body;
    if (!title) return res.status(400).json({ error: 'Activity title is required.' });
    const trip = await GroupTrip.findById(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Group trip not found.' });
    trip.itinerary.push({
      day: Number(day) || trip.itinerary.length + 1,
      title: String(title).trim(),
      activity: String(activity || '').trim(),
      costINR: Math.max(0, Number(costINR) || 0),
    });
    await trip.save();
    return res.json({ group: { ...trip.toObject(), summary: summarizeGroup(trip) } });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

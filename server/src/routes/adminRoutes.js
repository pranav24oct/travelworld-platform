const express = require('express');
const Destination = require('../models/Destination');
const Package = require('../models/Package');
const Hotel = require('../models/Hotel');
const Transport = require('../models/Transport');
const Booking = require('../models/Booking');
const GroupTrip = require('../models/GroupTrip');
const Enquiry = require('../models/Enquiry');
const Review = require('../models/Review');
const SeasonalRecommendation = require('../models/SeasonalRecommendation');
const User = require('../models/User');
const ProviderLog = require('../models/ProviderLog');
const MerchantSettings = require('../models/MerchantSettings');
const { authRequired, adminOnly } = require('../middleware/auth');
const { getIntegrationStatus } = require('../services/travelProviderService');
const { createRefund } = require('../services/paymentService');
const { sendNotification } = require('../services/notificationService');

const router = express.Router();

router.use(authRequired, adminOnly);

router.get('/overview', async (_req, res, next) => {
  try {
    const [
      destinationsCount,
      packagesCount,
      hotelsCount,
      transportsCount,
      bookings,
      groupsCount,
      newEnquiries,
      reviewsCount,
      usersCount,
      errorLogsCount,
    ] = await Promise.all([
      Destination.countDocuments(),
      Package.countDocuments(),
      Hotel.countDocuments(),
      Transport.countDocuments(),
      Booking.find().sort({ createdAt: -1 }).lean(),
      GroupTrip.countDocuments(),
      Enquiry.countDocuments({ status: 'new' }),
      Review.countDocuments(),
      User.countDocuments(),
      ProviderLog.countDocuments({ status: 'error' }),
    ]);

    const confirmedBookings = bookings.filter((b) => b.status === 'confirmed').length;
    const pendingBookings = bookings.filter((b) => b.status === 'pending_review' || b.status === 'awaiting_payment').length;
    const refundRequests = bookings.filter((b) => b.paymentStatus === 'refund_requested').length;
    const paidRevenueINR = bookings
      .filter((b) => b.paymentStatus === 'paid' && b.paymentSignatureVerified)
      .reduce((sum, b) => sum + (b.priceBreakdown?.totalINR || 0), 0);
    const estimatedPipelineINR = bookings
      .filter((b) => b.status !== 'cancelled')
      .reduce((sum, b) => sum + (b.priceBreakdown?.totalINR || 0), 0);

    const byType = bookings.reduce((acc, b) => {
      acc[b.bookingType] = (acc[b.bookingType] || 0) + 1;
      return acc;
    }, {});

    return res.json({
      stats: {
        destinationsCount,
        packagesCount,
        hotelsCount,
        transportsCount,
        totalBookings: bookings.length,
        confirmedBookings,
        pendingBookings,
        refundRequests,
        paidRevenueINR,
        estimatedPipelineINR,
        groupsCount,
        newEnquiries,
        reviewsCount,
        usersCount,
        errorLogsCount,
        byType,
      },
      integrations: getIntegrationStatus(),
      recentBookings: bookings.slice(0, 8),
    });
  } catch (err) {
    return next(err);
  }
});

// API Health & Provider Error Logs
router.get('/logs', async (_req, res, next) => {
  try {
    const items = await ProviderLog.find().sort({ createdAt: -1 }).limit(100).lean();
    return res.json({ items, integrations: getIntegrationStatus() });
  } catch (err) {
    return next(err);
  }
});

// Merchant Payment Settings (personal phone number / UPI ID for manual direct payments)
router.get('/payment-settings', async (_req, res, next) => {
  try {
    let settings = await MerchantSettings.findOne({ key: 'default' }).lean();
    if (!settings) {
      settings = await MerchantSettings.create({ key: 'default' });
    }
    return res.json({ settings });
  } catch (err) {
    return next(err);
  }
});

router.put('/payment-settings', async (req, res, next) => {
  try {
    const { businessName, paymentPhone, upiId, beneficiaryName, enableDirectUpi, paymentNote, refundPolicySummary } = req.body;
    const settings = await MerchantSettings.findOneAndUpdate(
      { key: 'default' },
      {
        key: 'default',
        businessName: String(businessName || 'TravelWorld').trim(),
        paymentPhone: String(paymentPhone || '').trim(),
        upiId: String(upiId || '').trim(),
        beneficiaryName: String(beneficiaryName || '').trim(),
        enableDirectUpi: Boolean(enableDirectUpi),
        paymentNote: String(paymentNote || '').trim(),
        refundPolicySummary: String(refundPolicySummary || '').trim(),
      },
      { upsert: true, new: true }
    );
    return res.json({ settings, message: 'Payment settings saved.' });
  } catch (err) {
    return next(err);
  }
});

// Dedicated Refunds Management
router.get('/refunds', async (_req, res, next) => {
  try {
    const items = await Booking.find({
      $or: [
        { 'refund.status': { $ne: 'none' } },
        { paymentStatus: { $in: ['refund_requested', 'refunded'] } },
        { status: 'cancellation_requested' },
      ],
    })
      .sort({ updatedAt: -1 })
      .lean();
    return res.json({ items });
  } catch (err) {
    return next(err);
  }
});

router.patch('/refunds/:id', async (req, res, next) => {
  try {
    const { status, amountINR, transactionRef, adminNote } = req.body;
    if (!['requested', 'processing', 'processed', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid refund status.' });
    }
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });

    booking.refund = {
      ...(booking.refund || {}),
      status,
      amountINR: amountINR !== undefined ? Number(amountINR) : booking.refund?.amountINR || booking.priceBreakdown?.totalINR || 0,
      transactionRef: transactionRef !== undefined ? String(transactionRef).trim() : booking.refund?.transactionRef || '',
      adminNote: adminNote !== undefined ? String(adminNote).trim() : booking.refund?.adminNote || '',
      processedAt: status === 'processed' ? new Date() : booking.refund?.processedAt || null,
    };

    if (status === 'processed') {
      booking.paymentStatus = 'refunded';
      booking.status = 'cancelled';
      booking.cancellation = { ...(booking.cancellation || {}), cancelledAt: new Date() };
    } else if (status === 'rejected') {
      if (booking.paymentStatus === 'refund_requested') booking.paymentStatus = 'paid';
    }

    booking.statusHistory.push({
      status: `refund_${status}`,
      note: adminNote || `Refund marked ${status}${transactionRef ? ` (Ref: ${transactionRef})` : ''}.`,
    });
    await booking.save();

    await sendNotification({
      userId: booking.user,
      recipientEmail: booking.email,
      type: 'refund_update',
      title: `Refund ${status.toUpperCase()} (${booking.bookingRef})`,
      message: `Your refund status is now ${status}. Amount: ₹${(booking.refund.amountINR || 0).toLocaleString('en-IN')}${transactionRef ? `. Ref: ${transactionRef}` : ''}.${adminNote ? ` Note: ${adminNote}` : ''}`,
      bookingRef: booking.bookingRef,
    });

    return res.json({ item: booking });
  } catch (err) {
    return next(err);
  }
});

// User Management (never returns passwordHash or tokens)
router.get('/users', async (_req, res, next) => {
  try {
    const items = await User.find()
      .select('name email phone city role emailVerified createdAt preferences')
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ items });
  } catch (err) {
    return next(err);
  }
});

router.patch('/users/:id', async (req, res, next) => {
  try {
    const role = req.body.role === 'admin' ? 'admin' : 'user';
    const updated = await User.findByIdAndUpdate(req.params.id, { role }, { new: true })
      .select('name email phone city role emailVerified createdAt');
    if (!updated) return res.status(404).json({ error: 'User not found.' });
    return res.json({ item: updated });
  } catch (err) {
    return next(err);
  }
});

// Generic CRUD factory
function registerCrud(path, Model, sortObj = { createdAt: -1 }) {
  router.get(`/${path}`, async (_req, res, next) => {
    try {
      const items = await Model.find().sort(sortObj).lean();
      return res.json({ items });
    } catch (err) {
      return next(err);
    }
  });
  router.post(`/${path}`, async (req, res, next) => {
    try {
      const created = await Model.create(req.body);
      return res.status(201).json({ item: created });
    } catch (err) {
      return next(err);
    }
  });
  router.put(`/${path}/:id`, async (req, res, next) => {
    try {
      const updated = await Model.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
      if (!updated) return res.status(404).json({ error: 'Record not found.' });
      return res.json({ item: updated });
    } catch (err) {
      return next(err);
    }
  });
  router.delete(`/${path}/:id`, async (req, res, next) => {
    try {
      const deleted = await Model.findByIdAndDelete(req.params.id);
      if (!deleted) return res.status(404).json({ error: 'Record not found.' });
      return res.json({ deleted: true });
    } catch (err) {
      return next(err);
    }
  });
}

registerCrud('destinations', Destination, { name: 1 });
registerCrud('packages', Package, { groupCategory: 1, name: 1 });
registerCrud('hotels', Hotel, { destinationName: 1, name: 1 });
registerCrud('transports', Transport, { type: 1, routeFrom: 1 });
registerCrud('seasonal', SeasonalRecommendation, { season: 1 });

// Bookings management (filterable by type, status)
router.get('/bookings', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.type) filter.bookingType = req.query.type;
    if (req.query.status) filter.status = req.query.status;
    const items = await Booking.find(filter).sort({ createdAt: -1 }).lean();
    return res.json({ items });
  } catch (err) {
    return next(err);
  }
});

router.patch('/bookings/:id', async (req, res, next) => {
  try {
    const { status, paymentStatus, providerConfirmationId, providerBookingRef, pnr, adminNotes } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });

    if (status && ['pending_review', 'awaiting_payment', 'confirmed', 'cancellation_requested', 'cancelled'].includes(status)) {
      booking.status = status;
      if (status === 'cancelled') booking.cancellation.cancelledAt = new Date();
      booking.statusHistory.push({ status, note: adminNotes || `Updated by admin to ${status}.` });
      if (status === 'confirmed') {
        await sendNotification({
          userId: booking.user,
          recipientEmail: booking.email,
          type: 'booking_confirmed',
          title: `Booking Confirmed (${booking.bookingRef})`,
          message: `Your booking for ${booking.packageName} has been confirmed. Ref: ${providerBookingRef || providerConfirmationId || booking.bookingRef}.`,
          bookingRef: booking.bookingRef,
        });
      }
    }
    if (paymentStatus && ['pending', 'order_created', 'paid', 'failed', 'refund_requested', 'refunded'].includes(paymentStatus)) {
      booking.paymentStatus = paymentStatus;
    }
    if (providerConfirmationId !== undefined) booking.providerConfirmationId = String(providerConfirmationId).trim();
    if (providerBookingRef !== undefined) booking.providerBookingRef = String(providerBookingRef).trim();
    if (pnr !== undefined) booking.pnr = String(pnr).trim();
    if (adminNotes !== undefined) booking.adminNotes = String(adminNotes).trim();
    await booking.save();
    return res.json({ item: booking });
  } catch (err) {
    return next(err);
  }
});

// Trigger real Razorpay refund when configured
router.post('/bookings/:id/refund', async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (!booking.paymentId || !booking.paymentSignatureVerified) {
      return res.status(400).json({ error: 'Only verified paid Razorpay transactions can be refunded via API.' });
    }
    const result = await createRefund({
      paymentId: booking.paymentId,
      amountINR: req.body.amountINR || booking.priceBreakdown.totalINR,
      notes: { bookingRef: booking.bookingRef, reason: req.body.reason || 'Admin approved refund' },
    });
    if (!result.configured) {
      return res.status(200).json(result);
    }
    booking.paymentStatus = 'refunded';
    booking.refund = {
      refundId: result.refund.id,
      amountINR: req.body.amountINR || booking.priceBreakdown.totalINR,
      status: 'processed',
      reason: req.body.reason || 'Admin approved refund',
      processedAt: new Date(),
    };
    booking.statusHistory.push({ status: 'refunded', note: `Razorpay refund ${result.refund.id} processed.` });
    await booking.save();

    await sendNotification({
      userId: booking.user,
      recipientEmail: booking.email,
      type: 'refund_update',
      title: `Refund Processed (${booking.bookingRef})`,
      message: `Refund ${result.refund.id} has been initiated through Razorpay.`,
      bookingRef: booking.bookingRef,
    });

    return res.json({ configured: true, booking, refund: result.refund });
  } catch (err) {
    return next(err);
  }
});

// Groups, Enquiries, Reviews
router.get('/groups', async (_req, res, next) => {
  try {
    const items = await GroupTrip.find().sort({ createdAt: -1 }).lean();
    return res.json({ items });
  } catch (err) {
    return next(err);
  }
});

router.get('/enquiries', async (_req, res, next) => {
  try {
    const items = await Enquiry.find().sort({ createdAt: -1 }).lean();
    return res.json({ items });
  } catch (err) {
    return next(err);
  }
});

router.patch('/enquiries/:id', async (req, res, next) => {
  try {
    const updated = await Enquiry.findByIdAndUpdate(req.params.id, { status: req.body.status, adminNote: req.body.adminNote }, { new: true });
    if (!updated) return res.status(404).json({ error: 'Enquiry not found.' });
    return res.json({ item: updated });
  } catch (err) {
    return next(err);
  }
});

router.get('/reviews', async (_req, res, next) => {
  try {
    const items = await Review.find().sort({ createdAt: -1 }).lean();
    return res.json({ items });
  } catch (err) {
    return next(err);
  }
});

router.patch('/reviews/:id', async (req, res, next) => {
  try {
    const status = req.body.status === 'hidden' ? 'hidden' : 'published';
    const updated = await Review.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!updated) return res.status(404).json({ error: 'Review not found.' });
    return res.json({ item: updated });
  } catch (err) {
    return next(err);
  }
});

router.delete('/reviews/:id', async (req, res, next) => {
  try {
    await Review.findByIdAndDelete(req.params.id);
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

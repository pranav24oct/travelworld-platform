const express = require('express');
const Booking = require('../models/Booking');
const MerchantSettings = require('../models/MerchantSettings');
const { authRequired, optionalAuth } = require('../middleware/auth');
const { createBookingRecord } = require('../services/bookingService');
const { createPaymentOrder, verifyRazorpaySignature, verifyWebhookSignature } = require('../services/paymentService');
const { sendNotification } = require('../services/notificationService');

const router = express.Router();

// Public merchant payment info (direct UPI/phone only shown when admin saves & enables it)
router.get('/payment-settings', async (_req, res, next) => {
  try {
    const doc = await MerchantSettings.findOne({ key: 'default' }).lean();
    if (!doc) {
      return res.json({
        settings: {
          businessName: 'TravelWorld',
          enableDirectUpi: false,
          paymentPhone: '',
          upiId: '',
          beneficiaryName: '',
          paymentNote: '',
          refundPolicySummary:
            'Cancellations requested 7+ days before travel are eligible for review toward a full refund (less any non-refundable supplier fees). Processed refunds typically reflect within 5–7 business days.',
        },
      });
    }
    return res.json({
      settings: {
        businessName: doc.businessName,
        enableDirectUpi: Boolean(doc.enableDirectUpi && (doc.paymentPhone || doc.upiId)),
        paymentPhone: doc.enableDirectUpi ? doc.paymentPhone : '',
        upiId: doc.enableDirectUpi ? doc.upiId : '',
        beneficiaryName: doc.enableDirectUpi ? doc.beneficiaryName : '',
        paymentNote: doc.paymentNote,
        refundPolicySummary: doc.refundPolicySummary,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// Submit manual Direct UPI / phone transfer UTR for admin verification
router.post('/:ref/submit-upi-utr', async (req, res, next) => {
  try {
    const { utr, email } = req.body;
    if (!utr || String(utr).trim().length < 6) {
      return res.status(400).json({ error: 'Please enter a valid UPI UTR / transaction reference (at least 6 characters).' });
    }
    const booking = await Booking.findOne({ bookingRef: String(req.params.ref).toUpperCase().trim() });
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (email && booking.email !== String(email).toLowerCase().trim()) {
      return res.status(403).json({ error: 'Booking email does not match.' });
    }

    booking.paymentMethod = 'direct_upi_manual';
    booking.paymentUtr = String(utr).trim();
    booking.paymentStatus = 'order_created';
    booking.status = 'awaiting_payment';
    booking.statusHistory.push({
      status: 'awaiting_payment',
      note: `Manual UPI UTR submitted (${booking.paymentUtr}). Pending admin bank verification — NOT auto-confirmed.`,
    });
    await booking.save();

    await sendNotification({
      userId: booking.user,
      recipientEmail: booking.email,
      type: 'payment_success',
      title: `UPI Reference Submitted (${booking.bookingRef})`,
      message: `We logged your UTR (${booking.paymentUtr}). An admin will verify receipt in the bank/UPI account before confirming your booking.`,
      bookingRef: booking.bookingRef,
    });

    return res.json({
      booking,
      message: 'UTR submitted! Payment will be marked Paid only after admin verifies receipt.',
    });
  } catch (err) {
    return next(err);
  }
});

// Dedicated Refund Request (works by Booking Ref + Email)
router.post('/:ref/refund-request', optionalAuth, async (req, res, next) => {
  try {
    const { email, reason, refundUpiOrPhone = '', amountINR } = req.body;
    const ref = String(req.params.ref).toUpperCase().trim();
    const booking = await Booking.findOne({ bookingRef: ref });
    if (!booking) return res.status(404).json({ error: 'No booking found with that reference.' });

    const matchesOwner =
      (req.user && (String(booking.user) === String(req.user._id) || booking.email === req.user.email || req.user.role === 'admin')) ||
      (email && booking.email === String(email).toLowerCase().trim());
    if (!matchesOwner) {
      return res.status(403).json({ error: 'Please provide the exact email address used for this booking.' });
    }
    if (!reason || String(reason).trim().length < 5) {
      return res.status(400).json({ error: 'Please briefly describe the reason for your refund request.' });
    }

    const reqAmount = amountINR && Number(amountINR) > 0
      ? Math.min(Number(amountINR), booking.priceBreakdown?.totalINR || Number(amountINR))
      : booking.priceBreakdown?.totalINR || 0;

    booking.refund = {
      ...(booking.refund || {}),
      status: 'requested',
      amountINR: reqAmount,
      reason: String(reason).trim(),
      refundUpiOrPhone: String(refundUpiOrPhone || '').trim(),
      requestedAt: new Date(),
    };
    booking.paymentStatus = booking.paymentStatus === 'paid' ? 'refund_requested' : booking.paymentStatus;
    booking.status = 'cancellation_requested';
    booking.cancellation = {
      requested: true,
      reason: String(reason).trim(),
      requestedAt: new Date(),
      cancelledAt: booking.cancellation?.cancelledAt || null,
    };
    booking.statusHistory.push({
      status: 'refund_requested',
      note: `Refund request submitted (₹${reqAmount}). Reason: ${String(reason).trim()}`,
    });
    await booking.save();

    await sendNotification({
      userId: booking.user,
      recipientEmail: booking.email,
      type: 'refund_update',
      title: `Refund Requested (${booking.bookingRef})`,
      message: `Your refund request for ₹${reqAmount.toLocaleString('en-IN')} is queued for admin review.`,
      bookingRef: booking.bookingRef,
    });

    return res.json({ booking, message: 'Refund request submitted successfully and queued for admin review.' });
  } catch (err) {
    return next(err);
  }
});

// Track refund status by ref + email
router.get('/refunds/track/:ref', async (req, res, next) => {
  try {
    const { email } = req.query;
    if (!email) return res.status(400).json({ error: 'Email is required to track refund status.' });
    const booking = await Booking.findOne({
      bookingRef: String(req.params.ref).toUpperCase().trim(),
      email: String(email).toLowerCase().trim(),
    }).select('bookingRef packageName destination status paymentStatus priceBreakdown refund cancellation updatedAt').lean();
    if (!booking) return res.status(404).json({ error: 'No matching booking found.' });
    return res.json({ booking });
  } catch (err) {
    return next(err);
  }
});

// Create booking request (supports idempotencyKey to avoid duplicate bookings)
router.post('/', optionalAuth, async (req, res, next) => {
  try {
    const { customerName, email, phone, destination, travelDate } = req.body;
    if (!customerName || !email || !phone || !destination || !travelDate) {
      return res.status(400).json({ error: 'Please complete all required fields (name, email, phone, destination, travel date).' });
    }
    const { duplicate, booking } = await createBookingRecord({ payload: req.body, user: req.user });
    return res.status(duplicate ? 200 : 201).json({
      duplicate,
      booking,
      disclaimer: 'Prices and availability are subject to change until booking confirmation.',
      message: duplicate
        ? 'Duplicate request detected — returning your existing booking record.'
        : 'Booking request saved to database and pending live verification/payment confirmation.',
    });
  } catch (err) {
    return next(err);
  }
});

// List current user's bookings
router.get('/my', authRequired, async (req, res, next) => {
  try {
    const { status, type } = req.query;
    const filter = { $or: [{ user: req.user._id }, { email: req.user.email }] };
    if (status && status !== 'all') filter.status = status;
    if (type && type !== 'all') filter.bookingType = type;
    const bookings = await Booking.find(filter).sort({ createdAt: -1 }).lean();
    return res.json({ bookings });
  } catch (err) {
    return next(err);
  }
});

// Lookup booking by ref + email
router.get('/track/:ref', async (req, res, next) => {
  try {
    const { email } = req.query;
    if (!email) {
      return res.status(400).json({ error: 'Please supply the booking email to look up this reservation.' });
    }
    const booking = await Booking.findOne({
      bookingRef: String(req.params.ref).toUpperCase().trim(),
      email: String(email).toLowerCase().trim(),
    }).lean();
    if (!booking) {
      return res.status(404).json({ error: 'No matching booking record found.' });
    }
    return res.json({ booking });
  } catch (err) {
    return next(err);
  }
});

// Downloadable / printable invoice data
router.get('/:ref/invoice', optionalAuth, async (req, res, next) => {
  try {
    const ref = String(req.params.ref).toUpperCase().trim();
    const booking = await Booking.findOne({ bookingRef: ref }).lean();
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });

    const emailParam = String(req.query.email || '').toLowerCase().trim();
    const authorized =
      (req.user && (req.user.role === 'admin' || String(booking.user) === String(req.user._id) || booking.email === req.user.email)) ||
      (emailParam && emailParam === booking.email);
    if (!authorized) {
      return res.status(403).json({ error: 'Sign in or provide the matching booking email to access this invoice.' });
    }

    return res.json({
      invoice: {
        invoiceNumber: booking.invoiceNumber || `INV-${booking.bookingRef}`,
        issuedAt: booking.createdAt,
        company: {
          name: 'TravelWorld',
          address: 'Marine Drive, Mumbai, Maharashtra 400020, India',
          email: 'hello@travelworld.example',
        },
        booking,
        notice: booking.paymentSignatureVerified
          ? 'Verified payment receipt.'
          : 'Booking Request Summary / Proforma Estimate — not a tax-paid receipt until payment is verified.',
      },
    });
  } catch (err) {
    return next(err);
  }
});

// Request cancellation & refund tracking
router.post('/:ref/cancel', authRequired, async (req, res, next) => {
  try {
    const booking = await Booking.findOne({
      bookingRef: String(req.params.ref).toUpperCase().trim(),
      $or: [{ user: req.user._id }, { email: req.user.email }],
    });
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (booking.status === 'cancelled') return res.status(400).json({ error: 'Booking is already cancelled.' });

    const reason = String(req.body.reason || 'Customer requested cancellation').trim();
    booking.status = 'cancellation_requested';
    booking.cancellation = { requested: true, reason, requestedAt: new Date(), cancelledAt: null };
    if (booking.paymentStatus === 'paid') {
      booking.paymentStatus = 'refund_requested';
      booking.refund = {
        ...booking.refund,
        status: 'requested',
        amountINR: booking.priceBreakdown.totalINR,
        reason,
        requestedAt: new Date(),
      };
    }
    booking.statusHistory.push({ status: 'cancellation_requested', note: reason });
    await booking.save();

    await sendNotification({
      userId: booking.user,
      recipientEmail: booking.email,
      type: 'booking_cancelled',
      title: `Cancellation Requested (${booking.bookingRef})`,
      message: `We received your cancellation request. Reason: ${reason}.`,
      bookingRef: booking.bookingRef,
    });

    return res.json({ booking, message: 'Cancellation request recorded and queued for review.' });
  } catch (err) {
    return next(err);
  }
});

// Create REAL Razorpay payment order (no fake simulated charges!)
router.post('/:ref/payment-order', async (req, res, next) => {
  try {
    const booking = await Booking.findOne({ bookingRef: String(req.params.ref).toUpperCase().trim() });
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (booking.paymentStatus === 'paid') {
      return res.status(409).json({ error: 'This booking has already been paid.' });
    }
    if ((booking.priceBreakdown?.totalINR || 0) <= 0) {
      return res.status(400).json({ error: 'Booking total must be greater than zero.' });
    }

    const order = await createPaymentOrder({
      amountINR: booking.priceBreakdown.totalINR,
      receipt: booking.bookingRef,
      notes: { bookingRef: booking.bookingRef, destination: booking.destination, bookingType: booking.bookingType },
      currency: booking.priceBreakdown.currency || 'INR',
    });

    if (!order.configured) {
      return res.status(200).json({ configured: false, order, bookingRef: booking.bookingRef });
    }

    booking.paymentOrderId = order.orderId;
    booking.paymentProvider = 'razorpay';
    booking.paymentStatus = 'order_created';
    booking.status = 'awaiting_payment';
    booking.statusHistory.push({ status: 'awaiting_payment', note: `Razorpay order ${order.orderId} created (${order.mode} mode).` });
    await booking.save();

    return res.json({ configured: true, order, bookingRef: booking.bookingRef });
  } catch (err) {
    return next(err);
  }
});

// Verify REAL Razorpay signature server-side
router.post('/:ref/verify-payment', async (req, res, next) => {
  try {
    const { orderId, paymentId, signature } = req.body;
    const booking = await Booking.findOne({ bookingRef: String(req.params.ref).toUpperCase().trim() });
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (booking.paymentStatus === 'paid' && booking.paymentId === paymentId) {
      return res.json({ verified: true, duplicate: true, booking });
    }
    if (booking.paymentProvider !== 'razorpay') {
      return res.status(400).json({ error: 'No active Razorpay order found for this booking.' });
    }

    const valid = verifyRazorpaySignature({ orderId, paymentId, signature });
    if (!valid) {
      booking.paymentStatus = 'failed';
      booking.statusHistory.push({ status: 'payment_failed', note: 'Razorpay signature verification failed.' });
      await booking.save();
      await sendNotification({
        userId: booking.user,
        recipientEmail: booking.email,
        type: 'payment_failed',
        title: `Payment Verification Failed (${booking.bookingRef})`,
        message: 'We could not verify your payment signature. Please contact support if any amount was debited.',
        bookingRef: booking.bookingRef,
      });
      return res.status(400).json({ error: 'Payment signature verification failed.' });
    }

    booking.paymentStatus = 'paid';
    booking.paymentId = paymentId;
    booking.paymentSignatureVerified = true;
    booking.isSimulated = false;
    // Note: Keep status pending_review if external supplier confirmation hasn't happened yet
    booking.status = booking.providerBookingRef ? 'confirmed' : 'pending_review';
    booking.statusHistory.push({
      status: booking.status,
      note: `Verified Razorpay payment ${paymentId}. ${booking.providerBookingRef ? 'Provider confirmed.' : 'Awaiting final supplier ticket issuance.'}`,
    });
    await booking.save();

    await sendNotification({
      userId: booking.user,
      recipientEmail: booking.email,
      type: 'payment_success',
      title: `Payment Verified (${booking.bookingRef})`,
      message: `Your payment (${paymentId}) has been verified securely.`,
      bookingRef: booking.bookingRef,
    });

    return res.json({ verified: true, booking });
  } catch (err) {
    return next(err);
  }
});

// Verified Razorpay Webhook
router.post('/webhooks/razorpay', async (req, res) => {
  const sig = req.headers['x-razorpay-signature'];
  const rawBody = JSON.stringify(req.body);
  if (!verifyWebhookSignature(rawBody, sig)) {
    return res.status(400).json({ error: 'Invalid webhook signature.' });
  }
  const event = req.body?.event;
  if (event === 'payment.captured') {
    const entity = req.body?.payload?.payment?.entity;
    if (entity?.order_id) {
      await Booking.findOneAndUpdate(
        { paymentOrderId: entity.order_id },
        { paymentStatus: 'paid', paymentId: entity.id, paymentMethod: entity.method || '', paymentSignatureVerified: true, isSimulated: false }
      );
    }
  } else if (event === 'refund.processed') {
    const refund = req.body?.payload?.refund?.entity;
    if (refund?.payment_id) {
      await Booking.findOneAndUpdate(
        { paymentId: refund.payment_id },
        { paymentStatus: 'refunded', 'refund.status': 'processed', 'refund.refundId': refund.id, 'refund.processedAt': new Date() }
      );
    }
  }
  return res.json({ received: true });
});

module.exports = router;

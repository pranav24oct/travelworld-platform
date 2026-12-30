const crypto = require('crypto');
const Booking = require('../models/Booking');
const Package = require('../models/Package');
const { sendNotification } = require('./notificationService');

function generateBookingRef(prefix = 'TW') {
  const yr = new Date().getFullYear();
  const code = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${yr}-${code}`;
}

function generateInvoiceNumber() {
  const yr = new Date().getFullYear();
  const num = crypto.randomInt(100000, 999999);
  return `INV-${yr}-${num}`;
}

async function createBookingRecord({ payload, user = null }) {
  const {
    idempotencyKey,
    bookingType = 'package',
    provider = 'travelworld_request',
    customerName,
    email,
    phone,
    origin = '',
    destination,
    travelDate,
    returnDate = '',
    travellers = 1,
    passengers = [],
    packageSlug = '',
    packageName = '',
    selectedOptionalServices = [],
    providerOfferSnapshot = null,
    customDetails = null,
    specialRequirements = '',
    estimatedPerPersonINR = 0,
    currency = 'INR',
  } = payload;

  // Idempotency check to prevent duplicate bookings
  if (idempotencyKey) {
    const existing = await Booking.findOne({ idempotencyKey });
    if (existing) {
      return { duplicate: true, booking: existing };
    }
  }

  const pax = Math.max(1, Math.min(100, Number(travellers) || 1));
  let pkg = null;
  let perPersonINR = Number(estimatedPerPersonINR) || 0;
  let resolvedName = packageName || `${destination} Booking Request`;
  let optionalAddonsINR = 0;
  const validatedOptionals = [];

  if (packageSlug) {
    pkg = await Package.findOne({ slug: String(packageSlug).toLowerCase(), isActive: true });
    if (pkg) {
      perPersonINR = pkg.pricePerPersonINR;
      resolvedName = pkg.name;
      if (Array.isArray(selectedOptionalServices)) {
        for (const optItem of selectedOptionalServices) {
          const match = (pkg.optionalServices || []).find((o) => o.name === (optItem?.name || optItem));
          if (match) {
            validatedOptionals.push({ name: match.name, priceINR: match.priceINR });
            optionalAddonsINR += match.priceINR;
          }
        }
      }
    }
  }

  const isLiveOffer = Boolean(providerOfferSnapshot && providerOfferSnapshot.verifiedTotal);
  const subtotalINR = isLiveOffer ? Number(providerOfferSnapshot.verifiedTotal) : perPersonINR * pax + optionalAddonsINR;
  const taxesAndFeesINR = isLiveOffer ? 0 : Math.round(subtotalINR * 0.05);
  const totalINR = subtotalINR + taxesAndFeesINR;

  const booking = await Booking.create({
    bookingRef: generateBookingRef(bookingType === 'flight' ? 'TWF' : bookingType === 'hotel' ? 'TWH' : bookingType === 'train' ? 'TWT' : 'TW'),
    invoiceNumber: generateInvoiceNumber(),
    idempotencyKey: idempotencyKey || undefined,
    user: user ? user._id : null,
    package: pkg ? pkg._id : null,
    bookingType,
    provider,
    customerName: String(customerName).trim(),
    email: String(email).toLowerCase().trim(),
    phone: String(phone).trim(),
    origin: String(origin || '').trim(),
    destination: String(destination).trim(),
    travelDate: String(travelDate),
    returnDate: String(returnDate || ''),
    travellers: pax,
    passengers: Array.isArray(passengers) ? passengers : [],
    packageName: resolvedName,
    selectedOptionalServices: validatedOptionals,
    providerOfferSnapshot,
    customDetails,
    specialRequirements: String(specialRequirements || '').trim(),
    priceBreakdown: {
      perPersonINR: Math.round(subtotalINR / pax),
      optionalAddonsINR,
      subtotalINR,
      taxesAndFeesINR,
      totalINR,
      currency,
      isEstimate: !isLiveOffer,
      originalQuotedTotalINR: totalINR,
      priceChanged: false,
      lastPriceCheckedAt: new Date(),
    },
    componentStatus: {
      flight: bookingType === 'flight' ? 'pending_verification' : 'not_included',
      hotel: bookingType === 'hotel' ? 'pending_verification' : 'not_included',
      train: bookingType === 'train' ? 'pending_verification' : 'not_included',
    },
    paymentStatus: 'pending',
    status: 'pending_review',
    isSimulated: false,
    statusHistory: [
      {
        status: 'pending_review',
        note: 'Booking request saved to database. Awaiting live provider verification and payment completion.',
      },
    ],
  });

  await sendNotification({
    userId: booking.user,
    recipientEmail: booking.email,
    type: 'booking_created',
    title: `Booking Request Saved (${booking.bookingRef})`,
    message: `Your request for ${booking.packageName} (${booking.destination}) on ${booking.travelDate} has been recorded. Prices and availability are subject to change until booking confirmation.`,
    bookingRef: booking.bookingRef,
  });

  return { duplicate: false, booking };
}

module.exports = { createBookingRecord, generateBookingRef, generateInvoiceNumber };

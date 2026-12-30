const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { authRequired } = require('../middleware/auth');
const { sendNotification } = require('../services/notificationService');

const router = express.Router();

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    city: user.city,
    role: user.role,
    emailVerified: Boolean(user.emailVerified),
    wishlist: user.wishlist || [],
    favouriteHotels: user.favouriteHotels || [],
    favouriteFlights: user.favouriteFlights || [],
    savedTravellers: user.savedTravellers || [],
    preferences: user.preferences,
    createdAt: user.createdAt,
  };
}

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, phone = '', city = '' } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }
    const cleanEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const passwordHash = await bcrypt.hash(String(password), 10);
    const verificationToken = crypto.randomBytes(20).toString('hex');

    const user = await User.create({
      name: String(name).trim(),
      email: cleanEmail,
      passwordHash,
      phone: String(phone).trim(),
      city: String(city).trim(),
      role: 'user',
      emailVerified: false,
      emailVerificationToken: verificationToken,
    });

    await sendNotification({
      userId: user._id,
      recipientEmail: user.email,
      type: 'email_verification',
      title: 'Verify Your TravelWorld Email',
      message: `Use verification token: ${verificationToken} or click /verify-email?token=${verificationToken}`,
    });

    const token = signToken(user);
    return res.status(201).json({
      token,
      user: sanitizeUser(user),
      verificationNote: 'Verification token generated (check notifications or SMTP email when configured).',
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/verify-email', async (req, res, next) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ error: 'Verification token is required.' });
    const user = await User.findOne({ emailVerificationToken: String(token).trim() }).select('+emailVerificationToken');
    if (!user) return res.status(400).json({ error: 'Invalid or already used verification token.' });
    user.emailVerified = true;
    user.emailVerificationToken = null;
    await user.save();
    return res.json({ verified: true, user: sanitizeUser(user) });
  } catch (err) {
    return next(err);
  }
});

router.post('/resend-verification', authRequired, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (user.emailVerified) return res.json({ alreadyVerified: true, message: 'Email is already verified.' });
    const token = crypto.randomBytes(20).toString('hex');
    user.emailVerificationToken = token;
    await user.save();
    await sendNotification({
      userId: user._id,
      recipientEmail: user.email,
      type: 'email_verification',
      title: 'Verify Your TravelWorld Email',
      message: `Use this verification token in Profile → Verify Your Email: ${token}`,
    });
    return res.json({ sent: true, message: 'Fresh verification token sent! Check the Alerts tab.' });
  } catch (err) {
    return next(err);
  }
});

router.post('/change-email', authRequired, async (req, res, next) => {
  try {
    const { newEmail, currentPassword } = req.body;
    if (!newEmail || !currentPassword) {
      return res.status(400).json({ error: 'New email and current password are required.' });
    }
    const cleanEmail = String(newEmail).toLowerCase().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    const user = await User.findById(req.user._id).select('+passwordHash');
    const ok = await bcrypt.compare(String(currentPassword), user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Current password is incorrect.' });
    if (cleanEmail === user.email) {
      return res.status(400).json({ error: 'New email must be different from your current email.' });
    }
    const taken = await User.findOne({ email: cleanEmail });
    if (taken) return res.status(409).json({ error: 'That email is already registered to another account.' });

    const token = crypto.randomBytes(20).toString('hex');
    user.email = cleanEmail;
    user.emailVerified = false;
    user.emailVerificationToken = token;
    await user.save();

    await sendNotification({
      userId: user._id,
      recipientEmail: cleanEmail,
      type: 'email_verification',
      title: 'Email Updated — Verify New Address',
      message: `Your account email was updated to ${cleanEmail}. Verification token: ${token}`,
    });

    const newJwt = signToken(user);
    return res.json({ token: newJwt, user: sanitizeUser(user), message: 'Email updated! Use the new email next time you sign in.' });
  } catch (err) {
    return next(err);
  }
});

router.post('/change-password', authRequired, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required.' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    }
    const user = await User.findById(req.user._id).select('+passwordHash');
    const ok = await bcrypt.compare(String(currentPassword), user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Current password is incorrect.' });
    user.passwordHash = await bcrypt.hash(String(newPassword), 10);
    await user.save();
    return res.json({ updated: true, message: 'Password changed successfully!' });
  } catch (err) {
    return next(err);
  }
});

router.post('/forgot-password', async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required.' });
    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (user) {
      const resetToken = crypto.randomBytes(20).toString('hex');
      user.passwordResetToken = resetToken;
      user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);
      await user.save();
      await sendNotification({
        userId: user._id,
        recipientEmail: user.email,
        type: 'password_reset',
        title: 'Password Reset Request',
        message: `Reset token (valid 30 min): ${resetToken}`,
      });
    }
    return res.json({ message: 'If that email exists, a password reset link/token has been generated.' });
  } catch (err) {
    return next(err);
  }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ error: 'Valid reset token and password (min 6 chars) are required.' });
    }
    const user = await User.findOne({
      passwordResetToken: String(token).trim(),
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetToken +passwordResetExpires');
    if (!user) return res.status(400).json({ error: 'Reset token is invalid or expired.' });
    user.passwordHash = await bcrypt.hash(String(newPassword), 10);
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await user.save();
    return res.json({ reset: true, message: 'Password updated successfully. You may now sign in.' });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const user = await User.findOne({ email: String(email).toLowerCase().trim() })
      .select('+passwordHash')
      .populate('wishlist', 'slug name country region image startingPriceINR rating');
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const matches = await bcrypt.compare(String(password), user.passwordHash);
    if (!matches) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const token = signToken(user);
    return res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', authRequired, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate(
      'wishlist',
      'slug name country region image startingPriceINR rating bestSeason category'
    );
    return res.json({ user: sanitizeUser(user) });
  } catch (err) {
    return next(err);
  }
});

router.patch('/me', authRequired, async (req, res, next) => {
  try {
    const allowed = {};
    if (req.body.name) allowed.name = String(req.body.name).trim();
    if (req.body.phone !== undefined) allowed.phone = String(req.body.phone).trim();
    if (req.body.city !== undefined) allowed.city = String(req.body.city).trim();
    if (req.body.preferences) {
      allowed.preferences = {
        budgetTier: ['Budget', 'Standard', 'Luxury'].includes(req.body.preferences.budgetTier)
          ? req.body.preferences.budgetTier
          : req.user.preferences.budgetTier,
        travelStyle: String(req.body.preferences.travelStyle || req.user.preferences.travelStyle),
        currency: String(req.body.preferences.currency || req.user.preferences.currency || 'INR').toUpperCase(),
      };
    }
    const updated = await User.findByIdAndUpdate(req.user._id, allowed, { new: true }).populate(
      'wishlist',
      'slug name country region image startingPriceINR rating bestSeason category'
    );
    return res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    return next(err);
  }
});

// Wishlist Destinations
router.post('/wishlist/:destinationId', authRequired, async (req, res, next) => {
  try {
    const { destinationId } = req.params;
    const user = await User.findById(req.user._id);
    const exists = user.wishlist.some((id) => String(id) === String(destinationId));
    user.wishlist = exists
      ? user.wishlist.filter((id) => String(id) !== String(destinationId))
      : [...user.wishlist, destinationId];
    await user.save();
    await user.populate('wishlist', 'slug name country region image startingPriceINR rating bestSeason category');
    return res.json({ saved: !exists, wishlist: user.wishlist });
  } catch (err) {
    return next(err);
  }
});

// Saved Travellers CRUD
router.post('/travellers', authRequired, async (req, res, next) => {
  try {
    const { fullName, dateOfBirth = '', gender = '', nationality = 'IN', passportNumber = '', berthPreference = '', mealPreference = '' } = req.body;
    if (!fullName) return res.status(400).json({ error: 'Traveller full name is required.' });
    const user = await User.findById(req.user._id);
    user.savedTravellers.push({ fullName: String(fullName).trim(), dateOfBirth, gender, nationality, passportNumber, berthPreference, mealPreference });
    await user.save();
    return res.status(201).json({ savedTravellers: user.savedTravellers });
  } catch (err) {
    return next(err);
  }
});

router.delete('/travellers/:travellerId', authRequired, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    user.savedTravellers = user.savedTravellers.filter((t) => String(t._id) !== String(req.params.travellerId));
    await user.save();
    return res.json({ savedTravellers: user.savedTravellers });
  } catch (err) {
    return next(err);
  }
});

// Favourite Hotels & Flights
router.post('/favourites/hotels', authRequired, async (req, res, next) => {
  try {
    const { hotelId, name, city = '', provider = '' } = req.body;
    if (!hotelId || !name) return res.status(400).json({ error: 'hotelId and name are required.' });
    const user = await User.findById(req.user._id);
    const exists = user.favouriteHotels.some((h) => h.hotelId === hotelId);
    user.favouriteHotels = exists
      ? user.favouriteHotels.filter((h) => h.hotelId !== hotelId)
      : [...user.favouriteHotels, { hotelId, name, city, provider }];
    await user.save();
    return res.json({ saved: !exists, favouriteHotels: user.favouriteHotels });
  } catch (err) {
    return next(err);
  }
});

router.post('/favourites/flights', authRequired, async (req, res, next) => {
  try {
    const { flightKey, origin = '', destination = '', airline = '', provider = '' } = req.body;
    if (!flightKey) return res.status(400).json({ error: 'flightKey is required.' });
    const user = await User.findById(req.user._id);
    const exists = user.favouriteFlights.some((f) => f.flightKey === flightKey);
    user.favouriteFlights = exists
      ? user.favouriteFlights.filter((f) => f.flightKey !== flightKey)
      : [...user.favouriteFlights, { flightKey, origin, destination, airline, provider }];
    await user.save();
    return res.json({ saved: !exists, favouriteFlights: user.favouriteFlights });
  } catch (err) {
    return next(err);
  }
});

// Notifications Inbox
router.get('/notifications', authRequired, async (req, res, next) => {
  try {
    const notifications = await Notification.find({
      $or: [{ user: req.user._id }, { recipientEmail: req.user.email }],
    })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();
    return res.json({ notifications });
  } catch (err) {
    return next(err);
  }
});

router.patch('/notifications/:id/read', authRequired, async (req, res, next) => {
  try {
    await Notification.findOneAndUpdate({ _id: req.params.id, $or: [{ user: req.user._id }, { recipientEmail: req.user.email }] }, { read: true });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

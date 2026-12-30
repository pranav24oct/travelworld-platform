const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    recipientEmail: { type: String, lowercase: true, trim: true, default: '' },
    type: {
      type: String,
      enum: [
        'booking_created',
        'booking_confirmed',
        'booking_cancelled',
        'payment_success',
        'payment_failed',
        'refund_update',
        'email_verification',
        'password_reset',
        'trip_reminder',
        'schedule_change',
        'hotel_update',
      ],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    bookingRef: { type: String, default: '' },
    deliveryStatus: { type: String, enum: ['sent', 'logged_no_smtp', 'failed'], default: 'logged_no_smtp' },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);

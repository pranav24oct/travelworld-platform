const Notification = require('../models/Notification');
const config = require('../config/env');
const { logProviderEvent } = require('../utils/httpCache');

function isSmtpConfigured() {
  return Boolean(config.integrations.smtpHost && config.integrations.smtpUser && config.integrations.smtpPass);
}

async function sendNotification({ userId = null, recipientEmail = '', type, title, message, bookingRef = '' }) {
  let deliveryStatus = 'logged_no_smtp';

  if (isSmtpConfigured() && recipientEmail) {
    try {
      // Optional dynamic nodemailer support — install `nodemailer` when activating SMTP production email
      // eslint-disable-next-line global-require
      const nodemailer = require('nodemailer');
      const transporter = nodemailer.createTransport({
        host: config.integrations.smtpHost,
        port: config.integrations.smtpPort,
        secure: config.integrations.smtpPort === 465,
        auth: {
          user: config.integrations.smtpUser,
          pass: config.integrations.smtpPass,
        },
      });
      await transporter.sendMail({
        from: config.integrations.smtpFrom,
        to: recipientEmail,
        subject: `[TravelWorld] ${title}`,
        text: message,
      });
      deliveryStatus = 'sent';
      await logProviderEvent({
        service: 'notification',
        provider: 'SMTP',
        action: type,
        status: 'ok',
        message: `Email sent to ${recipientEmail}`,
      });
    } catch (err) {
      deliveryStatus = 'failed';
      await logProviderEvent({
        service: 'notification',
        provider: 'SMTP',
        action: type,
        status: 'error',
        message: err.message,
      });
    }
  } else {
    await logProviderEvent({
      service: 'notification',
      provider: 'In-App Log',
      action: type,
      status: 'unconfigured',
      message: `SMTP not configured; stored in-app notification for ${recipientEmail || 'user'}.`,
    });
  }

  return Notification.create({
    user: userId,
    recipientEmail,
    type,
    title,
    message,
    bookingRef,
    deliveryStatus,
  });
}

module.exports = { sendNotification, isSmtpConfigured };

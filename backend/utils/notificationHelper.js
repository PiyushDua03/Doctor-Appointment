const Notification = require('../models/Notification');

/**
 * Safely creates an in-app notification without blocking or failing primary workflows.
 */
async function createNotification({
  userId,
  title,
  message,
  type = 'appointment',
  link = '/my-appointments',
  metadata = {},
}) {
  if (!userId || !title || !message) return null;
  try {
    return await Notification.create({
      userId,
      title,
      message,
      type,
      link,
      metadata,
    });
  } catch (err) {
    console.error('Notification dispatch failed:', err.message);
    return null;
  }
}

module.exports = { createNotification };

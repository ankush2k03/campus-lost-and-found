import { Notification } from '../models/Notification.js';

export async function createNotification({ userId, type, title, message, itemId, claimId }) {
  return Notification.create({
    userId,
    type,
    title,
    message,
    itemId,
    claimId
  });
}

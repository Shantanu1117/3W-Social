import { Notification } from '../models/Notification.js';

export const createNotification = async ({
  recipient,
  actor,
  type,
  post = null,
  message = ''
}) => {
  if (!recipient || !actor) return null;
  if (String(recipient) === String(actor)) return null;
  try {
    return await Notification.create({
      recipient,
      actor,
      type,
      post,
      message: message.slice(0, 240)
    });
  } catch {
    return null;
  }
};

export const getUnreadNotificationCount = async (userId) => {
  if (!userId) return 0;
  return Notification.countDocuments({ recipient: userId, read: false });
};

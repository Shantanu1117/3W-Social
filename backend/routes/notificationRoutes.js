import { Router } from 'express';
import mongoose from 'mongoose';
import { Notification } from '../models/Notification.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const [items, unreadCount] = await Promise.all([
      Notification.find({ recipient: req.user._id })
        .sort({ createdAt: -1 })
        .limit(60)
        .populate('actor', 'username displayName avatar')
        .lean(),
      Notification.countDocuments({ recipient: req.user._id, read: false })
    ]);

    res.status(200).json({
      success: true,
      unreadCount,
      notifications: items.map((item) => ({
        id: String(item._id),
        type: item.type,
        message: item.message,
        read: item.read,
        postId: item.post ? String(item.post) : null,
        actor: item.actor
          ? {
              id: String(item.actor._id),
              username: item.actor.username,
              displayName: item.actor.displayName || item.actor.username,
              avatar: item.actor.avatar || ''
            }
          : null,
        createdAt: item.createdAt
      }))
    });
  })
);

router.patch(
  '/read-all',
  requireAuth,
  asyncHandler(async (req, res) => {
    await Notification.updateMany(
      { recipient: req.user._id, read: false },
      { $set: { read: true } }
    );
    res.status(200).json({ success: true, unreadCount: 0 });
  })
);

router.patch(
  '/:id/read',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new AppError('Invalid notification identifier.', 400);
    }
    const updated = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { $set: { read: true } },
      { returnDocument: 'after' }
    );
    if (!updated) throw new AppError('Notification not found.', 404);
    const unreadCount = await Notification.countDocuments({ recipient: req.user._id, read: false });
    res.status(200).json({ success: true, unreadCount });
  })
);

export default router;

import { Router } from 'express';
import mongoose from 'mongoose';
import { Post } from '../models/Post.js';
import { Report } from '../models/Report.js';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { targetType, targetId, reason } = req.body;
    if (!['post', 'user'].includes(targetType)) {
      throw new AppError('Invalid report target type.', 400);
    }
    if (!targetId || !mongoose.Types.ObjectId.isValid(targetId)) {
      throw new AppError('Invalid target identifier.', 400);
    }
    const cleanedReason = typeof reason === 'string' ? reason.trim() : '';
    if (!cleanedReason || cleanedReason.length < 3) {
      throw new AppError('Please provide a brief reason for reporting.', 400);
    }

    const exists =
      targetType === 'post'
        ? await Post.exists({ _id: targetId })
        : await User.exists({ _id: targetId });
    if (!exists) {
      throw new AppError(`Target ${targetType} not found.`, 404);
    }

    await Report.create({
      reporter: req.user._id,
      targetType,
      targetId,
      reason: cleanedReason.slice(0, 500)
    });

    res.status(201).json({
      success: true,
      message: 'Report submitted. Thank you for helping keep 3W Social safe.'
    });
  })
);

export default router;

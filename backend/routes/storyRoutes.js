import { Router } from 'express';
import mongoose from 'mongoose';
import { Story } from '../models/Story.js';
import { optionalAuth, requireAuth } from '../middleware/authMiddleware.js';
import { uploadSingleMedia } from '../middleware/uploadMiddleware.js';
import { deleteImageByPublicId, uploadMediaBuffer } from '../services/mediaService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { serializeStory } from '../utils/serializers.js';
import { isSafeHttpUrl } from '../validators/postValidators.js';

const router = Router();

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const now = new Date();
    const stories = await Story.find({ expiresAt: { $gt: now } })
      .sort({ createdAt: 1 })
      .populate('author', 'username displayName avatar')
      .lean();

    const viewerId = req.user?._id || null;
    const groupedMap = new Map();

    for (const story of stories) {
      const serialized = serializeStory(story, viewerId);
      const authorId = serialized.author.id;
      if (!groupedMap.has(authorId)) {
        groupedMap.set(authorId, {
          author: serialized.author,
          stories: [],
          hasUnseen: false
        });
      }
      const bucket = groupedMap.get(authorId);
      bucket.stories.push(serialized);
      if (!serialized.viewedByMe) {
        bucket.hasUnseen = true;
      }
    }

    const groups = [...groupedMap.values()].sort((a, b) => {
      if (viewerId) {
        if (a.author.id === String(viewerId)) return -1;
        if (b.author.id === String(viewerId)) return 1;
      }
      if (a.hasUnseen !== b.hasUnseen) return a.hasUnseen ? -1 : 1;
      return 0;
    });

    res.status(200).json({ success: true, groups });
  })
);

router.post(
  '/',
  requireAuth,
  uploadSingleMedia,
  asyncHandler(async (req, res) => {
    let mediaUrl = typeof req.body.mediaUrl === 'string' ? req.body.mediaUrl.trim() : '';
    let mediaPublicId = '';
    let mediaType = 'image';
    const caption = typeof req.body.caption === 'string' ? req.body.caption.trim().slice(0, 200) : '';

    if (req.file) {
      const uploaded = await uploadMediaBuffer(req.file, '3w-social/stories');
      mediaUrl = uploaded.imageUrl;
      mediaPublicId = uploaded.imagePublicId;
      mediaType = uploaded.mediaType;
    } else if (!mediaUrl || !isSafeHttpUrl(mediaUrl)) {
      throw new AppError('Please select a photo/video or provide a valid http(s) URL for your story.', 400);
    }

    try {
      const story = await Story.create({
        author: req.user._id,
        mediaUrl,
        mediaPublicId,
        mediaType,
        caption,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
      });
      await story.populate('author', 'username displayName avatar');
      res.status(201).json({
        success: true,
        message: 'Story published!',
        story: serializeStory(story, req.user._id)
      });
    } catch (error) {
      if (mediaPublicId) {
        await deleteImageByPublicId(mediaPublicId, mediaType === 'video' ? 'video' : 'image');
      }
      throw error;
    }
  })
);

router.post(
  '/:id/view',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new AppError('Invalid story identifier.', 400);
    }
    await Story.findByIdAndUpdate(req.params.id, {
      $addToSet: { viewers: req.user._id }
    });
    res.status(200).json({ success: true });
  })
);

router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new AppError('Invalid story identifier.', 400);
    }
    const story = await Story.findById(req.params.id);
    if (!story) throw new AppError('Story not found.', 404);
    if (String(story.author) !== String(req.user._id)) {
      throw new AppError('You are not authorized to delete this story.', 403);
    }
    const publicId = story.mediaPublicId;
    const type = story.mediaType === 'video' ? 'video' : 'image';
    await story.deleteOne();
    await deleteImageByPublicId(publicId, type);
    res.status(200).json({ success: true, message: 'Story deleted.' });
  })
);

export default router;

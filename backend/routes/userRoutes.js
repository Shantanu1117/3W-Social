import { Router } from 'express';
import mongoose from 'mongoose';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { Notification } from '../models/Notification.js';
import { Post } from '../models/Post.js';
import { User } from '../models/User.js';
import { optionalAuth, requireAuth } from '../middleware/authMiddleware.js';
import { uploadProfileMedia } from '../middleware/uploadMiddleware.js';
import { deleteImageByPublicId, uploadImageBuffer } from '../services/mediaService.js';
import { createNotification } from '../services/notificationService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { serializePost, serializeUser, serializeUserSummary } from '../utils/serializers.js';
import { isSafeHttpUrl } from '../validators/postValidators.js';

const router = Router();

const escapeRegex = (val) => val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getViewerFollowingSet = (viewer) =>
  new Set(viewer && Array.isArray(viewer.following) ? viewer.following.map(String) : []);

const canViewPrivateProfile = (targetUser, viewer) => {
  if (targetUser.privacy?.profileVisibility !== 'followers') return true;
  if (!viewer) return false;
  if (String(targetUser._id) === String(viewer._id)) return true;
  return (targetUser.followers || []).some((id) => String(id) === String(viewer._id));
};

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const convs = await Conversation.find({ participants: userId }).select('_id').lean();
    const convIds = convs.map((c) => c._id);

    const [postsCount, unreadNotifications, unreadMessages] = await Promise.all([
      Post.countDocuments({ author: userId }),
      Notification.countDocuments({ recipient: userId, read: false }),
      convIds.length > 0
        ? Message.countDocuments({
            conversation: { $in: convIds },
            sender: { $ne: userId },
            readBy: { $ne: userId }
          })
        : 0
    ]);

    res.status(200).json({
      success: true,
      user: serializeUser(req.user, {
        postsCount,
        unreadNotifications,
        unreadMessages
      })
    });
  })
);

router.patch(
  '/me',
  requireAuth,
  uploadProfileMedia,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);
    if (!user) throw new AppError('User not found.', 404);

    if (typeof req.body.displayName === 'string') {
      user.displayName = req.body.displayName.trim().slice(0, 60);
    }
    if (typeof req.body.bio === 'string') {
      user.bio = req.body.bio.trim().slice(0, 260);
    }
    if (typeof req.body.location === 'string') {
      user.location = req.body.location.trim().slice(0, 80);
    }
    if (typeof req.body.website === 'string') {
      const cleaned = req.body.website.trim().slice(0, 200);
      if (cleaned && !isSafeHttpUrl(cleaned)) {
        throw new AppError('Website must be a valid http:// or https:// URL.', 400);
      }
      user.website = cleaned;
    }

    if (req.body.privacy) {
      let privacyObj = req.body.privacy;
      if (typeof privacyObj === 'string') {
        try {
          privacyObj = JSON.parse(privacyObj);
        } catch {
          throw new AppError('Invalid privacy settings format.', 400);
        }
      }
      if (privacyObj.profileVisibility === 'public' || privacyObj.profileVisibility === 'followers') {
        user.privacy.profileVisibility = privacyObj.profileVisibility;
      }
      if (privacyObj.allowMessages === 'everyone' || privacyObj.allowMessages === 'followers') {
        user.privacy.allowMessages = privacyObj.allowMessages;
      }
    }

    const avatarFile = req.files?.avatar?.[0];
    const coverFile = req.files?.coverImage?.[0];

    if (avatarFile) {
      const uploaded = await uploadImageBuffer(avatarFile, '3w-social/avatars');
      const oldPublicId = user.avatarPublicId;
      user.avatar = uploaded.imageUrl;
      user.avatarPublicId = uploaded.imagePublicId;
      if (oldPublicId) await deleteImageByPublicId(oldPublicId);
    }

    if (coverFile) {
      const uploaded = await uploadImageBuffer(coverFile, '3w-social/covers');
      const oldPublicId = user.coverPublicId;
      user.coverImage = uploaded.imageUrl;
      user.coverPublicId = uploaded.imagePublicId;
      if (oldPublicId) await deleteImageByPublicId(oldPublicId);
    }

    await user.save();
    const convs = await Conversation.find({ participants: user._id }).select('_id').lean();
    const convIds = convs.map((c) => c._id);
    const [postsCount, unreadNotifications, unreadMessages] = await Promise.all([
      Post.countDocuments({ author: user._id }),
      Notification.countDocuments({ recipient: user._id, read: false }),
      convIds.length > 0
        ? Message.countDocuments({
            conversation: { $in: convIds },
            sender: { $ne: user._id },
            readBy: { $ne: user._id }
          })
        : 0
    ]);

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: serializeUser(user, { postsCount, unreadNotifications, unreadMessages })
    });
  })
);

router.patch(
  '/me/password',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || String(newPassword).length < 6) {
      throw new AppError('Current password and a new password (min 6 characters) are required.', 400);
    }
    const user = await User.findById(req.user._id).select('+password');
    if (!user) throw new AppError('User not found.', 404);
    const matches = await user.comparePassword(String(currentPassword));
    if (!matches) {
      throw new AppError('Current password is incorrect.', 401);
    }
    user.password = String(newPassword);
    await user.save();
    res.status(200).json({ success: true, message: 'Password updated successfully.' });
  })
);

router.get(
  '/me/bookmarks',
  requireAuth,
  asyncHandler(async (req, res) => {
    const ids = req.user.bookmarks || [];
    if (ids.length === 0) {
      res.status(200).json({ success: true, posts: [] });
      return;
    }
    const posts = await Post.find({ _id: { $in: ids } })
      .sort({ createdAt: -1 })
      .populate('author', 'username displayName avatar privacy followers')
      .lean();
    const viewerId = String(req.user._id);
    const visible = posts.filter((post) => {
      const author = post.author;
      if (!author || String(author._id) === viewerId) return true;
      const isFollower = (author.followers || []).some((f) => String(f) === viewerId);
      if (author.privacy?.profileVisibility === 'followers' && !isFollower) return false;
      if (post.visibility === 'followers' && !isFollower) return false;
      return true;
    });
    res.status(200).json({
      success: true,
      posts: visible.map((post) => serializePost(post, req.user))
    });
  })
);

router.get(
  '/suggestions',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 5));
    const followingSet = getViewerFollowingSet(req.user);
    const excludeIds = req.user ? [req.user._id, ...(req.user.following || [])] : [];

    const users = await User.find({ _id: { $nin: excludeIds } })
      .select('username displayName avatar bio followers following')
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    res.status(200).json({
      success: true,
      users: users.map((u) => serializeUserSummary(u, followingSet))
    });
  })
);

router.get(
  '/search',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const filter = q
      ? {
          $or: [
            { username: { $regex: escapeRegex(q), $options: 'i' } },
            { displayName: { $regex: escapeRegex(q), $options: 'i' } }
          ]
        }
      : {};
    const followingSet = getViewerFollowingSet(req.user);
    const users = await User.find(filter)
      .select('username displayName avatar bio followers following')
      .limit(20)
      .lean();

    res.status(200).json({
      success: true,
      users: users.map((u) => serializeUserSummary(u, followingSet))
    });
  })
);

router.get(
  '/:identifier',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { identifier } = req.params;
    const isId = mongoose.Types.ObjectId.isValid(identifier);
    const user = isId
      ? await User.findById(identifier).lean()
      : await User.findOne({ username: identifier }).collation({ locale: 'en', strength: 2 }).lean();

    if (!user) throw new AppError('User not found.', 404);

    const postsCount = await Post.countDocuments({ author: user._id });
    const followingSet = getViewerFollowingSet(req.user);
    const isMe = Boolean(req.user && String(req.user._id) === String(user._id));
    const canView = canViewPrivateProfile(user, req.user);

    res.status(200).json({
      success: true,
      user: {
        id: String(user._id),
        username: user.username,
        displayName: user.displayName || user.username,
        avatar: user.avatar || '',
        coverImage: canView ? user.coverImage || '' : '',
        bio: canView ? user.bio || '' : '',
        location: canView ? user.location || '' : '',
        website: canView ? user.website || '' : '',
        followersCount: Array.isArray(user.followers) ? user.followers.length : 0,
        followingCount: Array.isArray(user.following) ? user.following.length : 0,
        postsCount,
        isFollowing: followingSet.has(String(user._id)),
        isMe,
        isPrivate: !canView,
        privacy: {
          profileVisibility: user.privacy?.profileVisibility || 'public',
          allowMessages: user.privacy?.allowMessages || 'everyone'
        },
        createdAt: user.createdAt
      }
    });
  })
);

router.post(
  '/:id/follow',
  requireAuth,
  asyncHandler(async (req, res) => {
    const targetId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(targetId)) {
      throw new AppError('Invalid user identifier.', 400);
    }
    if (String(targetId) === String(req.user._id)) {
      throw new AppError('You cannot follow yourself.', 400);
    }
    const target = await User.findById(targetId).select('username followers');
    if (!target) throw new AppError('User not found.', 404);

    const alreadyFollowing = (req.user.following || []).some((id) => String(id) === String(targetId));

    if (alreadyFollowing) {
      await Promise.all([
        User.findByIdAndUpdate(req.user._id, { $pull: { following: targetId } }),
        User.findByIdAndUpdate(targetId, { $pull: { followers: req.user._id } })
      ]);
      const updatedTarget = await User.findById(targetId).select('followers').lean();
      res.status(200).json({
        success: true,
        following: false,
        followersCount: updatedTarget.followers.length
      });
      return;
    }

    await Promise.all([
      User.findByIdAndUpdate(req.user._id, { $addToSet: { following: targetId } }),
      User.findByIdAndUpdate(targetId, { $addToSet: { followers: req.user._id } })
    ]);
    await createNotification({
      recipient: targetId,
      actor: req.user._id,
      type: 'follow',
      message: `${req.user.displayName || req.user.username} started following you.`
    });
    const updatedTarget = await User.findById(targetId).select('followers').lean();
    res.status(200).json({
      success: true,
      following: true,
      followersCount: updatedTarget.followers.length
    });
  })
);

router.get(
  '/:id/followers',
  optionalAuth,
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new AppError('Invalid user identifier.', 400);
    }
    const user = await User.findById(req.params.id)
      .populate('followers', 'username displayName avatar bio followers following')
      .lean();
    if (!user) throw new AppError('User not found.', 404);
    if (!canViewPrivateProfile(user, req.user)) {
      throw new AppError('This account is private.', 403);
    }
    const followingSet = getViewerFollowingSet(req.user);
    res.status(200).json({
      success: true,
      users: (user.followers || []).map((u) => serializeUserSummary(u, followingSet))
    });
  })
);

router.get(
  '/:id/following',
  optionalAuth,
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new AppError('Invalid user identifier.', 400);
    }
    const user = await User.findById(req.params.id)
      .populate('following', 'username displayName avatar bio followers following')
      .lean();
    if (!user) throw new AppError('User not found.', 404);
    if (!canViewPrivateProfile(user, req.user)) {
      throw new AppError('This account is private.', 403);
    }
    const followingSet = getViewerFollowingSet(req.user);
    res.status(200).json({
      success: true,
      users: (user.following || []).map((u) => serializeUserSummary(u, followingSet))
    });
  })
);

export default router;

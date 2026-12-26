import { Router } from 'express';
import mongoose from 'mongoose';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { uploadSingleImage } from '../middleware/uploadMiddleware.js';
import { uploadImageBuffer } from '../services/mediaService.js';
import { createNotification } from '../services/notificationService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const serializeConversation = (conv, viewerId, unreadCount = 0) => {
  const other = (conv.participants || []).find((p) => String(p._id || p) !== String(viewerId));
  return {
    id: String(conv._id),
    participant: other && typeof other === 'object'
      ? {
          id: String(other._id),
          username: other.username,
          displayName: other.displayName || other.username,
          avatar: other.avatar || ''
        }
      : null,
    lastMessageText: conv.lastMessageText || '',
    lastMessageAt: conv.lastMessageAt || conv.updatedAt,
    unreadCount
  };
};

router.get(
  '/conversations',
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const conversations = await Conversation.find({ participants: userId })
      .sort({ lastMessageAt: -1 })
      .populate('participants', 'username displayName avatar')
      .lean();

    const results = await Promise.all(
      conversations.map(async (conv) => {
        const unreadCount = await Message.countDocuments({
          conversation: conv._id,
          sender: { $ne: userId },
          readBy: { $ne: userId }
        });
        return serializeConversation(conv, userId, unreadCount);
      })
    );

    res.status(200).json({ success: true, conversations: results });
  })
);

router.post(
  '/conversations',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { recipientId } = req.body;
    if (!recipientId || !mongoose.Types.ObjectId.isValid(recipientId)) {
      throw new AppError('Valid recipient is required.', 400);
    }
    if (String(recipientId) === String(req.user._id)) {
      throw new AppError('You cannot start a conversation with yourself.', 400);
    }
    const recipient = await User.findById(recipientId).select('username displayName avatar privacy followers');
    if (!recipient) throw new AppError('Recipient user not found.', 404);

    if (
      recipient.privacy?.allowMessages === 'followers' &&
      !(recipient.followers || []).some((id) => String(id) === String(req.user._id))
    ) {
      throw new AppError('This user only accepts messages from followers.', 403);
    }

    let conversation = await Conversation.findOne({
      participants: { $all: [req.user._id, recipient._id], $size: 2 }
    }).populate('participants', 'username displayName avatar');

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [req.user._id, recipient._id],
        lastMessageAt: new Date()
      });
      await conversation.populate('participants', 'username displayName avatar');
    }

    res.status(200).json({
      success: true,
      conversation: serializeConversation(conversation, req.user._id, 0)
    });
  })
);

router.get(
  '/conversations/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new AppError('Invalid conversation identifier.', 400);
    }
    const conversation = await Conversation.findById(req.params.id)
      .populate('participants', 'username displayName avatar')
      .lean();
    if (!conversation) throw new AppError('Conversation not found.', 404);

    const isParticipant = conversation.participants.some(
      (p) => String(p._id) === String(req.user._id)
    );
    if (!isParticipant) throw new AppError('You are not authorized to view this conversation.', 403);

    await Message.updateMany(
      {
        conversation: conversation._id,
        sender: { $ne: req.user._id },
        readBy: { $ne: req.user._id }
      },
      { $addToSet: { readBy: req.user._id } }
    );

    const messages = await Message.find({ conversation: conversation._id })
      .sort({ createdAt: 1 })
      .limit(200)
      .populate('sender', 'username displayName avatar')
      .lean();

    res.status(200).json({
      success: true,
      conversation: serializeConversation(conversation, req.user._id, 0),
      messages: messages.map((msg) => ({
        id: String(msg._id),
        senderId: String(msg.sender._id),
        sender: {
          id: String(msg.sender._id),
          username: msg.sender.username,
          displayName: msg.sender.displayName || msg.sender.username,
          avatar: msg.sender.avatar || ''
        },
        text: msg.text || '',
        mediaUrl: msg.mediaUrl || '',
        createdAt: msg.createdAt
      }))
    });
  })
);

router.post(
  '/conversations/:id',
  requireAuth,
  uploadSingleImage,
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new AppError('Invalid conversation identifier.', 400);
    }
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) throw new AppError('Conversation not found.', 404);

    const isParticipant = conversation.participants.some(
      (p) => String(p) === String(req.user._id)
    );
    if (!isParticipant) throw new AppError('You are not authorized to message this conversation.', 403);

    const text = typeof req.body.text === 'string' ? req.body.text.trim().slice(0, 2000) : '';
    let mediaUrl = '';
    let mediaPublicId = '';

    if (req.file) {
      const uploaded = await uploadImageBuffer(req.file, '3w-social/messages');
      mediaUrl = uploaded.imageUrl;
      mediaPublicId = uploaded.imagePublicId;
    }

    if (!text && !mediaUrl) {
      throw new AppError('Message cannot be empty.', 400);
    }

    const message = await Message.create({
      conversation: conversation._id,
      sender: req.user._id,
      text,
      mediaUrl,
      mediaPublicId,
      readBy: [req.user._id]
    });

    conversation.lastMessageText = text || 'Sent an image';
    conversation.lastMessageSender = req.user._id;
    conversation.lastMessageAt = new Date();
    await conversation.save();

    const recipientId = conversation.participants.find(
      (p) => String(p) !== String(req.user._id)
    );
    await createNotification({
      recipient: recipientId,
      actor: req.user._id,
      type: 'message',
      message: `${req.user.displayName || req.user.username} sent you a message.`
    });

    res.status(201).json({
      success: true,
      message: {
        id: String(message._id),
        senderId: String(req.user._id),
        sender: {
          id: String(req.user._id),
          username: req.user.username,
          displayName: req.user.displayName || req.user.username,
          avatar: req.user.avatar || ''
        },
        text: message.text,
        mediaUrl: message.mediaUrl,
        createdAt: message.createdAt
      }
    });
  })
);

export default router;

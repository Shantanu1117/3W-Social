import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { Notification } from '../models/Notification.js';
import { Post } from '../models/Post.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { serializeUser } from '../utils/serializers.js';
import { signAuthToken } from '../utils/token.js';

const buildUserPayload = async (user) => {
  const userId = user._id;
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

  return serializeUser(user, {
    postsCount,
    unreadNotifications,
    unreadMessages
  });
};

export const registerUser = async ({ username, email, password }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const trimmedUsername = username.trim();

  const existingEmail = await User.findOne({ email: normalizedEmail }).lean();
  if (existingEmail) {
    throw new AppError('An account with this email address already exists.', 409);
  }

  const existingUsername = await User.findOne({ username: trimmedUsername })
    .collation({ locale: 'en', strength: 2 })
    .lean();
  if (existingUsername) {
    throw new AppError('This username is already taken. Please choose another.', 409);
  }

  const user = await User.create({
    username: trimmedUsername,
    displayName: trimmedUsername,
    email: normalizedEmail,
    password
  });

  const token = signAuthToken(user);

  return {
    user: await buildUserPayload(user),
    token
  };
};

export const loginUser = async ({ email, password }) => {
  const normalizedEmail = email.toLowerCase().trim();

  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const passwordMatches = await user.comparePassword(password);
  if (!passwordMatches) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signAuthToken(user);

  return {
    user: await buildUserPayload(user),
    token
  };
};

export const getCurrentUser = async (user) => ({
  user: await buildUserPayload(user)
});

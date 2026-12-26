import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { verifyAuthToken } from '../utils/token.js';

const USER_FIELDS =
  'username displayName email avatar coverImage bio location website followers following bookmarks privacy createdAt updatedAt';

const extractBearerToken = (req) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice(7).trim();
  return token || null;
};

export const requireAuth = async (req, res, next) => {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new AppError('Authentication required. Please sign in to continue.', 401);
    }

    let payload;
    try {
      payload = verifyAuthToken(token);
    } catch {
      throw new AppError('Your session is invalid or has expired. Please sign in again.', 401);
    }

    const user = await User.findById(payload.sub).select(USER_FIELDS);
    if (!user) {
      throw new AppError('Account associated with this session no longer exists.', 401);
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

export const optionalAuth = async (req, res, next) => {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      req.user = null;
      return next();
    }
    const payload = verifyAuthToken(token);
    const user = await User.findById(payload.sub).select(USER_FIELDS);
    req.user = user || null;
  } catch {
    req.user = null;
  }
  next();
};

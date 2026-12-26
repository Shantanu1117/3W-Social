import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

const createLimiter = (windowMs, max, message) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => env.nodeEnv === 'test',
    message: {
      success: false,
      message
    }
  });

export const authRateLimiter = createLimiter(
  15 * 60 * 1000,
  30,
  'Too many authentication attempts. Please try again in a few minutes.'
);

export const writeRateLimiter = createLimiter(
  60 * 1000,
  40,
  'Too many requests. Please slow down and try again shortly.'
);

export const apiRateLimiter = createLimiter(
  60 * 1000,
  240,
  'Rate limit exceeded. Please try again shortly.'
);

import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const signAuthToken = (user) =>
  jwt.sign(
    {
      sub: String(user._id),
      username: user.username
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn
    }
  );

export const verifyAuthToken = (token) => jwt.verify(token, env.jwtSecret);

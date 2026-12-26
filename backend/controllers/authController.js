import { getCurrentUser, loginUser, registerUser } from '../services/authService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const signup = asyncHandler(async (req, res) => {
  const data = await registerUser({
    username: req.body.username,
    email: req.body.email,
    password: req.body.password
  });

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    ...data
  });
});

export const login = asyncHandler(async (req, res) => {
  const data = await loginUser({
    email: req.body.email,
    password: req.body.password
  });

  res.status(200).json({
    success: true,
    message: 'Signed in successfully.',
    ...data
  });
});

export const me = asyncHandler(async (req, res) => {
  const data = await getCurrentUser(req.user);

  res.status(200).json({
    success: true,
    ...data
  });
});

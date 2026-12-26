import { validationResult } from 'express-validator';
import { AppError } from '../utils/AppError.js';

export const validateRequest = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }
  const errors = result.array().map((item) => ({
    field: item.path,
    message: item.msg
  }));
  next(new AppError(errors[0].message, 400, errors));
};

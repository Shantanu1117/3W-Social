import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export const notFoundHandler = (req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'An unexpected server error occurred.';
  let details = err.details || null;

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Image file size must not exceed 5 MB.';
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'Unexpected upload field. Please attach the image under the field name "image".';
    } else {
      message = err.message;
    }
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path || 'identifier'}.`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    details = Object.values(err.errors || {}).map((item) => ({
      field: item.path,
      message: item.message
    }));
    message = details[0]?.message || 'Validation failed.';
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyPattern || err.keyValue || {})[0];
    if (duplicateField === 'email') {
      message = 'An account with this email address already exists.';
    } else if (duplicateField === 'username') {
      message = 'This username is already taken. Please choose another.';
    } else {
      message = 'A record with this value already exists.';
    }
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Malformed JSON payload.';
  }

  const response = {
    success: false,
    message
  };

  if (details) {
    response.errors = details;
  }

  if (env.nodeEnv !== 'production' && statusCode >= 500 && !err.isOperational && err.stack) {
    console.error(err.stack);
  }

  res.status(statusCode).json(response);
};

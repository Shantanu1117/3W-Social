import multer from 'multer';
import { AppError } from '../utils/AppError.js';

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_SIZE_BYTES = 25 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif'
]);

const ALLOWED_VIDEO_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime'
]);

const hasValidImageSignature = (buffer) => {
  if (!buffer || buffer.length < 12) return false;
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const isGif =
    buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x38;
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  return isJpeg || isPng || isGif || isWebp;
};

const isVideoMime = (mime) => ALLOWED_VIDEO_TYPES.has(mime);
const isImageMime = (mime) => ALLOWED_IMAGE_TYPES.has(mime);

const mediaUploader = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_VIDEO_SIZE_BYTES,
    files: 2
  },
  fileFilter: (req, file, cb) => {
    if (isImageMime(file.mimetype) || isVideoMime(file.mimetype)) {
      cb(null, true);
      return;
    }
    cb(new AppError('Only JPEG, PNG, WebP, GIF images and MP4, WebM, MOV videos are allowed.', 400));
  }
});

const validateUploadedFile = (file, allowVideo = true) => {
  if (!file) return null;
  if (file.size === 0) {
    return new AppError('Uploaded file is empty. Please choose a valid file.', 400);
  }
  if (isVideoMime(file.mimetype)) {
    if (!allowVideo) {
      return new AppError('Only image files are supported for this upload.', 400);
    }
    if (file.size > MAX_VIDEO_SIZE_BYTES) {
      return new AppError('Video file size must not exceed 25 MB.', 400);
    }
    return null;
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return new AppError('Image file size must not exceed 5 MB.', 400);
  }
  if (!hasValidImageSignature(file.buffer)) {
    return new AppError('Uploaded file does not match a valid image format.', 400);
  }
  return null;
};

export const uploadSingleImage = (req, res, next) => {
  const contentType = req.headers['content-type'] || '';
  if (!contentType.includes('multipart/form-data')) return next();
  mediaUploader.single('image')(req, res, (err) => {
    if (err) return next(err);
    const validationErr = validateUploadedFile(req.file, false);
    if (validationErr) return next(validationErr);
    next();
  });
};

export const uploadSingleMedia = (req, res, next) => {
  const contentType = req.headers['content-type'] || '';
  if (!contentType.includes('multipart/form-data')) return next();
  mediaUploader.single('image')(req, res, (err) => {
    if (err) return next(err);
    const validationErr = validateUploadedFile(req.file, true);
    if (validationErr) return next(validationErr);
    next();
  });
};

export const uploadProfileMedia = (req, res, next) => {
  const contentType = req.headers['content-type'] || '';
  if (!contentType.includes('multipart/form-data')) return next();
  mediaUploader.fields([
    { name: 'avatar', maxCount: 1 },
    { name: 'coverImage', maxCount: 1 }
  ])(req, res, (err) => {
    if (err) return next(err);
    const avatarFile = req.files?.avatar?.[0];
    const coverFile = req.files?.coverImage?.[0];
    const avatarErr = validateUploadedFile(avatarFile, false);
    if (avatarErr) return next(avatarErr);
    const coverErr = validateUploadedFile(coverFile, false);
    if (coverErr) return next(coverErr);
    next();
  });
};

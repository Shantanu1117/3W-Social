import { Readable } from 'stream';
import { getCloudinaryClient } from '../config/cloudinary.js';
import { AppError } from '../utils/AppError.js';

export const uploadMediaBuffer = async (file, folder = '3w-social/posts') => {
  const client = getCloudinaryClient();
  if (!client) {
    throw new AppError(
      'Media uploads require Cloudinary credentials on the server. Configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.',
      503
    );
  }

  const isVideo = Boolean(file.mimetype && file.mimetype.startsWith('video/'));
  const uploadOptions = {
    folder,
    resource_type: isVideo ? 'video' : 'image'
  };

  if (!isVideo) {
    uploadOptions.transformation = [
      {
        width: 1440,
        height: 1440,
        crop: 'limit',
        quality: 'auto',
        fetch_format: 'auto'
      }
    ];
  }

  return new Promise((resolve, reject) => {
    const uploadStream = client.uploader.upload_stream(uploadOptions, (error, result) => {
      if (error || !result?.secure_url) {
        if (error?.http_code === 401) {
          reject(
            new AppError(
              'Cloudinary authentication failed. Please verify CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env.',
              502
            )
          );
          return;
        }
        if (error?.http_code === 403) {
          reject(
            new AppError(
              'Cloudinary rejected the upload due to missing upload/create permissions on the configured API key.',
              502
            )
          );
          return;
        }
        reject(new AppError('Failed to upload media to Cloudinary. Please try again.', 502));
        return;
      }
      resolve({
        imageUrl: result.secure_url,
        imagePublicId: result.public_id || '',
        mediaType: isVideo ? 'video' : 'image'
      });
    });

    Readable.from(file.buffer).pipe(uploadStream);
  });
};

export const uploadImageBuffer = (file, folder = '3w-social/posts') => uploadMediaBuffer(file, folder);

export const deleteImageByPublicId = async (publicId, resourceType = 'image') => {
  if (!publicId) return;
  const client = getCloudinaryClient();
  if (!client) return;
  try {
    await client.uploader.destroy(publicId, { resource_type: resourceType });
  } catch {
    return;
  }
};

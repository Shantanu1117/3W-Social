import { v2 as cloudinary } from 'cloudinary';
import { env, isCloudinaryConfigured } from './env.js';

let initialized = false;

export const getCloudinaryClient = () => {
  if (!isCloudinaryConfigured()) {
    return null;
  }
  if (!initialized) {
    cloudinary.config({
      cloud_name: env.cloudinaryCloudName,
      api_key: env.cloudinaryApiKey,
      api_secret: env.cloudinaryApiSecret,
      secure: true
    });
    initialized = true;
  }
  return cloudinary;
};

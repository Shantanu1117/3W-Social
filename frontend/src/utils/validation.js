export const MAX_POST_TEXT_LENGTH = 2000;
export const MAX_COMMENT_LENGTH = 500;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export const validateSignupForm = ({ username, email, password }) => {
  const errors = {};
  const trimmedUser = username.trim();
  const trimmedEmail = email.trim();

  if (!trimmedUser) {
    errors.username = 'Username is required.';
  } else if (trimmedUser.length < 3 || trimmedUser.length > 30) {
    errors.username = 'Username must be between 3 and 30 characters.';
  } else if (!/^[a-zA-Z0-9_.-]+$/.test(trimmedUser)) {
    errors.username = 'Use letters, numbers, underscores, dots, or hyphens only.';
  }

  if (!trimmedEmail) {
    errors.email = 'Email is required.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  return errors;
};

export const validateLoginForm = ({ email, password }) => {
  const errors = {};
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    errors.email = 'Email is required.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  }

  return errors;
};

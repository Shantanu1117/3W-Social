import { api } from './api';

export const fetchUserProfileRequest = async (identifier) => {
  const { data } = await api.get(`/users/${encodeURIComponent(identifier)}`);
  return data;
};

export const fetchMyFullProfileRequest = async () => {
  const { data } = await api.get('/users/me');
  return data;
};

export const updateProfileRequest = async ({
  displayName,
  bio,
  location,
  website,
  privacy,
  avatarFile = null,
  coverFile = null
}) => {
  const formData = new FormData();
  if (displayName !== undefined) formData.append('displayName', displayName);
  if (bio !== undefined) formData.append('bio', bio);
  if (location !== undefined) formData.append('location', location);
  if (website !== undefined) formData.append('website', website);
  if (privacy !== undefined) formData.append('privacy', JSON.stringify(privacy));
  if (avatarFile) formData.append('avatar', avatarFile);
  if (coverFile) formData.append('coverImage', coverFile);
  const hasFile = Boolean(avatarFile || coverFile);
  const { data } = await api.patch('/users/me', formData, hasFile ? { timeout: 60000 } : undefined);
  return data;
};

export const updatePasswordRequest = async (payload) => {
  const { data } = await api.patch('/users/me/password', payload);
  return data;
};

export const fetchSuggestionsRequest = async (limit = 5) => {
  const { data } = await api.get('/users/suggestions', { params: { limit } });
  return data;
};

export const toggleFollowRequest = async (userId) => {
  const { data } = await api.post(`/users/${userId}/follow`);
  return data;
};

export const fetchFollowersRequest = async (userId) => {
  const { data } = await api.get(`/users/${userId}/followers`);
  return data;
};

export const fetchFollowingRequest = async (userId) => {
  const { data } = await api.get(`/users/${userId}/following`);
  return data;
};

export const fetchBookmarksRequest = async () => {
  const { data } = await api.get('/users/me/bookmarks');
  return data;
};

export const searchAllRequest = async (q) => {
  const { data } = await api.get('/search', { params: { q } });
  return data;
};

export const searchUsersRequest = async (q = '') => {
  const { data } = await api.get('/users/search', { params: { q } });
  return data;
};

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
  const { data } = await api.patch('/users/me', formData);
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

export const fetchStoriesRequest = async () => {
  const { data } = await api.get('/stories');
  return data;
};

export const createStoryRequest = async ({ file = null, mediaUrl = '', caption = '' }) => {
  if (file) {
    const fd = new FormData();
    fd.append('image', file);
    if (caption.trim()) fd.append('caption', caption.trim());
    const { data } = await api.post('/stories', fd);
    return data;
  }
  const { data } = await api.post('/stories', { mediaUrl: mediaUrl.trim(), caption: caption.trim() });
  return data;
};

export const markStoryViewedRequest = async (storyId) => {
  const { data } = await api.post(`/stories/${storyId}/view`);
  return data;
};

export const deleteStoryRequest = async (storyId) => {
  const { data } = await api.delete(`/stories/${storyId}`);
  return data;
};

export const fetchNotificationsRequest = async () => {
  const { data } = await api.get('/notifications');
  return data;
};

export const markAllNotificationsReadRequest = async () => {
  const { data } = await api.patch('/notifications/read-all');
  return data;
};

export const markNotificationReadRequest = async (id) => {
  const { data } = await api.patch(`/notifications/${id}/read`);
  return data;
};

export const fetchConversationsRequest = async () => {
  const { data } = await api.get('/messages/conversations');
  return data;
};

export const createConversationRequest = async (recipientId) => {
  const { data } = await api.post('/messages/conversations', { recipientId });
  return data;
};

export const fetchMessagesRequest = async (conversationId) => {
  const { data } = await api.get(`/messages/conversations/${conversationId}`);
  return data;
};

export const sendMessageRequest = async (conversationId, { text = '', file = null }) => {
  if (file) {
    const fd = new FormData();
    if (text.trim()) fd.append('text', text.trim());
    fd.append('image', file);
    const { data } = await api.post(`/messages/conversations/${conversationId}`, fd);
    return data;
  }
  const { data } = await api.post(`/messages/conversations/${conversationId}`, {
    text: text.trim()
  });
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

export const submitReportRequest = async (payload) => {
  const { data } = await api.post('/reports', payload);
  return data;
};

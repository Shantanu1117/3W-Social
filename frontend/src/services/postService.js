import { api } from './api';

export const fetchPostsRequest = async ({
  page = 1,
  limit = 10,
  author = '',
  search = '',
  hashtag = '',
  feed = 'latest',
  mediaOnly = false
} = {}) => {
  const params = { page, limit, feed };
  if (author) params.author = author;
  if (search.trim()) params.search = search.trim();
  if (hashtag) params.hashtag = hashtag;
  if (mediaOnly) params.mediaOnly = true;
  const { data } = await api.get('/posts', { params });
  return data;
};

export const fetchTrendingHashtagsRequest = async (limit = 6) => {
  const { data } = await api.get('/posts/trending/hashtags', { params: { limit } });
  return data;
};

export const fetchPostByIdRequest = async (postId) => {
  const { data } = await api.get(`/posts/${postId}`);
  return data;
};

export const createPostRequest = async ({
  text = '',
  imageUrl = '',
  linkUrl = '',
  feeling = '',
  poll = null,
  file = null,
  onUploadProgress = null
}) => {
  if (file) {
    const formData = new FormData();
    if (text.trim()) formData.append('text', text.trim());
    if (linkUrl.trim()) formData.append('linkUrl', linkUrl.trim());
    if (feeling.trim()) formData.append('feeling', feeling.trim());
    if (poll) formData.append('poll', JSON.stringify(poll));
    formData.append('image', file);
    const { data } = await api.post('/posts', formData, {
      timeout: 90000,
      onUploadProgress: (progressEvent) => {
        if (typeof onUploadProgress === 'function' && progressEvent.total) {
          const percent = Math.min(100, Math.round((progressEvent.loaded * 100) / progressEvent.total));
          onUploadProgress(percent);
        }
      }
    });
    return data;
  }

  const payload = {};
  if (text.trim()) payload.text = text.trim();
  if (imageUrl.trim()) payload.imageUrl = imageUrl.trim();
  if (linkUrl.trim()) payload.linkUrl = linkUrl.trim();
  if (feeling.trim()) payload.feeling = feeling.trim();
  if (poll) payload.poll = poll;
  const { data } = await api.post('/posts', payload);
  return data;
};

export const updatePostRequest = async (postId, payload) => {
  const { data } = await api.patch(`/posts/${postId}`, payload);
  return data;
};

export const deletePostRequest = async (postId) => {
  const { data } = await api.delete(`/posts/${postId}`);
  return data;
};

export const toggleLikeRequest = async (postId) => {
  const { data } = await api.post(`/posts/${postId}/like`);
  return data;
};

export const toggleBookmarkRequest = async (postId) => {
  const { data } = await api.post(`/posts/${postId}/bookmark`);
  return data;
};

export const sharePostRequest = async (postId) => {
  const { data } = await api.post(`/posts/${postId}/share`);
  return data;
};

export const votePollRequest = async (postId, optionId) => {
  const { data } = await api.post(`/posts/${postId}/poll/vote`, { optionId });
  return data;
};

export const addCommentRequest = async (postId, text) => {
  const { data } = await api.post(`/posts/${postId}/comments`, { text: text.trim() });
  return data;
};

export const addReplyRequest = async (postId, commentId, text) => {
  const { data } = await api.post(`/posts/${postId}/comments/${commentId}/replies`, {
    text: text.trim()
  });
  return data;
};

export const deleteCommentRequest = async (postId, commentId) => {
  const { data } = await api.delete(`/posts/${postId}/comments/${commentId}`);
  return data;
};

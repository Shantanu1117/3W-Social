import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../services/api';
import {
  addCommentRequest,
  addReplyRequest,
  deleteCommentRequest,
  deletePostRequest,
  fetchPostsRequest,
  sharePostRequest,
  toggleBookmarkRequest,
  toggleLikeRequest,
  updatePostRequest,
  votePollRequest
} from '../services/postService';

const PAGE_SIZE = 10;

export const useFeed = ({
  feed = 'latest',
  author = '',
  searchQuery = '',
  hashtag = '',
  mediaOnly = false,
  enabled = true
} = {}) => {
  const { user, isAuthenticated, patchUser } = useAuth();
  const { showToast } = useToast();
  const [posts, setPosts] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
    hasMore: false
  });
  const [loading, setLoading] = useState(Boolean(enabled));
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const loadFeed = useCallback(
    async ({ page = 1, append = false } = {}) => {
      if (!enabled) {
        setLoading(false);
        return;
      }
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError('');

      try {
        const data = await fetchPostsRequest({
          page,
          limit: PAGE_SIZE,
          author,
          search: searchQuery,
          hashtag,
          feed,
          mediaOnly
        });

        setPosts((prev) => {
          if (!append) return data.posts;
          const seen = new Set(prev.map((item) => item.id));
          const merged = [...prev];
          for (const item of data.posts) {
            if (!seen.has(item.id)) merged.push(item);
          }
          return merged;
        });
        setPagination(data.pagination);
      } catch (err) {
        const message = extractApiError(err, 'Could not load posts.');
        setError(message);
        if (append) showToast(message, 'error');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [enabled, author, searchQuery, hashtag, feed, mediaOnly, showToast]
  );

  useEffect(() => {
    if (!enabled) {
      setPosts([]);
      setLoading(false);
      return;
    }
    loadFeed({ page: 1, append: false });
  }, [enabled, loadFeed, user?.id]);

  const loadMore = useCallback(() => {
    if (!pagination.hasMore || loadingMore) return;
    loadFeed({ page: pagination.page + 1, append: true });
  }, [pagination.hasMore, pagination.page, loadingMore, loadFeed]);

  const prependPost = useCallback(
    (newPost) => {
      setPosts((prev) => [newPost, ...prev.filter((item) => item.id !== newPost.id)]);
      setPagination((prev) => ({ ...prev, total: prev.total + 1 }));
      if (user) {
        patchUser({ postsCount: (user.postsCount || 0) + 1 });
      }
    },
    [user, patchUser]
  );

  const replacePost = useCallback((updated) => {
    setPosts((prev) => prev.map((post) => (post.id === updated.id ? updated : post)));
  }, []);

  const handleToggleLike = useCallback(
    async (postId) => {
      if (!isAuthenticated || !user) {
        showToast('Sign in to like posts.', 'info');
        return;
      }

      let snapshot = null;
      setPosts((prev) =>
        prev.map((post) => {
          if (post.id !== postId) return post;
          snapshot = post;
          const nextLiked = !post.likedByMe;
          const nextLikes = nextLiked
            ? [...post.likes, { userId: user.id, username: user.username, likedAt: new Date().toISOString() }]
            : post.likes.filter((like) => like.userId !== user.id);
          return { ...post, likedByMe: nextLiked, likesCount: nextLikes.length, likes: nextLikes };
        })
      );

      try {
        const data = await toggleLikeRequest(postId);
        replacePost(data.post);
      } catch (err) {
        if (snapshot) replacePost(snapshot);
        showToast(extractApiError(err, 'Could not update like.'), 'error');
      }
    },
    [isAuthenticated, user, replacePost, showToast]
  );

  const handleToggleBookmark = useCallback(
    async (postId) => {
      if (!isAuthenticated) {
        showToast('Sign in to save posts.', 'info');
        return;
      }
      let snapshot = null;
      setPosts((prev) =>
        prev.map((post) => {
          if (post.id !== postId) return post;
          snapshot = post;
          return { ...post, bookmarkedByMe: !post.bookmarkedByMe };
        })
      );
      try {
        const data = await toggleBookmarkRequest(postId);
        setPosts((prev) =>
          prev.map((post) => (post.id === postId ? { ...post, bookmarkedByMe: data.bookmarked } : post))
        );
        patchUser({ bookmarksCount: data.bookmarksCount });
        showToast(data.bookmarked ? 'Saved to bookmarks.' : 'Removed from bookmarks.', 'success', 2000);
      } catch (err) {
        if (snapshot) replacePost(snapshot);
        showToast(extractApiError(err, 'Could not update bookmark.'), 'error');
      }
    },
    [isAuthenticated, patchUser, replacePost, showToast]
  );

  const handleShare = useCallback(
    async (postId) => {
      const shareUrl = `${window.location.origin}/posts/${postId}`;
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Post link copied to clipboard.', 'success', 2200);
        const data = await sharePostRequest(postId);
        setPosts((prev) =>
          prev.map((post) => (post.id === postId ? { ...post, sharesCount: data.sharesCount } : post))
        );
      } catch {
        showToast('Could not copy link automatically.', 'error', 2200);
      }
    },
    [showToast]
  );

  const handleVotePoll = useCallback(
    async (postId, optionId) => {
      if (!isAuthenticated) {
        showToast('Sign in to vote in polls.', 'info');
        return;
      }
      try {
        const data = await votePollRequest(postId, optionId);
        replacePost(data.post);
      } catch (err) {
        showToast(extractApiError(err, 'Could not submit vote.'), 'error');
      }
    },
    [isAuthenticated, replacePost, showToast]
  );

  const handleAddComment = useCallback(
    async (postId, text) => {
      if (!isAuthenticated || !user) {
        showToast('Sign in to post a comment.', 'info');
        return false;
      }
      const trimmed = text.trim();
      if (!trimmed) return false;
      try {
        const data = await addCommentRequest(postId, trimmed);
        replacePost(data.post);
        showToast('Comment added.', 'success', 2000);
        return true;
      } catch (err) {
        showToast(extractApiError(err, 'Could not add comment.'), 'error');
        return false;
      }
    },
    [isAuthenticated, user, replacePost, showToast]
  );

  const handleDeleteComment = useCallback(
    async (postId, commentId) => {
      try {
        const data = await deleteCommentRequest(postId, commentId);
        replacePost(data.post);
        showToast('Comment deleted.', 'success', 2000);
        return true;
      } catch (err) {
        showToast(extractApiError(err, 'Could not delete comment.'), 'error');
        return false;
      }
    },
    [replacePost, showToast]
  );

  const handleAddReply = useCallback(
    async (postId, commentId, text) => {
      if (!isAuthenticated || !user) {
        showToast('Sign in to reply.', 'info');
        return false;
      }
      const trimmed = text.trim();
      if (!trimmed) return false;
      try {
        const data = await addReplyRequest(postId, commentId, trimmed);
        replacePost(data.post);
        showToast('Reply added.', 'success', 2000);
        return true;
      } catch (err) {
        showToast(extractApiError(err, 'Could not add reply.'), 'error');
        return false;
      }
    },
    [isAuthenticated, user, replacePost, showToast]
  );

  const handleEditPost = useCallback(
    async (postId, payload) => {
      try {
        const data = await updatePostRequest(postId, payload);
        replacePost(data.post);
        showToast('Post updated.', 'success', 2200);
        return true;
      } catch (err) {
        showToast(extractApiError(err, 'Could not update post.'), 'error');
        return false;
      }
    },
    [replacePost, showToast]
  );

  const handleDeletePost = useCallback(
    async (postId) => {
      try {
        await deletePostRequest(postId);
        setPosts((prev) => prev.filter((post) => post.id !== postId));
        setPagination((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
        if (user) {
          patchUser({ postsCount: Math.max(0, (user.postsCount || 1) - 1) });
        }
        showToast('Post deleted.', 'success', 2400);
        return true;
      } catch (err) {
        showToast(extractApiError(err, 'Could not delete post.'), 'error');
        return false;
      }
    },
    [user, patchUser, showToast]
  );

  return {
    posts,
    pagination,
    loading,
    loadingMore,
    error,
    refresh: () => loadFeed({ page: 1, append: false }),
    loadMore,
    prependPost,
    replacePost,
    handleToggleLike,
    handleToggleBookmark,
    handleShare,
    handleVotePoll,
    handleAddComment,
    handleDeleteComment,
    handleAddReply,
    handleEditPost,
    handleDeletePost
  };
};

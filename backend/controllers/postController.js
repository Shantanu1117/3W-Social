import {
  addCommentReply,
  addPostComment,
  createPost,
  deletePost,
  deletePostComment,
  getPostById,
  getPostComments,
  getTrendingHashtags,
  incrementShareCount,
  listPosts,
  togglePostBookmark,
  togglePostLike,
  updatePost,
  voteInPoll
} from '../services/postService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getFeed = asyncHandler(async (req, res) => {
  const data = await listPosts(
    {
      page: req.query.page,
      limit: req.query.limit,
      author: req.query.author || null,
      search: req.query.search || '',
      hashtag: req.query.hashtag || '',
      feed: req.query.feed || 'latest',
      mediaOnly: req.query.mediaOnly === 'true'
    },
    req.user || null
  );

  res.status(200).json({ success: true, ...data });
});

export const getTrendingTags = asyncHandler(async (req, res) => {
  const data = await getTrendingHashtags(req.query.limit || 8);
  res.status(200).json({ success: true, ...data });
});

export const getSinglePost = asyncHandler(async (req, res) => {
  const data = await getPostById(req.params.id, req.user || null);
  res.status(200).json({ success: true, ...data });
});

export const publishPost = asyncHandler(async (req, res) => {
  const data = await createPost({
    user: req.user,
    text: req.body.text || '',
    imageUrl: req.body.imageUrl || '',
    linkUrl: req.body.linkUrl || '',
    feeling: req.body.feeling || '',
    visibility: req.body.visibility || 'public',
    poll: req.body.poll || null,
    file: req.file || null
  });

  res.status(201).json({
    success: true,
    message: 'Post published successfully.',
    ...data
  });
});

export const editPost = asyncHandler(async (req, res) => {
  const data = await updatePost(req.params.id, req.user, {
    text: req.body.text,
    feeling: req.body.feeling,
    linkUrl: req.body.linkUrl
  });
  res.status(200).json({
    success: true,
    message: 'Post updated successfully.',
    ...data
  });
});

export const removePost = asyncHandler(async (req, res) => {
  const data = await deletePost(req.params.id, req.user._id);
  res.status(200).json({
    success: true,
    message: 'Post deleted successfully.',
    ...data
  });
});

export const likePost = asyncHandler(async (req, res) => {
  const data = await togglePostLike(req.params.id, req.user);
  res.status(200).json({
    success: true,
    message: data.liked ? 'Post liked.' : 'Post unliked.',
    ...data
  });
});

export const bookmarkPost = asyncHandler(async (req, res) => {
  const data = await togglePostBookmark(req.params.id, req.user);
  res.status(200).json({
    success: true,
    message: data.bookmarked ? 'Saved to bookmarks.' : 'Removed from bookmarks.',
    ...data
  });
});

export const sharePost = asyncHandler(async (req, res) => {
  const data = await incrementShareCount(req.params.id);
  res.status(200).json({ success: true, ...data });
});

export const pollVote = asyncHandler(async (req, res) => {
  const data = await voteInPoll(req.params.id, req.body.optionId, req.user);
  res.status(200).json({ success: true, ...data });
});

export const commentOnPost = asyncHandler(async (req, res) => {
  const data = await addPostComment(req.params.id, req.user, req.body.text);
  res.status(201).json({
    success: true,
    message: 'Comment posted.',
    ...data
  });
});

export const replyToComment = asyncHandler(async (req, res) => {
  const data = await addCommentReply(req.params.id, req.params.commentId, req.user, req.body.text);
  res.status(201).json({
    success: true,
    message: 'Reply posted.',
    ...data
  });
});

export const removeComment = asyncHandler(async (req, res) => {
  const data = await deletePostComment(req.params.id, req.params.commentId, req.user);
  res.status(200).json({
    success: true,
    message: 'Comment deleted.',
    ...data
  });
});

export const listComments = asyncHandler(async (req, res) => {
  const data = await getPostComments(req.params.id);
  res.status(200).json({ success: true, ...data });
});

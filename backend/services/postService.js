import { Post } from '../models/Post.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { serializeComment, serializePost, serializeReply } from '../utils/serializers.js';
import { deleteImageByPublicId, uploadMediaBuffer } from './mediaService.js';
import { createNotification } from './notificationService.js';

const AUTHOR_SELECT = 'username displayName avatar privacy followers';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildVisibilityFilter = async (viewer = null) => {
  const privateUsers = await User.find({ 'privacy.profileVisibility': 'followers' })
    .select('_id followers')
    .lean();

  if (!viewer) {
    const blockedAuthorIds = privateUsers.map((u) => u._id);
    return {
      visibility: { $ne: 'followers' },
      ...(blockedAuthorIds.length > 0 ? { author: { $nin: blockedAuthorIds } } : {})
    };
  }

  const viewerId = String(viewer._id);
  const blockedAuthorIds = privateUsers
    .filter(
      (u) =>
        String(u._id) !== viewerId &&
        !(u.followers || []).some((f) => String(f) === viewerId)
    )
    .map((u) => u._id);

  const allowedFollowingIds = [...(viewer.following || []), viewer._id];
  const conditions = [
    {
      $or: [
        { visibility: { $ne: 'followers' } },
        { author: { $in: allowedFollowingIds } }
      ]
    }
  ];

  if (blockedAuthorIds.length > 0) {
    conditions.push({ author: { $nin: blockedAuthorIds } });
  }

  return { $and: conditions };
};

const canViewerReadPost = (post, viewer = null) => {
  const authorDoc = post.author && typeof post.author === 'object' ? post.author : null;
  const authorId = authorDoc?._id ? String(authorDoc._id) : String(post.author);
  const viewerId = viewer ? String(viewer._id || viewer) : null;
  if (viewerId && authorId === viewerId) return true;

  const isFollower = Boolean(
    viewerId &&
      authorDoc &&
      Array.isArray(authorDoc.followers) &&
      authorDoc.followers.some((f) => String(f) === viewerId)
  );

  if (authorDoc?.privacy?.profileVisibility === 'followers' && !isFollower) {
    return false;
  }
  if (post.visibility === 'followers' && !isFollower) {
    return false;
  }
  return true;
};

export const extractHashtags = (text = '') => {
  if (!text) return [];
  const matches = text.match(/#([a-zA-Z0-9_]{2,40})/g) || [];
  return [...new Set(matches.map((tag) => tag.slice(1).toLowerCase()))].slice(0, 12);
};

const parsePollInput = (rawPoll) => {
  if (!rawPoll) return null;
  let parsed = rawPoll;
  if (typeof rawPoll === 'string') {
    try {
      parsed = JSON.parse(rawPoll);
    } catch {
      throw new AppError('Invalid poll format.', 400);
    }
  }
  if (!parsed || typeof parsed !== 'object') return null;
  const question = typeof parsed.question === 'string' ? parsed.question.trim().slice(0, 200) : '';
  const options = Array.isArray(parsed.options)
    ? parsed.options
        .map((item) => (typeof item === 'string' ? item.trim() : String(item?.text || '').trim()))
        .filter(Boolean)
        .slice(0, 6)
    : [];
  if (options.length < 2) {
    throw new AppError('A poll requires at least 2 options.', 400);
  }
  return {
    question,
    options: options.map((text) => ({ text: text.slice(0, 80), votes: [] })),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  };
};

export const listPosts = async (
  { page = 1, limit = 10, author = null, search = '', hashtag = '', feed = 'latest', mediaOnly = false },
  viewer = null
) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 10));
  const skip = (safePage - 1) * safeLimit;
  const viewerId = viewer?._id || null;

  const visibilityFilter = await buildVisibilityFilter(viewer);
  const filter = { ...visibilityFilter };
  const andConditions = Array.isArray(filter.$and) ? [...filter.$and] : [];
  delete filter.$and;

  if (author) {
    andConditions.push({ author });
  } else if (feed === 'following') {
    if (!viewer) {
      return {
        posts: [],
        pagination: { page: safePage, limit: safeLimit, total: 0, totalPages: 1, hasMore: false }
      };
    }
    const ids = [...(viewer.following || []), viewer._id];
    andConditions.push({ author: { $in: ids } });
  }

  if (search && search.trim()) {
    const safe = escapeRegex(search.trim());
    andConditions.push({
      $or: [
        { text: { $regex: safe, $options: 'i' } },
        { hashtags: { $regex: safe.replace(/^#/, ''), $options: 'i' } },
        { 'poll.question': { $regex: safe, $options: 'i' } }
      ]
    });
  }

  if (hashtag && hashtag.trim()) {
    andConditions.push({ hashtags: hashtag.trim().replace(/^#/, '').toLowerCase() });
  }

  if (mediaOnly === true || mediaOnly === 'true') {
    andConditions.push({ imageUrl: { $ne: '' } });
  }

  const finalFilter = andConditions.length > 0 ? { ...filter, $and: andConditions } : filter;

  if (feed === 'trending') {
    const [rawPosts, total] = await Promise.all([
      Post.aggregate([
        { $match: finalFilter },
        {
          $addFields: {
            engagementScore: {
              $add: [
                { $multiply: [{ $size: { $ifNull: ['$likes', []] } }, 2] },
                { $multiply: [{ $size: { $ifNull: ['$comments', []] } }, 3] },
                { $ifNull: ['$sharesCount', 0] }
              ]
            }
          }
        },
        { $sort: { engagementScore: -1, createdAt: -1 } },
        { $skip: skip },
        { $limit: safeLimit }
      ]),
      Post.countDocuments(finalFilter)
    ]);

    const populated = await Post.populate(rawPosts, { path: 'author', select: AUTHOR_SELECT });
    const totalPages = Math.max(1, Math.ceil(total / safeLimit));
    return {
      posts: populated.map((post) => serializePost(post, viewer)),
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages,
        hasMore: skip + populated.length < total
      }
    };
  }

  const [posts, total] = await Promise.all([
    Post.find(finalFilter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate('author', AUTHOR_SELECT)
      .lean(),
    Post.countDocuments(finalFilter)
  ]);

  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  return {
    posts: posts.map((post) => serializePost(post, viewer)),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
      hasMore: skip + posts.length < total
    }
  };
};

export const getPostById = async (postId, viewer = null) => {
  const post = await Post.findById(postId).populate('author', AUTHOR_SELECT).lean();
  if (!post) {
    throw new AppError('Post not found.', 404);
  }
  if (!canViewerReadPost(post, viewer)) {
    throw new AppError('This post is only visible to followers.', 403);
  }
  return { post: serializePost(post, viewer) };
};

export const createPost = async ({
  user,
  text = '',
  imageUrl = '',
  linkUrl = '',
  feeling = '',
  visibility = 'public',
  poll = null,
  file = null
}) => {
  const cleanedText = typeof text === 'string' ? text.trim() : '';
  const cleanedLink = typeof linkUrl === 'string' ? linkUrl.trim() : '';
  const cleanedFeeling = typeof feeling === 'string' ? feeling.trim() : '';
  const parsedPoll = parsePollInput(poll);
  let resolvedImageUrl = typeof imageUrl === 'string' ? imageUrl.trim() : '';
  let resolvedPublicId = '';
  let resolvedMediaType = resolvedImageUrl ? 'image' : '';

  if (!cleanedText && !resolvedImageUrl && !cleanedLink && !parsedPoll && !file) {
    throw new AppError('Please add text, media, a link, or a poll before publishing.', 400);
  }

  if (file) {
    const uploaded = await uploadMediaBuffer(file, '3w-social/posts');
    resolvedImageUrl = uploaded.imageUrl;
    resolvedPublicId = uploaded.imagePublicId;
    resolvedMediaType = uploaded.mediaType;
  }

  const hashtags = extractHashtags(`${cleanedText} ${parsedPoll?.question || ''}`);

  try {
    const post = await Post.create({
      author: user._id,
      text: cleanedText,
      imageUrl: resolvedImageUrl,
      imagePublicId: resolvedPublicId,
      mediaType: resolvedMediaType,
      linkUrl: cleanedLink,
      feeling: cleanedFeeling,
      hashtags,
      poll: parsedPoll,
      visibility: visibility === 'followers' ? 'followers' : 'public'
    });

    await post.populate('author', AUTHOR_SELECT);

    return {
      post: serializePost(post, user)
    };
  } catch (error) {
    if (resolvedPublicId) {
      await deleteImageByPublicId(resolvedPublicId, resolvedMediaType === 'video' ? 'video' : 'image');
    }
    throw error;
  }
};

export const updatePost = async (postId, user, { text, feeling, linkUrl }) => {
  const post = await Post.findById(postId);
  if (!post) {
    throw new AppError('Post not found.', 404);
  }
  if (String(post.author) !== String(user._id)) {
    throw new AppError('You are not authorized to edit this post.', 403);
  }

  if (typeof text === 'string') {
    post.text = text.trim();
  }
  if (typeof feeling === 'string') {
    post.feeling = feeling.trim();
  }
  if (typeof linkUrl === 'string') {
    post.linkUrl = linkUrl.trim();
  }

  if (!post.text && !post.imageUrl && !post.linkUrl && !post.poll) {
    throw new AppError('A post must contain text, media, a link, or a poll.', 400);
  }

  post.hashtags = extractHashtags(`${post.text} ${post.poll?.question || ''}`);
  await post.save();
  await post.populate('author', AUTHOR_SELECT);

  return { post: serializePost(post, user) };
};

export const deletePost = async (postId, userId) => {
  const post = await Post.findById(postId);
  if (!post) {
    throw new AppError('Post not found.', 404);
  }

  if (String(post.author) !== String(userId)) {
    throw new AppError('You are not authorized to delete this post.', 403);
  }

  const publicId = post.imagePublicId;
  const resourceType = post.mediaType === 'video' ? 'video' : 'image';
  await post.deleteOne();
  await deleteImageByPublicId(publicId, resourceType);
  await User.updateMany({ bookmarks: postId }, { $pull: { bookmarks: postId } });

  return { id: String(postId) };
};

export const togglePostLike = async (postId, user) => {
  const userId = user._id;

  const likedPost = await Post.findOneAndUpdate(
    { _id: postId, 'likes.user': { $ne: userId } },
    {
      $push: {
        likes: {
          user: userId,
          username: user.username,
          likedAt: new Date()
        }
      }
    },
    { returnDocument: 'after' }
  ).populate('author', AUTHOR_SELECT);

  if (likedPost) {
    await createNotification({
      recipient: likedPost.author?._id || likedPost.author,
      actor: userId,
      type: 'like',
      post: likedPost._id,
      message: `${user.displayName || user.username} liked your post.`
    });
    return {
      post: serializePost(likedPost, user),
      liked: true,
      likesCount: likedPost.likes.length
    };
  }

  const unlikedPost = await Post.findOneAndUpdate(
    { _id: postId, 'likes.user': userId },
    { $pull: { likes: { user: userId } } },
    { returnDocument: 'after' }
  ).populate('author', AUTHOR_SELECT);

  if (!unlikedPost) {
    throw new AppError('Post not found.', 404);
  }

  return {
    post: serializePost(unlikedPost, user),
    liked: false,
    likesCount: unlikedPost.likes.length
  };
};

export const addPostComment = async (postId, user, text) => {
  const cleanedText = typeof text === 'string' ? text.trim() : '';
  if (!cleanedText) {
    throw new AppError('Comment cannot be empty.', 400);
  }

  const updatedPost = await Post.findByIdAndUpdate(
    postId,
    {
      $push: {
        comments: {
          user: user._id,
          username: user.username,
          displayName: user.displayName || user.username,
          avatar: user.avatar || '',
          text: cleanedText,
          createdAt: new Date()
        }
      }
    },
    { returnDocument: 'after' }
  ).populate('author', AUTHOR_SELECT);

  if (!updatedPost) {
    throw new AppError('Post not found.', 404);
  }

  const newestComment = updatedPost.comments[updatedPost.comments.length - 1];
  await createNotification({
    recipient: updatedPost.author?._id || updatedPost.author,
    actor: user._id,
    type: 'comment',
    post: updatedPost._id,
    message: `${user.displayName || user.username} commented on your post: "${cleanedText.slice(0, 60)}"`
  });

  const serialized = serializePost(updatedPost, user);
  return {
    post: serialized,
    comment: serializeComment(newestComment),
    commentsCount: serialized.commentsCount
  };
};

export const addCommentReply = async (postId, commentId, user, text) => {
  const cleanedText = typeof text === 'string' ? text.trim() : '';
  if (!cleanedText) {
    throw new AppError('Reply cannot be empty.', 400);
  }

  const post = await Post.findById(postId).populate('author', AUTHOR_SELECT);
  if (!post) {
    throw new AppError('Post not found.', 404);
  }

  const targetComment = post.comments.id(commentId);
  if (!targetComment) {
    throw new AppError('Comment not found.', 404);
  }

  targetComment.replies.push({
    user: user._id,
    username: user.username,
    displayName: user.displayName || user.username,
    avatar: user.avatar || '',
    text: cleanedText,
    createdAt: new Date()
  });

  await post.save();
  const newestReply = targetComment.replies[targetComment.replies.length - 1];

  await createNotification({
    recipient: targetComment.user,
    actor: user._id,
    type: 'reply',
    post: post._id,
    message: `${user.displayName || user.username} replied to your comment.`
  });

  const serialized = serializePost(post, user);
  return {
    post: serialized,
    reply: serializeReply(newestReply),
    commentsCount: serialized.commentsCount
  };
};

export const togglePostBookmark = async (postId, user) => {
  const exists = await Post.exists({ _id: postId });
  if (!exists) {
    throw new AppError('Post not found.', 404);
  }

  const alreadyBookmarked = (user.bookmarks || []).some((id) => String(id) === String(postId));
  const updatedUser = await User.findByIdAndUpdate(
    user._id,
    alreadyBookmarked
      ? { $pull: { bookmarks: postId } }
      : { $addToSet: { bookmarks: postId } },
    { returnDocument: 'after' }
  ).select('bookmarks');

  return {
    postId: String(postId),
    bookmarked: !alreadyBookmarked,
    bookmarksCount: updatedUser.bookmarks.length
  };
};

export const voteInPoll = async (postId, optionId, user) => {
  const post = await Post.findById(postId).populate('author', AUTHOR_SELECT);
  if (!post || !post.poll) {
    throw new AppError('Poll not found.', 404);
  }
  const targetOption = post.poll.options.id(optionId);
  if (!targetOption) {
    throw new AppError('Poll option not found.', 404);
  }

  const userIdStr = String(user._id);
  for (const opt of post.poll.options) {
    opt.votes = opt.votes.filter((id) => String(id) !== userIdStr);
  }
  targetOption.votes.push(user._id);
  post.markModified('poll');
  await post.save();

  return { post: serializePost(post, user) };
};

export const incrementShareCount = async (postId) => {
  const post = await Post.findByIdAndUpdate(
    postId,
    { $inc: { sharesCount: 1 } },
    { returnDocument: 'after' }
  ).select('sharesCount');
  if (!post) {
    throw new AppError('Post not found.', 404);
  }
  return { sharesCount: post.sharesCount };
};

export const getPostComments = async (postId) => {
  const post = await Post.findById(postId).select('comments').lean();
  if (!post) {
    throw new AppError('Post not found.', 404);
  }

  const sortedComments = [...(post.comments || [])].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  return {
    comments: sortedComments.map(serializeComment),
    commentsCount: sortedComments.length
  };
};

export const deletePostComment = async (postId, commentId, user) => {
  const post = await Post.findById(postId).populate('author', AUTHOR_SELECT);
  if (!post) {
    throw new AppError('Post not found.', 404);
  }
  const targetComment = post.comments.id(commentId);
  if (!targetComment) {
    throw new AppError('Comment not found.', 404);
  }
  const userIdStr = String(user._id);
  const postAuthorId = String(post.author?._id || post.author);
  if (String(targetComment.user) !== userIdStr && postAuthorId !== userIdStr) {
    throw new AppError('You are not authorized to delete this comment.', 403);
  }

  targetComment.deleteOne();
  await post.save();

  const serialized = serializePost(post, user);
  return {
    post: serialized,
    commentsCount: serialized.commentsCount
  };
};

export const getTrendingHashtags = async (limit = 8) => {
  const safeLimit = Math.min(20, Math.max(1, Number(limit) || 8));
  const tags = await Post.aggregate([
    { $match: { hashtags: { $exists: true, $ne: [] } } },
    { $unwind: '$hashtags' },
    { $group: { _id: '$hashtags', count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: safeLimit },
    { $project: { _id: 0, tag: '$_id', count: 1 } }
  ]);
  return { hashtags: tags };
};

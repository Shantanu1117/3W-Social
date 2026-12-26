export const serializeUserSummary = (user, viewerFollowingIds = new Set()) => {
  const id = String(user._id || user.id || user);
  const followers = Array.isArray(user.followers) ? user.followers : [];
  const following = Array.isArray(user.following) ? user.following : [];
  return {
    id,
    username: user.username || 'user',
    displayName: user.displayName || user.username || 'User',
    avatar: user.avatar || '',
    bio: user.bio || '',
    followersCount: followers.length,
    followingCount: following.length,
    isFollowing: viewerFollowingIds.has(id)
  };
};

export const serializeUser = (user, extras = {}) => ({
  id: String(user._id),
  username: user.username,
  displayName: user.displayName || user.username,
  email: user.email,
  avatar: user.avatar || '',
  coverImage: user.coverImage || '',
  bio: user.bio || '',
  location: user.location || '',
  website: user.website || '',
  followersCount: Array.isArray(user.followers) ? user.followers.length : 0,
  followingCount: Array.isArray(user.following) ? user.following.length : 0,
  bookmarksCount: Array.isArray(user.bookmarks) ? user.bookmarks.length : 0,
  privacy: {
    profileVisibility: user.privacy?.profileVisibility || 'public',
    allowMessages: user.privacy?.allowMessages || 'everyone'
  },
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
  ...extras
});

export const serializeReply = (reply) => ({
  id: String(reply._id),
  userId: String(reply.user),
  username: reply.username,
  displayName: reply.displayName || reply.username,
  avatar: reply.avatar || '',
  text: reply.text,
  createdAt: reply.createdAt
});

export const serializeComment = (comment) => {
  const replies = Array.isArray(comment.replies) ? comment.replies : [];
  return {
    id: String(comment._id),
    userId: String(comment.user),
    username: comment.username,
    displayName: comment.displayName || comment.username,
    avatar: comment.avatar || '',
    text: comment.text,
    replies: replies
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      .map(serializeReply),
    createdAt: comment.createdAt
  };
};

export const serializeLike = (like) => ({
  userId: String(like.user),
  username: like.username,
  likedAt: like.likedAt
});

export const serializePoll = (poll, viewerId = null) => {
  if (!poll || !Array.isArray(poll.options) || poll.options.length < 2) {
    return null;
  }
  const viewerKey = viewerId ? String(viewerId) : null;
  let totalVotes = 0;
  let userVotedOptionId = null;
  const options = poll.options.map((opt) => {
    const votes = Array.isArray(opt.votes) ? opt.votes : [];
    totalVotes += votes.length;
    if (viewerKey && votes.some((v) => String(v) === viewerKey)) {
      userVotedOptionId = String(opt._id);
    }
    return {
      id: String(opt._id),
      text: opt.text,
      votesCount: votes.length
    };
  });
  return {
    question: poll.question || '',
    options,
    totalVotes,
    userVotedOptionId,
    expiresAt: poll.expiresAt || null
  };
};

export const serializePost = (post, viewer = null) => {
  const viewerId = viewer ? String(viewer._id || viewer) : null;
  const bookmarkIds = new Set(
    viewer && Array.isArray(viewer.bookmarks) ? viewer.bookmarks.map((id) => String(id)) : []
  );
  const followingIds = new Set(
    viewer && Array.isArray(viewer.following) ? viewer.following.map((id) => String(id)) : []
  );

  const likes = Array.isArray(post.likes) ? post.likes : [];
  const comments = Array.isArray(post.comments) ? post.comments : [];
  const sortedComments = [...comments].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );
  const authorDoc = post.author && typeof post.author === 'object' ? post.author : null;
  const authorId = authorDoc && authorDoc._id ? String(authorDoc._id) : String(post.author);
  const postId = String(post._id);
  const resolvedMediaType = post.mediaType || (post.imageUrl ? 'image' : '');

  return {
    id: postId,
    author: {
      id: authorId,
      username: authorDoc?.username || 'Deleted User',
      displayName: authorDoc?.displayName || authorDoc?.username || 'Deleted User',
      avatar: authorDoc?.avatar || '',
      isFollowing: followingIds.has(authorId)
    },
    text: post.text || '',
    imageUrl: post.imageUrl || '',
    mediaType: resolvedMediaType,
    linkUrl: post.linkUrl || '',
    feeling: post.feeling || '',
    hashtags: Array.isArray(post.hashtags) ? post.hashtags : [],
    poll: serializePoll(post.poll, viewerId),
    visibility: post.visibility || 'public',
    sharesCount: Number(post.sharesCount) || 0,
    likesCount: likes.length,
    commentsCount: comments.reduce(
      (sum, item) => sum + 1 + (Array.isArray(item.replies) ? item.replies.length : 0),
      0
    ),
    likedByMe: viewerId ? likes.some((like) => String(like.user) === viewerKeyOrString(viewerId)) : false,
    bookmarkedByMe: bookmarkIds.has(postId),
    likes: likes.map(serializeLike),
    comments: sortedComments.map(serializeComment),
    createdAt: post.createdAt,
    updatedAt: post.updatedAt
  };
};

const viewerKeyOrString = (value) => String(value);

export const serializeStory = (story, viewerId = null) => {
  const viewerKey = viewerId ? String(viewerId) : null;
  const viewers = Array.isArray(story.viewers) ? story.viewers : [];
  const authorDoc = story.author && typeof story.author === 'object' ? story.author : null;
  return {
    id: String(story._id),
    author: {
      id: authorDoc?._id ? String(authorDoc._id) : String(story.author),
      username: authorDoc?.username || 'user',
      displayName: authorDoc?.displayName || authorDoc?.username || 'User',
      avatar: authorDoc?.avatar || ''
    },
    mediaUrl: story.mediaUrl,
    mediaType: story.mediaType || 'image',
    caption: story.caption || '',
    viewersCount: viewers.length,
    viewedByMe: viewerKey ? viewers.some((v) => String(v) === viewerKey) : false,
    createdAt: story.createdAt,
    expiresAt: story.expiresAt
  };
};

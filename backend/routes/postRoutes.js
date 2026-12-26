import { Router } from 'express';
import { param } from 'express-validator';
import {
  bookmarkPost,
  commentOnPost,
  editPost,
  getFeed,
  getSinglePost,
  getTrendingTags,
  likePost,
  listComments,
  pollVote,
  publishPost,
  removeComment,
  removePost,
  replyToComment,
  sharePost
} from '../controllers/postController.js';
import { optionalAuth, requireAuth } from '../middleware/authMiddleware.js';
import { writeRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { uploadSingleMedia } from '../middleware/uploadMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import {
  createCommentValidator,
  createPostValidator,
  createReplyValidator,
  listPostsValidator,
  postIdValidator,
  updatePostValidator,
  votePollValidator
} from '../validators/postValidators.js';

const router = Router();

const commentIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid post identifier.'),
  param('commentId').isMongoId().withMessage('Invalid comment identifier.')
];

router.get('/trending/hashtags', getTrendingTags);
router.get('/', optionalAuth, listPostsValidator, validateRequest, getFeed);
router.post(
  '/',
  requireAuth,
  writeRateLimiter,
  uploadSingleMedia,
  createPostValidator,
  validateRequest,
  publishPost
);
router.get('/:id', optionalAuth, postIdValidator, validateRequest, getSinglePost);
router.patch(
  '/:id',
  requireAuth,
  writeRateLimiter,
  updatePostValidator,
  validateRequest,
  editPost
);
router.delete('/:id', requireAuth, writeRateLimiter, postIdValidator, validateRequest, removePost);
router.post('/:id/like', requireAuth, writeRateLimiter, postIdValidator, validateRequest, likePost);
router.post('/:id/bookmark', requireAuth, writeRateLimiter, postIdValidator, validateRequest, bookmarkPost);
router.post('/:id/share', postIdValidator, validateRequest, sharePost);
router.post('/:id/poll/vote', requireAuth, writeRateLimiter, votePollValidator, validateRequest, pollVote);
router.post(
  '/:id/comments',
  requireAuth,
  writeRateLimiter,
  createCommentValidator,
  validateRequest,
  commentOnPost
);
router.delete(
  '/:id/comments/:commentId',
  requireAuth,
  writeRateLimiter,
  commentIdParamValidator,
  validateRequest,
  removeComment
);
router.post(
  '/:id/comments/:commentId/replies',
  requireAuth,
  writeRateLimiter,
  createReplyValidator,
  validateRequest,
  replyToComment
);
router.get('/:id/comments', postIdValidator, validateRequest, listComments);

export default router;

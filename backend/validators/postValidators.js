import { body, param, query } from 'express-validator';

export const isSafeHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export const postIdValidator = [
  param('id').isMongoId().withMessage('Invalid post identifier.')
];

export const listPostsValidator = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer.'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50.'),
  query('author').optional().isMongoId().withMessage('Author filter must be a valid identifier.'),
  query('search').optional().isString().trim().isLength({ max: 100 }).withMessage('Search query is too long.'),
  query('hashtag').optional().isString().trim().isLength({ max: 60 }).withMessage('Hashtag filter is too long.'),
  query('feed').optional().isIn(['forYou', 'following', 'trending', 'latest']).withMessage('Invalid feed filter.'),
  query('mediaOnly').optional().isBoolean().withMessage('mediaOnly must be boolean.')
];

export const createPostValidator = [
  body('text')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Post text must be a string.')
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Post text must be at most 2000 characters.'),
  body('imageUrl')
    .optional({ values: 'falsy' })
    .isString()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Image URL is too long.')
    .custom((value) => isSafeHttpUrl(value))
    .withMessage('Image URL must be a valid http or https link.'),
  body('linkUrl')
    .optional({ values: 'falsy' })
    .isString()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Link URL is too long.')
    .custom((value) => isSafeHttpUrl(value))
    .withMessage('Shared link must be a valid http or https URL.'),
  body('feeling')
    .optional({ values: 'falsy' })
    .isString()
    .trim()
    .isLength({ max: 40 })
    .withMessage('Feeling label is too long.'),
  body('visibility')
    .optional({ values: 'falsy' })
    .isIn(['public', 'followers'])
    .withMessage('Invalid visibility option.')
];

export const updatePostValidator = [
  param('id').isMongoId().withMessage('Invalid post identifier.'),
  body('text')
    .optional({ values: 'null' })
    .isString()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Post text must be at most 2000 characters.'),
  body('feeling')
    .optional({ values: 'null' })
    .isString()
    .trim()
    .isLength({ max: 40 })
    .withMessage('Feeling label is too long.'),
  body('linkUrl')
    .optional({ values: 'falsy' })
    .isString()
    .trim()
    .custom((value) => isSafeHttpUrl(value))
    .withMessage('Shared link must be a valid http or https URL.')
];

export const createCommentValidator = [
  param('id').isMongoId().withMessage('Invalid post identifier.'),
  body('text')
    .isString()
    .withMessage('Comment text is required.')
    .trim()
    .notEmpty()
    .withMessage('Comment cannot be empty.')
    .isLength({ max: 500 })
    .withMessage('Comment must be at most 500 characters.')
];

export const createReplyValidator = [
  param('id').isMongoId().withMessage('Invalid post identifier.'),
  param('commentId').isMongoId().withMessage('Invalid comment identifier.'),
  body('text')
    .isString()
    .withMessage('Reply text is required.')
    .trim()
    .notEmpty()
    .withMessage('Reply cannot be empty.')
    .isLength({ max: 500 })
    .withMessage('Reply must be at most 500 characters.')
];

export const votePollValidator = [
  param('id').isMongoId().withMessage('Invalid post identifier.'),
  body('optionId').isMongoId().withMessage('Invalid poll option.')
];

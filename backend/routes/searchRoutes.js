import { Router } from 'express';
import { User } from '../models/User.js';
import { optionalAuth } from '../middleware/authMiddleware.js';
import { getTrendingHashtags, listPosts } from '../services/postService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { serializeUserSummary } from '../utils/serializers.js';

const router = Router();
const escapeRegex = (val) => val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const raw = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!raw) {
      res.status(200).json({ success: true, posts: [], users: [], hashtags: [] });
      return;
    }
    const safe = escapeRegex(raw);
    const tagTerm = raw.replace(/^#/, '').toLowerCase();
    const followingSet = new Set(
      req.user && Array.isArray(req.user.following) ? req.user.following.map(String) : []
    );

    const [feedResult, users, trendResult] = await Promise.all([
      listPosts({ page: 1, limit: 20, search: raw, feed: 'latest' }, req.user || null),
      User.find({
        $or: [
          { username: { $regex: safe, $options: 'i' } },
          { displayName: { $regex: safe, $options: 'i' } }
        ]
      })
        .select('username displayName avatar bio followers following')
        .limit(12)
        .lean(),
      getTrendingHashtags(20)
    ]);

    const matchingTags = (trendResult.hashtags || []).filter((t) =>
      t.tag.toLowerCase().includes(tagTerm)
    );

    res.status(200).json({
      success: true,
      posts: feedResult.posts,
      users: users.map((u) => serializeUserSummary(u, followingSet)),
      hashtags: matchingTags.slice(0, 10)
    });
  })
);

export default router;

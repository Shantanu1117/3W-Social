import { Router } from 'express';
import { login, me, signup } from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { authRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { loginValidator, signupValidator } from '../validators/authValidators.js';

const router = Router();

router.post('/signup', authRateLimiter, signupValidator, validateRequest, signup);
router.post('/login', authRateLimiter, loginValidator, validateRequest, login);
router.get('/me', requireAuth, me);

export default router;

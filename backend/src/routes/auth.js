import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/httpError.js';
import { authenticate } from '../middleware/auth.js';
import { login, getMe } from '../services/authService.js';

const router = Router();

const loginLimiter = rateLimit({
  windowMs: env.loginRateLimitWindowMinutes * 60 * 1000,
  max: env.loginRateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: 'Too many login attempts. Please wait and try again.',
  },
});

router.post(
  '/login',
  loginLimiter,
  asyncHandler(async (req, res) => {
    const result = await login(req.body);
    res.json({ success: true, ...result });
  })
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const user = await getMe(req.user.id);
    res.json({ success: true, user });
  })
);

router.post(
  '/logout',
  authenticate,
  asyncHandler(async (_req, res) => {
    // JWT is stateless. The client removes the token.
    res.json({ success: true, message: 'Logged out. Remove the token on the client.' });
  })
);

export default router;

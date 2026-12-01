import { Router } from 'express';
import {
  getMe,
  login,
  logout,
  refresh,
  register,
  verifyEmail
} from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authRateLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import {
  loginSchema,
  registerSchema,
  verifyEmailSchema
} from '../validators/auth.validator.js';

const router = Router();

router.post('/register', authRateLimiter, validate(registerSchema), register);
router.post('/verify-email', authRateLimiter, validate(verifyEmailSchema), verifyEmail);
router.post('/login', authRateLimiter, validate(loginSchema), login);
router.post('/refresh', refresh);
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getMe);

export default router;

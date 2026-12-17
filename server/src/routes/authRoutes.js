import { Router } from 'express';
import * as auth from '../controllers/authController.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validateBody } from '../middleware/validate.js';
import {
  changePasswordSchema,
  loginSchema,
  profileSchema,
  registerSchema,
} from '../validators/schemas.js';

export function authRoutes({ authLimit = 20 } = {}) {
  const router = Router();
  // 20 tries per 15 minutes per IP for login and register.
  const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: authLimit, message: 'Too many attempts, try again in 15 minutes' });

  router.post('/register', limiter, validateBody(registerSchema), auth.register);
  router.post('/login', limiter, validateBody(loginSchema), auth.login);

  router.get('/me', requireAuth, auth.me);
  router.patch('/me', requireAuth, validateBody(profileSchema, { partial: true }), auth.updateMe);
  router.post('/change-password', requireAuth, validateBody(changePasswordSchema), auth.changePassword);

  return router;
}

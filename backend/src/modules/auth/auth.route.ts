import { Router } from 'express';
import {
  loginUser,
  registerUser,
  getCurrentUser,
  logoutUser,
  adminResetPassword,
  changePassword,
  resetPassword,
} from './auth.controller.ts';

import { authMiddleware } from '@core/middlewares/auth.middleware.ts';
import { accessControl, requireAdmin } from '@core/middlewares/access.middleware.ts';
import { authLimiter } from '@core/middlewares/ratelimit.middleware.ts';
import { zodValidate } from '@core/middlewares/zod.validator.ts';

import {
  loginSchema,
  registerSchema,
  changePasswordSchema,
  adminResetPasswordSchema,
  resetPasswordSchema,
} from './auth.validator.ts';

const router = Router();

router.post(
  '/login',
  authLimiter,
  zodValidate(loginSchema, 'body', 'LoginSchema'),
  loginUser
);

router.post(
  '/register',
  authLimiter,
  zodValidate(registerSchema, 'body', 'RegisterSchema'),
  registerUser
);

router.post(
  '/reset-password',
  authLimiter,
  zodValidate(resetPasswordSchema, 'body', 'ResetPasswordSchema'),
  resetPassword
);

router.get('/me', authMiddleware, getCurrentUser);

router.post('/logout', authMiddleware, logoutUser);

router.use(authMiddleware);
router.use(accessControl);

router.post(
  '/change-password',
  zodValidate(changePasswordSchema, 'body', 'ChangePasswordSchema'),
  changePassword
);

router.post(
  '/admin/reset-password',
  requireAdmin,
  zodValidate(adminResetPasswordSchema, 'body', 'AdminResetPasswordSchema'),
  adminResetPassword
);

export default router;

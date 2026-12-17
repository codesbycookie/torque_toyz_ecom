import { Router } from 'express';
import { upload } from '@config/cloudinary.config.ts';
import { parseUserUpload } from '@core/middlewares/uploadparser.middleware.ts';
import { authMiddleware } from '@core/middlewares/auth.middleware.js';
import { zodValidate } from '@core/middlewares/zod.validator.js';
import {
  createUserSchema,
  updateUserSchema,
  setUserActiveStatusSchema,
} from './user.validator.js';
import {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  setUserActiveStatus,
  retrieveUser,
  eraseUser,
} from './user.controller.js';
import { accessControl, requireAdmin } from '@core/middlewares/access.middleware.ts';

const router = Router();

router.use(authMiddleware);

router.use(accessControl);

router.post(
  '/',
  requireAdmin,
  upload.single('image'),
  parseUserUpload,
  zodValidate(createUserSchema, 'body', 'CreateUserSchema'),
  createUser
);

router.get('/', requireAdmin, getAllUsers);

router.get('/:id', getUserById);

router.put(
  '/:id',
  upload.single('image'),
  parseUserUpload,
  zodValidate(updateUserSchema, 'body', 'UpdateUserSchema'),
  updateUser
);

router.delete('/:id/erase', requireAdmin, eraseUser);

router.delete('/:id', requireAdmin, deleteUser);

router.patch(
  '/:id/active-status',
  requireAdmin,
  zodValidate(setUserActiveStatusSchema, 'body', 'SetUserActiveStatusSchema'),
  setUserActiveStatus
);

router.put('/:id/retrieve', requireAdmin, retrieveUser);


export default router;
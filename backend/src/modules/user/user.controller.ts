import { Request, Response } from 'express';

import * as service from './user.services.ts';
import { CreateUserPayload, UpdateUserPayload } from '@typings/user.types.ts';
import { createStatusControllers } from '@core/constants/createstatuscontroller.constant.ts';
import sendResponse from '@core/constants/responsewrapper.constant.ts';
import { buildQuery } from '@core/constants/querybuilder.constant.ts';
import { wrapControllers } from '@core/constants/wrapcontroller.constant.ts';
import { AccessRequest, isAdminRole } from '@core/middlewares/access.middleware.ts';
import { ApiError } from '@core/errors/api.error.ts';

const assertSelfOrAdmin = (targetId: string, user?: { id?: string; role?: string }) => {
  if (!user) {
    throw new ApiError(401, 'Unauthenticated', 'UNAUTHENTICATED');
  }
  if (isAdminRole(user.role)) return;
  if (!user.id || String(user.id) !== String(targetId)) {
    throw new ApiError(403, 'You do not have permission to access this user', 'FORBIDDEN');
  }
};

const userStatus = createStatusControllers(
  {
    remove: service.removeUser,
    setActiveStatus: service.setUserActiveStatus,
    retrieve: service.retrieveUser,
  },
  'user'
);

const controllers = {
  createUser: async (req: Request<{}, {}, CreateUserPayload>, res: Response) => {
    const user = await service.createUser(req.body);
    return sendResponse.created(res, 'User', user);
  },

  getAllUsers: async (req: AccessRequest, res: Response) => {
    const queries = buildQuery(req);
    const result = await service.getAllUsers(queries, req.user?.role);
    return sendResponse.paginated(res, 'user', result);
  },

  getUserById: async (req: AccessRequest<{ id: string }>, res: Response) => {
    const { id } = req.params;
    assertSelfOrAdmin(id, req.user);
    const user = await service.getUserById(id);
    if (!user) return sendResponse.notFound(res, 'user');
    return sendResponse.fetched(res, 'user', user);
  },

  updateUser: async (req: AccessRequest<{ id: string }, {}, UpdateUserPayload>, res: Response) => {
    const { id } = req.params;
    assertSelfOrAdmin(id, req.user);
    const payload: any = { ...req.body };
    if (!isAdminRole(req.user?.role)) {
      delete payload.role;
      delete payload.active;
      delete payload.deleted;
    }
    const user = await service.updateUser(id, payload);
    if (!user) return sendResponse.notFound(res, 'user');
    return sendResponse.updated(res, 'user', user);
  },

  deleteUser: userStatus.softDelete,
  setUserActiveStatus: userStatus.setActiveStatus,
  retrieveUser: userStatus.retrieve,

  eraseUser: async (req: Request<{ id: string }>, res: Response) => {
    const { id } = req.params;
    const user = await service.eraseUser(id);
    if (!user) return sendResponse.notFound(res, 'user');
    return sendResponse.deleted(res, 'user');
  },
};

export const {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  setUserActiveStatus,
  retrieveUser,
  eraseUser,
} = wrapControllers(controllers);
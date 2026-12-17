import { Request, Response, NextFunction } from 'express';
import sendResponse from '@core/constants/responsewrapper.constant.ts';
import { AuthUser, Role } from '@typings/auth.types.ts';

export const ADMIN_ROLES = ['admin', 'super_admin'] as const;

export function isAdminRole(role?: string): boolean {
  return Boolean(role && (ADMIN_ROLES as readonly string[]).includes(role));
}

export interface AccessRequest<
  Params = any,
  ResBody = any,
  ReqBody = any,
  ReqQuery = any,
> extends Request<Params, ResBody, ReqBody, ReqQuery> {
  user?: AuthUser;
  role?: Role;
  queryFilter?: Record<string, any>;
  can?: (action: string, module: string) => boolean;
}

export function requireRole(...allowedRoles: string[]) {
  return (req: AccessRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return sendResponse.unauthorized(res, 'Unauthenticated');
    }

    const userRole = req.user.role as string;
    if (!userRole || !allowedRoles.includes(userRole)) {
      return sendResponse.forbidden(res, 'Forbidden: insufficient permissions');
    }

    req.role = req.user.role as Role;
    req.can = () => true;
    req.queryFilter = {};

    return next();
  };
}

export const requireAdmin = requireRole(...ADMIN_ROLES);

export async function accessControl(req: AccessRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      return sendResponse.unauthorized(res, 'Unauthenticated');
    }

    req.role = req.user.role as Role;
    const isAdmin = isAdminRole(req.user.role);

    req.can = () => isAdmin;
    req.queryFilter = {};

    next();
  } catch (error) {
    console.error('❌ AccessControl Error:', error);
    return sendResponse.error(res, 'accessControl', error);
  }
}

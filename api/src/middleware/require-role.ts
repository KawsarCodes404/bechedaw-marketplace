import { fromNodeHeaders } from 'better-auth/node';
import type { NextFunction, Request, Response } from 'express';

import { auth } from '../modules/identity/auth.js';
import { sendError } from '../lib/http-error.js';
import { isRole, type Role } from '../lib/roles.js';

export interface SessionUserInfo {
  id: string;
  name: string;
  email: string;
  role: Role;
  image: string | null;
}

export function getSessionUser(res: Response): SessionUserInfo | null {
  const session = res.locals.session as
    | {
        user?: {
          id?: unknown;
          name?: unknown;
          email?: unknown;
          role?: unknown;
          image?: unknown;
        };
      }
    | undefined;

  const user = session?.user;
  if (!user || typeof user.id !== 'string') return null;

  const role = isRole(user.role) ? user.role : 'user';
  return {
    id: user.id,
    name: typeof user.name === 'string' ? user.name : 'Member',
    email: typeof user.email === 'string' ? user.email : '',
    role,
    image: typeof user.image === 'string' ? user.image : null,
  };
}

/**
 * Resolves the Better Auth session from request cookies and allows the request
 * only when the persisted (server-owned) role is one of `allowed`.
 * Never reads a role from headers, body, or query parameters.
 */
export function requireRole(...allowed: Role[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const session = await auth.api.getSession({
        headers: fromNodeHeaders(req.headers),
      });

      if (!session?.user) {
        sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
        return;
      }

      const rawRole = (session.user as { role?: unknown }).role;
      const role: Role = isRole(rawRole) ? rawRole : 'user';
      if (!allowed.includes(role)) {
        sendError(
          res,
          403,
          'FORBIDDEN',
          'You do not have permission to perform this action.'
        );
        return;
      }

      res.locals.session = {
        ...session,
        user: {
          ...session.user,
          role,
        },
      };
      next();
    } catch (error) {
      next(error);
    }
  };
}

export const requireAuth = () => requireRole('user', 'seller', 'admin');

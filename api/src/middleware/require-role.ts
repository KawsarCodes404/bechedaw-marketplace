import { fromNodeHeaders } from 'better-auth/node';
import type { NextFunction, Request, Response } from 'express';

import { auth } from '../modules/identity/auth.js';
import { normalizeSellerStatus, type SellerStatus } from '../modules/identity/user.model.js';
import userRepository from '../modules/identity/user.repository.js';
import { sendError } from '../lib/http-error.js';
import { isRole, type Role } from '../lib/roles.js';

export interface SessionUserInfo {
  id: string;
  name: string;
  email: string;
  role: Role;
  sellerStatus: SellerStatus;
  isBanned: boolean;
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
          sellerStatus?: unknown;
          isBanned?: unknown;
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
    sellerStatus: normalizeSellerStatus(user.sellerStatus, role),
    isBanned: Boolean(user.isBanned),
    image: typeof user.image === 'string' && user.image.trim() ? user.image : null,
  };
}

/**
 * Resolves the Better Auth session (cookie or Bearer/JWT) and verifies the
 * persisted role and ban status from MongoDB.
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

      // Read authoritative role, sellerStatus, and ban status from MongoDB.
      const dbUser = await userRepository.findUserById(String(session.user.id));
      const role: Role = dbUser?.role ?? (isRole((session.user as { role?: unknown }).role) ? ((session.user as { role?: unknown }).role as Role) : 'user');
      const sellerStatus = dbUser?.sellerStatus ?? normalizeSellerStatus((session.user as { sellerStatus?: unknown }).sellerStatus, role);
      const isBanned = dbUser?.isBanned ?? Boolean((session.user as { isBanned?: unknown }).isBanned);

      if (isBanned) {
        sendError(res, 403, 'ACCOUNT_BANNED', 'Your account has been suspended by an administrator.');
        return;
      }

      if (!allowed.includes(role)) {
        sendError(res, 403, 'FORBIDDEN', 'You do not have permission to perform this action.');
        return;
      }

      res.locals.session = {
        ...session,
        user: {
          ...session.user,
          role,
          sellerStatus,
          isBanned,
        },
      };
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Requires either an Admin or a Seller whose `sellerStatus` is `'approved'`.
 * Pending or rejected sellers are blocked from seller-only APIs.
 */
export function requireApprovedSeller() {
  return async (req: Request, res: Response, next: NextFunction) => {
    await requireRole('seller', 'admin')(req, res, (err?: unknown) => {
      if (err) {
        next(err);
        return;
      }
      const user = getSessionUser(res);
      if (!user) return;
      if (user.role === 'seller' && user.sellerStatus !== 'approved') {
        sendError(
          res,
          403,
          'SELLER_NOT_APPROVED',
          'Your seller account is awaiting admin approval.'
        );
        return;
      }
      next();
    });
  };
}

export const requireAuth = () => requireRole('user', 'seller', 'admin');

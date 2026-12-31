import type { Request, Response } from 'express';
import { sendError } from '../../lib/http-error.js';
import { getSessionUser } from '../../middleware/require-role.js';
import userService from './user.service.js';

const getMe = async (_req: Request, res: Response) => {
  const sessionUser = getSessionUser(res);
  if (!sessionUser) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const user = await userService.getMe(sessionUser.id);
  if (!user) {
    sendError(res, 404, 'NOT_FOUND', 'Account not found.');
    return;
  }
  res.setHeader('Cache-Control', 'no-store');
  res.json(user);
};

const updateMe = async (req: Request, res: Response) => {
  const sessionUser = getSessionUser(res);
  if (!sessionUser) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const result = await userService.updateMe(sessionUser.id, body);
  if (result.status === 'invalid') {
    sendError(res, 400, 'VALIDATION_ERROR', result.message);
    return;
  }
  if (result.status === 'not_found') {
    sendError(res, 404, 'NOT_FOUND', 'Account not found.');
    return;
  }
  res.json(result.user);
};

const getWishlist = async (_req: Request, res: Response) => {
  const sessionUser = getSessionUser(res);
  if (!sessionUser) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const wishlist = await userService.getWishlist(sessionUser.id);
  if (!wishlist) {
    sendError(res, 404, 'NOT_FOUND', 'Account not found.');
    return;
  }
  res.setHeader('Cache-Control', 'no-store');
  res.json(wishlist);
};

const toggleWishlist = async (req: Request, res: Response) => {
  const sessionUser = getSessionUser(res);
  if (!sessionUser) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const listingId = String(req.params.listingId || '').trim();
  if (!listingId) {
    sendError(res, 400, 'VALIDATION_ERROR', 'Listing id is required.');
    return;
  }
  const result = await userService.toggleWishlist(sessionUser.id, listingId);
  if (!result) {
    sendError(res, 404, 'NOT_FOUND', 'Account not found.');
    return;
  }
  res.json(result);
};

const listUsers = async (req: Request, res: Response) => {
  const role = typeof req.query.role === 'string' ? req.query.role.trim() : undefined;
  const sellerStatus = typeof req.query.sellerStatus === 'string' ? req.query.sellerStatus.trim() : undefined;
  const users = await userService.listUsers(role, sellerStatus);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: users });
};

const changeRole = async (req: Request, res: Response) => {
  const userId = String(req.params.userId || '').trim();
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const result = await userService.changeRole(userId, body.role, body.sellerStatus);
  if (result.status === 'invalid_role') {
    sendError(res, 400, 'INVALID_ROLE', 'Role must be user, seller, or admin.');
    return;
  }
  if (result.status === 'not_found') {
    sendError(res, 404, 'NOT_FOUND', 'User not found.');
    return;
  }
  res.json({ data: result.user });
};

const updateBanStatus = async (req: Request, res: Response) => {
  const userId = String(req.params.userId || '').trim();
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  if (typeof body.isBanned !== 'boolean') {
    sendError(res, 400, 'VALIDATION_ERROR', 'isBanned boolean is required.');
    return;
  }
  const result = await userService.setBanStatus(userId, body.isBanned);
  if (result.status === 'not_found') {
    sendError(res, 404, 'NOT_FOUND', 'User not found.');
    return;
  }
  res.json({ data: result.user });
};

export default {
  getMe,
  updateMe,
  getWishlist,
  toggleWishlist,
  listUsers,
  changeRole,
  updateBanStatus,
};

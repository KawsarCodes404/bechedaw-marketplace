import { Router } from 'express';
import { sendError } from '../../lib/http-error.js';
import { getSessionUser, requireAuth, requireRole } from '../../middleware/require-role.js';
import { getListingsByIds } from '../catalog/repository.js';
import { changeRole, getMe, listUsers, toggleWishlist, updateMe } from './user.service.js';

export const meRouter = Router();

meRouter.use(requireAuth());

meRouter.get('/', async (_req, res) => {
  const sessionUser = getSessionUser(res);
  if (!sessionUser) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const user = await getMe(sessionUser.id);
  if (!user) {
    sendError(res, 404, 'NOT_FOUND', 'Account not found.');
    return;
  }
  res.setHeader('Cache-Control', 'no-store');
  res.json(user);
});

meRouter.patch('/', async (req, res) => {
  const sessionUser = getSessionUser(res);
  if (!sessionUser) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const result = await updateMe(sessionUser.id, body);
  if (result.status === 'invalid') {
    sendError(res, 400, 'VALIDATION_ERROR', result.message);
    return;
  }
  if (result.status === 'not_found') {
    sendError(res, 404, 'NOT_FOUND', 'Account not found.');
    return;
  }
  res.json(result.user);
});

meRouter.get('/wishlist', async (_req, res) => {
  const sessionUser = getSessionUser(res);
  if (!sessionUser) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const user = await getMe(sessionUser.id);
  if (!user) {
    sendError(res, 404, 'NOT_FOUND', 'Account not found.');
    return;
  }
  const items = await getListingsByIds(user.wishlist);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ ids: user.wishlist, items });
});

meRouter.post('/wishlist/:listingId', async (req, res) => {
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
  const result = await toggleWishlist(sessionUser.id, listingId);
  if (!result) {
    sendError(res, 404, 'NOT_FOUND', 'Account not found.');
    return;
  }
  res.json(result);
});

export const adminUserRouter = Router();

adminUserRouter.use(requireRole('admin'));

adminUserRouter.get('/', async (_req, res) => {
  const users = await listUsers();
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: users });
});

adminUserRouter.patch('/:userId/role', async (req, res) => {
  const userId = String(req.params.userId || '').trim();
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const result = await changeRole(userId, body.role);
  if (result.status === 'invalid_role') {
    sendError(res, 400, 'INVALID_ROLE', 'Role must be user, seller, or admin.');
    return;
  }
  if (result.status === 'not_found') {
    sendError(res, 404, 'NOT_FOUND', 'User not found.');
    return;
  }
  res.json({ data: result.user });
});

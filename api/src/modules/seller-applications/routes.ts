import { Router } from 'express';
import { sendError } from '../../lib/http-error.js';
import { getSessionUser, requireAuth, requireRole } from '../../middleware/require-role.js';
import {
  getMyApplications,
  listApplicationsForAdmin,
  reviewSellerApplication,
  submitSellerApplication,
} from './service.js';

export const sellerApplicationRouter = Router();
sellerApplicationRouter.use(requireAuth());

sellerApplicationRouter.get('/me', async (_req, res) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const items = await getMyApplications(user.id);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: items });
});

sellerApplicationRouter.post('/', async (req, res) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const result = await submitSellerApplication(user, body);
  if (result.status === 'already_seller') {
    sendError(res, 409, 'ALREADY_SELLER', 'Your account already has seller access.');
    return;
  }
  if (result.status === 'duplicate_pending') {
    sendError(res, 409, 'PENDING_EXISTS', 'You already have a pending seller application.');
    return;
  }
  if (result.status === 'invalid') {
    sendError(res, 400, 'VALIDATION_ERROR', result.message);
    return;
  }
  res.status(201).json({ data: result.application });
});

export const adminSellerApplicationRouter = Router();
adminSellerApplicationRouter.use(requireRole('admin'));

adminSellerApplicationRouter.get('/', async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : undefined;
  const items = await listApplicationsForAdmin(status);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: items });
});

adminSellerApplicationRouter.patch('/:id', async (req, res) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const id = String(req.params.id || '').trim();
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const result = await reviewSellerApplication(id, user, body);
  if (result.status === 'not_found') {
    sendError(res, 404, 'NOT_FOUND', 'Seller application not found.');
    return;
  }
  if (result.status === 'invalid') {
    sendError(res, 400, 'VALIDATION_ERROR', result.message);
    return;
  }
  res.json({ data: result.application });
});

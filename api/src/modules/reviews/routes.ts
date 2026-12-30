import { Router } from 'express';
import { sendError } from '../../lib/http-error.js';
import { getSessionUser, requireAuth, requireRole } from '../../middleware/require-role.js';
import { getAllReviews, getListingReviews, getMyReviews, removeReview, submitReview } from './service.js';

export const reviewRouter = Router();

reviewRouter.get('/listings/:id/reviews', async (req, res) => {
  const items = await getListingReviews(String(req.params.id || '').trim());
  res.json({ data: items });
});

reviewRouter.get('/reviews/mine', requireAuth(), async (_req, res) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const items = await getMyReviews(user.id);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: items });
});

reviewRouter.post('/reviews', requireAuth(), async (req, res) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const result = await submitReview(user, body);
  if (result.status === 'invalid') {
    sendError(res, 400, 'VALIDATION_ERROR', result.message);
    return;
  }
  if (result.status === 'not_found') {
    sendError(res, 404, 'NOT_FOUND', 'Order not found.');
    return;
  }
  if (result.status === 'forbidden') {
    sendError(res, 403, 'FORBIDDEN', 'Only the buyer can review this order.');
    return;
  }
  if (result.status === 'not_delivered') {
    sendError(res, 409, 'NOT_DELIVERED', 'Orders can only be reviewed after delivery.');
    return;
  }
  if (result.status === 'duplicate') {
    sendError(res, 409, 'ALREADY_REVIEWED', 'You have already reviewed this order.');
    return;
  }
  res.status(201).json({ data: result.review });
});

export const adminReviewRouter = Router();
adminReviewRouter.use(requireRole('admin'));

adminReviewRouter.get('/', async (_req, res) => {
  const items = await getAllReviews();
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: items });
});

adminReviewRouter.delete('/:id', async (req, res) => {
  const deleted = await removeReview(String(req.params.id || '').trim());
  if (!deleted) {
    sendError(res, 404, 'NOT_FOUND', 'Review not found.');
    return;
  }
  res.json({ deleted: true });
});

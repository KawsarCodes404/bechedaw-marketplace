import type { Request, Response } from 'express';
import { sendError } from '../../lib/http-error.js';
import { getSessionUser } from '../../middleware/require-role.js';
import reviewService from './review.service.js';

const getListingReviews = async (req: Request, res: Response) => {
  const items = await reviewService.getListingReviews(String(req.params.id || '').trim());
  res.json({ data: items });
};

const getTestimonials = async (_req: Request, res: Response) => {
  res.json({ data: await reviewService.getTestimonials() });
};

const getMyReviews = async (_req: Request, res: Response) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const items = await reviewService.getMyReviews(user.id);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: items });
};

const createReview = async (req: Request, res: Response) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const result = await reviewService.submitReview(user, body);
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
};

const listAllReviews = async (_req: Request, res: Response) => {
  const items = await reviewService.getAllReviews();
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: items });
};

const deleteReview = async (req: Request, res: Response) => {
  const deleted = await reviewService.removeReview(String(req.params.id || '').trim());
  if (!deleted) {
    sendError(res, 404, 'NOT_FOUND', 'Review not found.');
    return;
  }
  res.json({ deleted: true });
};

export default {
  getListingReviews,
  getTestimonials,
  getMyReviews,
  createReview,
  listAllReviews,
  deleteReview,
};

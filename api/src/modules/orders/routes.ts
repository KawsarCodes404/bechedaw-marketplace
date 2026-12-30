import { Router } from 'express';
import { sendError } from '../../lib/http-error.js';
import { getSessionUser, requireAuth, requireRole } from '../../middleware/require-role.js';
import {
  getAllOrders,
  getBuyerOrders,
  getOrderForViewer,
  getSellerSales,
  placeOrder,
  transitionOrderStatus,
} from './service.js';

export const orderRouter = Router();
orderRouter.use(requireAuth());

orderRouter.post('/', async (req, res) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const result = await placeOrder(user, body);
  if (result.status === 'invalid') {
    sendError(res, 400, 'VALIDATION_ERROR', result.message);
    return;
  }
  if (result.status === 'not_found') {
    sendError(res, 404, 'NOT_FOUND', 'Listing is unavailable or already sold.');
    return;
  }
  if (result.status === 'own_listing') {
    sendError(res, 409, 'OWN_LISTING', 'You cannot purchase your own listing.');
    return;
  }
  res.status(201).json({ data: result.order });
});

orderRouter.get('/mine', async (_req, res) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const orders = await getBuyerOrders(user.id);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: orders });
});

orderRouter.get('/sales', requireRole('seller', 'admin'), async (_req, res) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const orders = await getSellerSales(user.id);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: orders });
});

orderRouter.get('/:id', async (req, res) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const order = await getOrderForViewer(String(req.params.id || '').trim(), user);
  if (!order) {
    sendError(res, 404, 'NOT_FOUND', 'Order not found.');
    return;
  }
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: order });
});

orderRouter.patch('/:id/status', async (req, res) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const result = await transitionOrderStatus(String(req.params.id || '').trim(), body.status, user);
  if (result.status === 'not_found') {
    sendError(res, 404, 'NOT_FOUND', 'Order not found.');
    return;
  }
  if (result.status === 'forbidden') {
    sendError(res, 403, 'FORBIDDEN', result.message);
    return;
  }
  if (result.status === 'invalid') {
    sendError(res, 409, 'INVALID_TRANSITION', result.message);
    return;
  }
  res.json({ data: result.order });
});

export const adminOrderRouter = Router();
adminOrderRouter.use(requireRole('admin'));

adminOrderRouter.get('/', async (_req, res) => {
  const orders = await getAllOrders();
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: orders });
});

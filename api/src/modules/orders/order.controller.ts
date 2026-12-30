import type { Request, Response } from 'express';
import { sendError } from '../../lib/http-error.js';
import { getSessionUser } from '../../middleware/require-role.js';
import orderService from './order.service.js';

const placeOrder = async (req: Request, res: Response) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const result = await orderService.placeOrder(user, body);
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
};

const getBuyerOrders = async (_req: Request, res: Response) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const orders = await orderService.getBuyerOrders(user.id);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: orders });
};

const getSellerSales = async (_req: Request, res: Response) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const orders = await orderService.getSellerSales(user.id);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: orders });
};

const getOrderById = async (req: Request, res: Response) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const order = await orderService.getOrderForViewer(String(req.params.id || '').trim(), user);
  if (!order) {
    sendError(res, 404, 'NOT_FOUND', 'Order not found.');
    return;
  }
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: order });
};

const updateOrderStatus = async (req: Request, res: Response) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const result = await orderService.transitionOrderStatus(String(req.params.id || '').trim(), body.status, user);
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
};

const listAllOrders = async (_req: Request, res: Response) => {
  const orders = await orderService.getAllOrders();
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: orders });
};

export default {
  placeOrder,
  getBuyerOrders,
  getSellerSales,
  getOrderById,
  updateOrderStatus,
  listAllOrders,
};

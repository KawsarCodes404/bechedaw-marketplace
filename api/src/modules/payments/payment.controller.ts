import type { Request, Response } from 'express';
import { env } from '../../config/env.js';
import { sendError } from '../../lib/http-error.js';
import { getSessionUser } from '../../middleware/require-role.js';
import paymentService from './payment.service.js';

const initPayment = async (req: Request, res: Response) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const orderId = typeof body.orderId === 'string' ? body.orderId.trim() : '';
  if (!orderId) {
    sendError(res, 400, 'VALIDATION_ERROR', 'A valid orderId is required.');
    return;
  }

  const result = await paymentService.initPayment(orderId, user);
  switch (result.status) {
    case 'ready':
      res.setHeader('Cache-Control', 'no-store');
      res.json({ success: true, url: result.gatewayUrl });
      return;
    case 'not_found':
      sendError(res, 404, 'NOT_FOUND', 'Order not found.');
      return;
    case 'not_payable':
      sendError(res, 409, 'ORDER_NOT_PAYABLE', `Order is ${result.orderStatus} and cannot be paid again.`);
      return;
    case 'listing_unavailable':
      sendError(res, 409, 'LISTING_UNAVAILABLE', 'This listing is no longer available for purchase.');
      return;
    case 'misconfigured':
      sendError(res, 503, 'PAYMENT_UNAVAILABLE', 'SSLCommerz credentials are not configured on the server.');
      return;
    case 'provider_error':
      sendError(
        res,
        502,
        'UPSTREAM_ERROR',
        result.message || 'The payment gateway is unavailable. Please try again.'
      );
      return;
  }
};

const completePayment = async (req: Request, res: Response) => {
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const result = await paymentService.completePayment(body);
  const query = result.orderId ? `?orderId=${encodeURIComponent(result.orderId)}` : '';
  const target =
    result.status === 'confirmed' || result.status === 'duplicate'
      ? `/payment/success${query}`
      : `/payment/failure${query}`;
  res.redirect(303, `${env.clientHostUrl}${target}`);
};

const failPayment = async (req: Request, res: Response) => {
  const orderId = typeof req.query.orderId === 'string' ? req.query.orderId.trim() : undefined;
  await paymentService.markPaymentFailed(orderId);
  const query = orderId ? `?orderId=${encodeURIComponent(orderId)}` : '';
  res.redirect(303, `${env.clientHostUrl}/payment/failure${query}`);
};

const cancelPayment = (req: Request, res: Response) => {
  const orderId = typeof req.query.orderId === 'string' ? req.query.orderId.trim() : undefined;
  const query = orderId ? `?orderId=${encodeURIComponent(orderId)}` : '';
  res.redirect(303, `${env.clientHostUrl}/payment/cancel${query}`);
};

const handleIpn = async (req: Request, res: Response) => {
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const result = await paymentService.completePayment(body);
  if (result.status === 'invalid') {
    res.status(400).json({ status: 'invalid' });
    return;
  }
  res.json({ status: result.status, orderId: result.orderId });
};

const getAllPayments = async (_req: Request, res: Response) => {
  const payments = await paymentService.getAllPayments();
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: payments });
};

export default {
  initPayment,
  completePayment,
  failPayment,
  cancelPayment,
  handleIpn,
  getAllPayments,
};

import { Router } from 'express';
import { env } from '../../config/env.js';
import { sendError } from '../../lib/http-error.js';
import { getSessionUser, requireAuth, requireRole } from '../../middleware/require-role.js';
import { completePayment, getAllPayments, initPayment, markPaymentFailed } from './service.js';

export const paymentRouter = Router();

paymentRouter.post('/init', requireAuth(), async (req, res) => {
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

  const result = await initPayment(orderId, user);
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
});

paymentRouter.post('/success', async (req, res) => {
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const result = await completePayment(body);
  const query = result.orderId ? `?orderId=${encodeURIComponent(result.orderId)}` : '';
  const target =
    result.status === 'confirmed' || result.status === 'duplicate'
      ? `/payment/success${query}`
      : `/payment/failure${query}`;
  res.redirect(303, `${env.clientHostUrl}${target}`);
});

paymentRouter.post('/failure', async (req, res) => {
  const orderId = typeof req.query.orderId === 'string' ? req.query.orderId.trim() : undefined;
  await markPaymentFailed(orderId);
  const query = orderId ? `?orderId=${encodeURIComponent(orderId)}` : '';
  res.redirect(303, `${env.clientHostUrl}/payment/failure${query}`);
});

paymentRouter.post('/cancel', async (req, res) => {
  const orderId = typeof req.query.orderId === 'string' ? req.query.orderId.trim() : undefined;
  const query = orderId ? `?orderId=${encodeURIComponent(orderId)}` : '';
  res.redirect(303, `${env.clientHostUrl}/payment/cancel${query}`);
});

paymentRouter.post('/ipn', async (req, res) => {
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const result = await completePayment(body);
  if (result.status === 'invalid') {
    res.status(400).json({ status: 'invalid' });
    return;
  }
  res.json({ status: result.status, orderId: result.orderId });
});

export const adminPaymentRouter = Router();
adminPaymentRouter.use(requireRole('admin'));

adminPaymentRouter.get('/', async (_req, res) => {
  const payments = await getAllPayments();
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: payments });
});

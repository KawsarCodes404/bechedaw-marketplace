import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/require-role.js';
import paymentController from './payment.controller.js';

export const paymentRouter = Router();
paymentRouter.post('/init', requireAuth(), paymentController.initPayment);
paymentRouter.post('/success', paymentController.completePayment);
paymentRouter.post('/failure', paymentController.failPayment);
paymentRouter.post('/cancel', paymentController.cancelPayment);
paymentRouter.post('/ipn', paymentController.handleIpn);

export const adminPaymentRouter = Router();
adminPaymentRouter.use(requireRole('admin'));
adminPaymentRouter.get('/', paymentController.getAllPayments);

import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/require-role.js';
import orderController from './order.controller.js';

export const orderRouter = Router();
orderRouter.use(requireAuth());
orderRouter.post('/', orderController.placeOrder);
orderRouter.get('/mine', orderController.getBuyerOrders);
orderRouter.get('/sales', requireRole('seller', 'admin'), orderController.getSellerSales);
orderRouter.get('/:id', orderController.getOrderById);
orderRouter.patch('/:id/status', orderController.updateOrderStatus);

export const adminOrderRouter = Router();
adminOrderRouter.use(requireRole('admin'));
adminOrderRouter.get('/', orderController.listAllOrders);

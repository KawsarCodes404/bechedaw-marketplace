import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/require-role.js';
import sellerApplicationController from './seller-application.controller.js';

export const sellerApplicationRouter = Router();
sellerApplicationRouter.use(requireAuth());
sellerApplicationRouter.get('/me', sellerApplicationController.getMyApplications);
sellerApplicationRouter.post('/', sellerApplicationController.submitApplication);

export const adminSellerApplicationRouter = Router();
adminSellerApplicationRouter.use(requireRole('admin'));
adminSellerApplicationRouter.get('/', sellerApplicationController.listAdminApplications);
adminSellerApplicationRouter.patch('/:id', sellerApplicationController.reviewApplication);

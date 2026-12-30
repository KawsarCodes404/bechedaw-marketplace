import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/require-role.js';
import analyticsController from './analytics.controller.js';

export const dashboardRouter = Router();
dashboardRouter.get('/user', requireAuth(), analyticsController.getUserDashboard);
dashboardRouter.get('/seller', requireRole('seller', 'admin'), analyticsController.getSellerDashboard);
dashboardRouter.get('/admin', requireRole('admin'), analyticsController.getAdminDashboard);

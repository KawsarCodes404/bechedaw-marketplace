import { Router } from 'express';
import { dashboardRouter } from '../modules/analytics/analytics.routes.js';
import { assistantRouter } from '../modules/assistant/assistant.routes.js';
import {
  adminCategoryRouter,
  adminListingRouter,
  catalogRouter,
  sellerListingRouter,
} from '../modules/catalog/catalog.routes.js';
import { adminUserRouter, meRouter } from '../modules/identity/user.routes.js';
import { adminOrderRouter, orderRouter } from '../modules/orders/order.routes.js';
import { adminPaymentRouter, paymentRouter } from '../modules/payments/payment.routes.js';
import { adminReportRouter, reportRouter } from '../modules/reports/report.routes.js';
import { adminReviewRouter, reviewRouter } from '../modules/reviews/review.routes.js';
import {
  adminSellerApplicationRouter,
  sellerApplicationRouter,
} from '../modules/seller-applications/seller-application.routes.js';

const router = Router();

// Public & assistant endpoints
router.use('/', catalogRouter, assistantRouter, reviewRouter);

// Authenticated account & marketplace endpoints
router.use('/me', meRouter);
router.use('/seller-applications', sellerApplicationRouter);
router.use('/seller/listings', sellerListingRouter);
router.use('/orders', orderRouter);
router.use('/payments', paymentRouter);
router.use('/reports', reportRouter);
router.use('/dashboard', dashboardRouter);

// Admin-only endpoints
router.use('/admin/users', adminUserRouter);
router.use('/admin/seller-applications', adminSellerApplicationRouter);
router.use('/admin/listings', adminListingRouter);
router.use('/admin/categories', adminCategoryRouter);
router.use('/admin/orders', adminOrderRouter);
router.use('/admin/payments', adminPaymentRouter);
router.use('/admin/reviews', adminReviewRouter);
router.use('/admin/reports', adminReportRouter);

export default router;

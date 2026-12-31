import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/require-role.js';
import reviewController from './review.controller.js';

export const reviewRouter = Router();
reviewRouter.get('/testimonials', reviewController.getTestimonials);
reviewRouter.get('/listings/:id/reviews', reviewController.getListingReviews);
reviewRouter.get('/reviews/mine', requireAuth(), reviewController.getMyReviews);
reviewRouter.post('/reviews', requireAuth(), reviewController.createReview);

export const adminReviewRouter = Router();
adminReviewRouter.use(requireRole('admin'));
adminReviewRouter.get('/', reviewController.listAllReviews);
adminReviewRouter.delete('/:id', reviewController.deleteReview);

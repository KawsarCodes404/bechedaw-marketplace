import type { SessionUserInfo } from '../../middleware/require-role.js';
import orderRepository from '../orders/order.repository.js';
import reviewRepository from './review.repository.js';

export async function submitReview(user: SessionUserInfo, input: Record<string, unknown>) {
  const orderId = typeof input.orderId === 'string' ? input.orderId.trim() : '';
  const rating = Number(input.rating);
  const comment = typeof input.comment === 'string' ? input.comment.trim() : '';

  if (!orderId) return { status: 'invalid' as const, message: 'Order id is required.' };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { status: 'invalid' as const, message: 'Rating must be between 1 and 5.' };
  }
  if (comment.length < 4 || comment.length > 600) {
    return { status: 'invalid' as const, message: 'Comment must be between 4 and 600 characters.' };
  }

  const order = await orderRepository.findOrderById(orderId);
  if (!order) return { status: 'not_found' as const };
  if (order.buyerId !== user.id && user.role !== 'admin') {
    return { status: 'forbidden' as const };
  }
  if (order.status !== 'delivered') {
    return { status: 'not_delivered' as const };
  }
  if (await reviewRepository.findByOrderId(orderId)) {
    return { status: 'duplicate' as const };
  }

  const review = await reviewRepository.insertReview({
    orderId: order._id,
    listingId: order.listingId,
    listingTitle: order.listingTitle,
    sellerId: order.sellerId,
    buyerId: user.id,
    buyerName: user.name,
    rating,
    comment,
  });

  return { status: 'created' as const, review };
}

export const getListingReviews = reviewRepository.listByListing;
export const getMyReviews = reviewRepository.listByBuyer;
export const getAllReviews = reviewRepository.listAll;
export const getTestimonials = reviewRepository.listTestimonials;
export const removeReview = reviewRepository.deleteReviewById;

export default {
  submitReview,
  getListingReviews,
  getMyReviews,
  getAllReviews,
  getTestimonials,
  removeReview,
};

import { randomUUID } from 'node:crypto';
import { reviewsCollection, type Review } from './review.model.js';

export async function findByOrderId(orderId: string) {
  return reviewsCollection.findOne({ orderId });
}

export async function listByListing(listingId: string) {
  return reviewsCollection.find({ listingId }).sort({ createdAt: -1 }).toArray();
}

export async function listByBuyer(buyerId: string) {
  return reviewsCollection.find({ buyerId }).sort({ createdAt: -1 }).toArray();
}

export async function listAll() {
  return reviewsCollection.find({}).sort({ createdAt: -1 }).toArray();
}

export async function insertReview(input: Omit<Review, '_id' | 'createdAt'>) {
  const doc: Review = {
    _id: `rev-${randomUUID().slice(0, 8)}`,
    ...input,
    createdAt: new Date().toISOString(),
  };
  await reviewsCollection.insertOne(doc);
  return doc;
}

export async function deleteReviewById(id: string) {
  const result = await reviewsCollection.deleteOne({ _id: id });
  return result.deletedCount === 1;
}

export default {
  findByOrderId,
  listByListing,
  listByBuyer,
  listAll,
  insertReview,
  deleteReviewById,
};

import { randomUUID } from 'node:crypto';
import { db } from '../../config/db.js';

export interface Review {
  _id: string;
  orderId: string;
  listingId: string;
  listingTitle: string;
  sellerId: string;
  buyerId: string;
  buyerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

const collection = db.collection<Review>('reviews');

export async function findByOrderId(orderId: string) {
  return collection.findOne({ orderId });
}

export async function listByListing(listingId: string) {
  return collection.find({ listingId }).sort({ createdAt: -1 }).toArray();
}

export async function listByBuyer(buyerId: string) {
  return collection.find({ buyerId }).sort({ createdAt: -1 }).toArray();
}

export async function listAll() {
  return collection.find({}).sort({ createdAt: -1 }).toArray();
}

export async function insertReview(input: Omit<Review, '_id' | 'createdAt'>) {
  const doc: Review = {
    _id: `rev-${randomUUID().slice(0, 8)}`,
    ...input,
    createdAt: new Date().toISOString(),
  };
  await collection.insertOne(doc);
  return doc;
}

export async function deleteReviewById(id: string) {
  const result = await collection.deleteOne({ _id: id });
  return result.deletedCount === 1;
}

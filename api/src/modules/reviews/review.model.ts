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

export const reviewsCollection = db.collection<Review>('reviews');

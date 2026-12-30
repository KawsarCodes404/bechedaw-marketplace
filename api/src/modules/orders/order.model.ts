import { db } from '../../config/db.js';

export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
export type PaymentStatus = 'unpaid' | 'paid' | 'failed' | 'refunded';

export interface Order {
  _id: string;
  orderNumber: string;
  listingId: string;
  listingTitle: string;
  listingImage: string;
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  sellerId: string;
  sellerName: string;
  amount: number;
  currency: 'BDT';
  shippingName: string;
  shippingAddress: string;
  shippingPhone: string;
  providerTransactionId: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentValidationId: string | null;
  returnOrigin?: string | null;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export const ordersCollection = db.collection<Order>('orders');

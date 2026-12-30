import { randomUUID } from 'node:crypto';
import type { ClientSession } from 'mongodb';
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
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export const ordersCollection = db.collection<Order>('orders');

export async function createOrder(input: Omit<Order, '_id' | 'orderNumber' | 'providerTransactionId' | 'paymentValidationId' | 'paidAt' | 'shippedAt' | 'deliveredAt' | 'createdAt' | 'updatedAt'>) {
  const now = new Date().toISOString();
  const short = randomUUID().slice(0, 8).toUpperCase();
  const order: Order = {
    _id: `ord-${randomUUID().slice(0, 10)}`,
    orderNumber: `ORD-${short}`,
    ...input,
    providerTransactionId: `txn_${randomUUID().replace(/-/g, '')}`,
    paymentValidationId: null,
    paidAt: null,
    shippedAt: null,
    deliveredAt: null,
    createdAt: now,
    updatedAt: now,
  };
  await ordersCollection.insertOne(order);
  return order;
}

export async function findOrderById(id: string) {
  return ordersCollection.findOne({ _id: id });
}

export async function findOrderByTransactionId(providerTransactionId: string) {
  return ordersCollection.findOne({ providerTransactionId });
}

export async function listOrdersByBuyer(buyerId: string) {
  return ordersCollection.find({ buyerId }).sort({ createdAt: -1 }).toArray();
}

export async function listOrdersBySeller(sellerId: string) {
  return ordersCollection.find({ sellerId }).sort({ createdAt: -1 }).toArray();
}

export async function listAllOrders() {
  return ordersCollection.find({}).sort({ createdAt: -1 }).toArray();
}

export async function updateOrderStatus(
  id: string,
  updates: Partial<Pick<Order, 'status' | 'paymentStatus' | 'paymentValidationId' | 'paidAt' | 'shippedAt' | 'deliveredAt'>>,
  expectedStatus?: OrderStatus,
  session?: ClientSession
) {
  const filter = expectedStatus ? { _id: id, status: expectedStatus } : { _id: id };
  return ordersCollection.findOneAndUpdate(
    filter,
    { $set: { ...updates, updatedAt: new Date().toISOString() } },
    { returnDocument: 'after', ...(session ? { session } : {}) }
  );
}

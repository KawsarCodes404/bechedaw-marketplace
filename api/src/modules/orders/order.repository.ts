import { randomUUID } from 'node:crypto';
import type { ClientSession } from 'mongodb';
import { ordersCollection, type Order, type OrderStatus } from './order.model.js';

export async function createOrder(
  input: Omit<
    Order,
    '_id' | 'orderNumber' | 'providerTransactionId' | 'paymentValidationId' | 'paidAt' | 'shippedAt' | 'deliveredAt' | 'createdAt' | 'updatedAt'
  >
) {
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

export async function setOrderReturnOrigin(id: string, returnOrigin: string) {
  await ordersCollection.updateOne(
    { _id: id },
    { $set: { returnOrigin, updatedAt: new Date().toISOString() } }
  );
}

export default {
  createOrder,
  findOrderById,
  findOrderByTransactionId,
  listOrdersByBuyer,
  listOrdersBySeller,
  listAllOrders,
  updateOrderStatus,
  setOrderReturnOrigin,
};

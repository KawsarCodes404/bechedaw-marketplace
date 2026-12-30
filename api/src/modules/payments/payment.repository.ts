import { randomUUID } from 'node:crypto';
import type { ClientSession } from 'mongodb';
import { paymentsCollection, type PaymentRecord } from './payment.model.js';

export async function insertPayment(
  input: Omit<PaymentRecord, '_id' | 'receivedAt' | 'createdAt'>,
  session?: ClientSession
) {
  const now = new Date().toISOString();
  const doc: PaymentRecord = {
    _id: `pay-${randomUUID().slice(0, 10)}`,
    ...input,
    receivedAt: now,
    createdAt: now,
  };
  await paymentsCollection.insertOne(doc, session ? { session } : undefined);
  return doc;
}

export async function findPaymentByTransactionId(providerTransactionId: string) {
  return paymentsCollection.findOne({ providerTransactionId });
}

export async function listAllPayments() {
  return paymentsCollection.find({}).sort({ receivedAt: -1 }).toArray();
}

export default {
  insertPayment,
  findPaymentByTransactionId,
  listAllPayments,
};

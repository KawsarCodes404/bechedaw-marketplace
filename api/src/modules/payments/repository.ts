import { randomUUID } from 'node:crypto';
import type { ClientSession } from 'mongodb';
import { db } from '../../config/db.js';

export type PaymentRecordStatus = 'succeeded' | 'failed' | 'refunded';

export interface PaymentRecord {
  _id: string;
  orderId: string;
  orderNumber: string;
  listingId: string;
  listingTitle: string;
  buyerId: string;
  buyerName: string;
  provider: 'SSLCOMMERZ';
  providerTransactionId: string;
  providerValidationId: string;
  status: PaymentRecordStatus;
  amount: number;
  currency: 'BDT';
  receivedAt: string;
  createdAt: string;
}

export const paymentsCollection = db.collection<PaymentRecord>('payments');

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

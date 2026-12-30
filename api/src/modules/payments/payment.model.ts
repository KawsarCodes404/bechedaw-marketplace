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

import { randomUUID } from 'node:crypto';
import type { Filter } from 'mongodb';
import { db } from '../../config/db.js';

export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export interface SellerApplication {
  _id: string;
  userId: string;
  userName: string;
  userEmail: string;
  shopName: string;
  description: string;
  location: string;
  phone: string;
  status: ApplicationStatus;
  reviewNote: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

const collection = db.collection<SellerApplication>('sellerApplications');

export async function findById(id: string) {
  return collection.findOne({ _id: id });
}

export async function findPendingByUser(userId: string) {
  return collection.findOne({ userId, status: 'pending' });
}

export async function listByUser(userId: string) {
  return collection.find({ userId }).sort({ createdAt: -1 }).toArray();
}

export async function listAll(status?: ApplicationStatus) {
  const filter: Filter<SellerApplication> = status ? { status } : {};
  return collection.find(filter).sort({ createdAt: -1 }).toArray();
}

export async function createApplication(input: {
  userId: string;
  userName: string;
  userEmail: string;
  shopName: string;
  description: string;
  location: string;
  phone: string;
}) {
  const now = new Date().toISOString();
  const doc: SellerApplication = {
    _id: `app-${randomUUID().slice(0, 8)}`,
    ...input,
    status: 'pending',
    reviewNote: null,
    reviewedBy: null,
    reviewedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  await collection.insertOne(doc);
  return doc;
}

export async function updateReview(
  id: string,
  status: 'approved' | 'rejected',
  reviewedBy: string,
  reviewNote: string | null
) {
  const now = new Date().toISOString();
  return collection.findOneAndUpdate(
    { _id: id },
    { $set: { status, reviewedBy, reviewNote, reviewedAt: now, updatedAt: now } },
    { returnDocument: 'after' }
  );
}

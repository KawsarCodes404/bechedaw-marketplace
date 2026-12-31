import { randomUUID } from 'node:crypto';
import type { Filter } from 'mongodb';
import {
  sellerApplicationsCollection,
  type ApplicationStatus,
  type SellerApplication,
} from './seller-application.model.js';

export async function findById(id: string) {
  return sellerApplicationsCollection.findOne({ _id: id });
}

export async function findPendingByUser(userId: string) {
  return sellerApplicationsCollection.findOne({ userId, status: 'pending' });
}

export async function listByUser(userId: string) {
  return sellerApplicationsCollection.find({ userId }).sort({ createdAt: -1 }).toArray();
}

export async function listAll(status?: ApplicationStatus) {
  const filter: Filter<SellerApplication> = status ? { status } : {};
  return sellerApplicationsCollection.find(filter).sort({ createdAt: -1 }).toArray();
}

export async function createApplication(input: {
  userId: string;
  userName: string;
  userEmail: string;
  shopName: string;
  description: string;
  location: string;
  phone: string;
  nidOrDocument?: string | null;
}) {
  const now = new Date().toISOString();
  const doc: SellerApplication = {
    _id: `app-${randomUUID().slice(0, 8)}`,
    ...input,
    nidOrDocument: input.nidOrDocument ?? null,
    status: 'pending',
    reviewNote: null,
    reviewedBy: null,
    reviewedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  await sellerApplicationsCollection.insertOne(doc);
  return doc;
}

export async function updateReview(
  id: string,
  status: 'approved' | 'rejected',
  reviewedBy: string,
  reviewNote: string | null
) {
  const now = new Date().toISOString();
  return sellerApplicationsCollection.findOneAndUpdate(
    { _id: id },
    { $set: { status, reviewedBy, reviewNote, reviewedAt: now, updatedAt: now } },
    { returnDocument: 'after' }
  );
}

export default {
  findById,
  findPendingByUser,
  listByUser,
  listAll,
  createApplication,
  updateReview,
};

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
  nidOrDocument?: string | null;
  status: ApplicationStatus;
  reviewNote: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export const sellerApplicationsCollection = db.collection<SellerApplication>('sellerApplications');

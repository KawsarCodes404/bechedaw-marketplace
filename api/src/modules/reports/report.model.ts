import { db } from '../../config/db.js';

export type ReportStatus = 'pending' | 'resolved' | 'dismissed';

export interface Report {
  _id: string;
  listingId: string;
  listingTitle: string;
  reporterId: string;
  reporterName: string;
  reason: string;
  details: string;
  status: ReportStatus;
  createdAt: string;
  updatedAt: string;
}

export const reportsCollection = db.collection<Report>('reports');

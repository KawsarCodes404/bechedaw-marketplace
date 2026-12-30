import { randomUUID } from 'node:crypto';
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

const collection = db.collection<Report>('reports');

export async function createReport(input: Omit<Report, '_id' | 'status' | 'createdAt' | 'updatedAt'>) {
  const now = new Date().toISOString();
  const doc: Report = {
    _id: `rep-${randomUUID().slice(0, 8)}`,
    ...input,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };
  await collection.insertOne(doc);
  return doc;
}

export async function listReports() {
  return collection.find({}).sort({ createdAt: -1 }).toArray();
}

export async function updateReportStatus(id: string, status: ReportStatus) {
  return collection.findOneAndUpdate(
    { _id: id },
    { $set: { status, updatedAt: new Date().toISOString() } },
    { returnDocument: 'after' }
  );
}

import { randomUUID } from 'node:crypto';
import { reportsCollection, type Report, type ReportStatus } from './report.model.js';

export async function createReport(input: Omit<Report, '_id' | 'status' | 'createdAt' | 'updatedAt'>) {
  const now = new Date().toISOString();
  const doc: Report = {
    _id: `rep-${randomUUID().slice(0, 8)}`,
    ...input,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };
  await reportsCollection.insertOne(doc);
  return doc;
}

export async function listReports() {
  return reportsCollection.find({}).sort({ createdAt: -1 }).toArray();
}

export async function updateReportStatus(id: string, status: ReportStatus) {
  return reportsCollection.findOneAndUpdate(
    { _id: id },
    { $set: { status, updatedAt: new Date().toISOString() } },
    { returnDocument: 'after' }
  );
}

export default {
  createReport,
  listReports,
  updateReportStatus,
};

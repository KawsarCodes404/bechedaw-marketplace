import type { SessionUserInfo } from '../../middleware/require-role.js';
import catalogRepository from '../catalog/catalog.repository.js';
import type { ReportStatus } from './report.model.js';
import reportRepository from './report.repository.js';

export async function submitReport(user: SessionUserInfo, body: Record<string, unknown>) {
  const listingId = typeof body.listingId === 'string' ? body.listingId.trim() : '';
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  const details = typeof body.details === 'string' ? body.details.trim() : '';
  if (!listingId || !reason) {
    return { status: 'invalid' as const, message: 'Listing id and reason are required.' };
  }
  const listing = await catalogRepository.getListingAnyStatus(listingId);
  if (!listing) {
    return { status: 'not_found' as const };
  }
  const report = await reportRepository.createReport({
    listingId: listing._id,
    listingTitle: listing.title,
    reporterId: user.id,
    reporterName: user.name,
    reason: reason.slice(0, 120),
    details: details.slice(0, 600),
  });
  return { status: 'created' as const, report };
}

export async function listAllReports() {
  return reportRepository.listReports();
}

export async function reviewReport(id: string, status: unknown) {
  if (status !== 'pending' && status !== 'resolved' && status !== 'dismissed') {
    return { status: 'invalid' as const, message: 'Status must be pending, resolved, or dismissed.' };
  }
  const report = await reportRepository.updateReportStatus(id, status as ReportStatus);
  if (!report) {
    return { status: 'not_found' as const };
  }
  return { status: 'updated' as const, report };
}

export default {
  submitReport,
  listAllReports,
  reviewReport,
};

import { Router } from 'express';
import { sendError } from '../../lib/http-error.js';
import { getSessionUser, requireAuth, requireRole } from '../../middleware/require-role.js';
import { getListingAnyStatus } from '../catalog/repository.js';
import { createReport, listReports, updateReportStatus, type ReportStatus } from './repository.js';

export const reportRouter = Router();
reportRouter.use(requireAuth());

reportRouter.post('/', async (req, res) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const listingId = typeof body.listingId === 'string' ? body.listingId.trim() : '';
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  const details = typeof body.details === 'string' ? body.details.trim() : '';
  if (!listingId || !reason) {
    sendError(res, 400, 'VALIDATION_ERROR', 'Listing id and reason are required.');
    return;
  }
  const listing = await getListingAnyStatus(listingId);
  if (!listing) {
    sendError(res, 404, 'NOT_FOUND', 'Listing not found.');
    return;
  }
  const report = await createReport({
    listingId: listing._id,
    listingTitle: listing.title,
    reporterId: user.id,
    reporterName: user.name,
    reason: reason.slice(0, 120),
    details: details.slice(0, 600),
  });
  res.status(201).json({ data: report });
});

export const adminReportRouter = Router();
adminReportRouter.use(requireRole('admin'));

adminReportRouter.get('/', async (_req, res) => {
  const items = await listReports();
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: items });
});

adminReportRouter.patch('/:id', async (req, res) => {
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const status = body.status;
  if (status !== 'pending' && status !== 'resolved' && status !== 'dismissed') {
    sendError(res, 400, 'VALIDATION_ERROR', 'Status must be pending, resolved, or dismissed.');
    return;
  }
  const updated = await updateReportStatus(String(req.params.id || '').trim(), status as ReportStatus);
  if (!updated) {
    sendError(res, 404, 'NOT_FOUND', 'Report not found.');
    return;
  }
  res.json({ data: updated });
});

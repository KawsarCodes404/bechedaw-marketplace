import type { Request, Response } from 'express';
import { sendError } from '../../lib/http-error.js';
import { getSessionUser } from '../../middleware/require-role.js';
import reportService from './report.service.js';

const createReport = async (req: Request, res: Response) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const result = await reportService.submitReport(user, body);
  if (result.status === 'invalid') {
    sendError(res, 400, 'VALIDATION_ERROR', result.message);
    return;
  }
  if (result.status === 'not_found') {
    sendError(res, 404, 'NOT_FOUND', 'Listing not found.');
    return;
  }
  res.status(201).json({ data: result.report });
};

const listReports = async (_req: Request, res: Response) => {
  const items = await reportService.listAllReports();
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: items });
};

const updateReport = async (req: Request, res: Response) => {
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const result = await reportService.reviewReport(String(req.params.id || '').trim(), body.status);
  if (result.status === 'invalid') {
    sendError(res, 400, 'VALIDATION_ERROR', result.message);
    return;
  }
  if (result.status === 'not_found') {
    sendError(res, 404, 'NOT_FOUND', 'Report not found.');
    return;
  }
  res.json({ data: result.report });
};

export default {
  createReport,
  listReports,
  updateReport,
};

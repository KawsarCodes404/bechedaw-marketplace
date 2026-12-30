import type { Request, Response } from 'express';
import { sendError } from '../../lib/http-error.js';
import { getSessionUser } from '../../middleware/require-role.js';
import analyticsService from './analytics.service.js';

const getUserDashboard = async (_req: Request, res: Response) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const data = await analyticsService.dashboardAnalytics({ kind: 'user', id: user.id });
  res.setHeader('Cache-Control', 'no-store');
  res.json(data);
};

const getSellerDashboard = async (_req: Request, res: Response) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const data = await analyticsService.dashboardAnalytics({ kind: 'seller', id: user.id });
  res.setHeader('Cache-Control', 'no-store');
  res.json(data);
};

const getAdminDashboard = async (_req: Request, res: Response) => {
  const data = await analyticsService.dashboardAnalytics({ kind: 'admin' });
  res.setHeader('Cache-Control', 'no-store');
  res.json(data);
};

export default {
  getUserDashboard,
  getSellerDashboard,
  getAdminDashboard,
};

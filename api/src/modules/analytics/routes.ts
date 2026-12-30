import { Router } from 'express';
import { sendError } from '../../lib/http-error.js';
import { getSessionUser, requireAuth, requireRole } from '../../middleware/require-role.js';
import { dashboardAnalytics } from './service.js';

export const dashboardRouter = Router();

dashboardRouter.get('/user', requireAuth(), async (_req, res) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const data = await dashboardAnalytics({ kind: 'user', id: user.id });
  res.setHeader('Cache-Control', 'no-store');
  res.json(data);
});

dashboardRouter.get('/seller', requireRole('seller', 'admin'), async (_req, res) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const data = await dashboardAnalytics({ kind: 'seller', id: user.id });
  res.setHeader('Cache-Control', 'no-store');
  res.json(data);
});

dashboardRouter.get('/admin', requireRole('admin'), async (_req, res) => {
  const data = await dashboardAnalytics({ kind: 'admin' });
  res.setHeader('Cache-Control', 'no-store');
  res.json(data);
});

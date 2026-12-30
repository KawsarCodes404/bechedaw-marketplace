import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/require-role.js';
import reportController from './report.controller.js';

export const reportRouter = Router();
reportRouter.use(requireAuth());
reportRouter.post('/', reportController.createReport);

export const adminReportRouter = Router();
adminReportRouter.use(requireRole('admin'));
adminReportRouter.get('/', reportController.listReports);
adminReportRouter.patch('/:id', reportController.updateReport);

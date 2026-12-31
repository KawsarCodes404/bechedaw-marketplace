import { Router } from 'express';
import { requireApprovedSeller, requireRole } from '../../middleware/require-role.js';
import catalogController from './catalog.controller.js';

export const catalogRouter = Router();
catalogRouter.get('/categories', catalogController.getCategories);
catalogRouter.get('/category-summaries', catalogController.getCategorySummaries);
catalogRouter.get('/listings', catalogController.getListings);
catalogRouter.get('/listings/:id', catalogController.getListingById);

export const sellerListingRouter = Router();
sellerListingRouter.use(requireApprovedSeller());
sellerListingRouter.get('/', catalogController.listMyListings);
sellerListingRouter.get('/:id', catalogController.getMyListingById);
sellerListingRouter.post('/', catalogController.createSellerListing);
sellerListingRouter.patch('/:id', catalogController.updateSellerListing);
sellerListingRouter.delete('/:id', catalogController.deleteSellerListing);

export const adminListingRouter = Router();
adminListingRouter.use(requireRole('admin'));
adminListingRouter.get('/', catalogController.listAdminListings);
adminListingRouter.patch('/:id/status', catalogController.updateAdminListingStatus);
adminListingRouter.delete('/:id', catalogController.deleteAdminListing);

export const adminCategoryRouter = Router();
adminCategoryRouter.use(requireRole('admin'));
adminCategoryRouter.get('/', catalogController.listAdminCategories);
adminCategoryRouter.post('/', catalogController.createAdminCategory);
adminCategoryRouter.patch('/:id', catalogController.updateAdminCategory);
adminCategoryRouter.delete('/:id', catalogController.deleteAdminCategory);

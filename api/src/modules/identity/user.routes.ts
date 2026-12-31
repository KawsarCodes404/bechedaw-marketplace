import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/require-role.js';
import userController from './user.controller.js';

export const meRouter = Router();

meRouter.use(requireAuth());
meRouter.get('/', userController.getMe);
meRouter.patch('/', userController.updateMe);
meRouter.get('/wishlist', userController.getWishlist);
meRouter.post('/wishlist/:listingId', userController.toggleWishlist);

export const adminUserRouter = Router();

adminUserRouter.use(requireRole('admin'));
adminUserRouter.get('/', userController.listUsers);
adminUserRouter.patch('/:userId/role', userController.changeRole);
adminUserRouter.patch('/:userId/ban', userController.updateBanStatus);

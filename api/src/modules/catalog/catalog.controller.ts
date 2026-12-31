import type { Request, Response } from 'express';
import { sendError } from '../../lib/http-error.js';
import { getSessionUser } from '../../middleware/require-role.js';
import catalogService from './catalog.service.js';

const getCategories = async (_req: Request, res: Response) => {
  res.json(await catalogService.listPublicCategories());
};

const getCategorySummaries = async (_req: Request, res: Response) => {
  res.json(await catalogService.getCategorySummaries());
};

const getListings = async (req: Request, res: Response) => {
  const str = (key: string) =>
    typeof req.query[key] === 'string' ? (req.query[key] as string).trim().slice(0, 100) : undefined;
  const num = (key: string) => {
    const value = str(key);
    return value && Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : undefined;
  };
  res.json(
    await catalogService.browseCatalog({
      q: str('q'),
      category: str('category'),
      condition: str('condition'),
      location: str('location'),
      min: num('min'),
      max: num('max'),
      sort: str('sort'),
      featured: str('featured') === 'true',
      page: Math.max(1, Math.floor(num('page') || 1)),
      limit: Math.min(100, Math.max(1, Math.floor(num('limit') || 8))),
    })
  );
};

const getListingById = async (req: Request, res: Response) => {
  const listing = await catalogService.getPublicListing(String(req.params.id || '').trim());
  if (!listing) {
    res.status(404).json({ message: 'Listing not found' });
    return;
  }
  res.json(listing);
};

const listMyListings = async (_req: Request, res: Response) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const items = await catalogService.getSellerListings(user.id);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: items });
};

const getMyListingById = async (req: Request, res: Response) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const result = await catalogService.getSellerListingById(String(req.params.id || '').trim(), user);
  if (result.status === 'not_found') {
    sendError(res, 404, 'NOT_FOUND', 'Listing not found.');
    return;
  }
  if (result.status === 'forbidden') {
    sendError(res, 403, 'FORBIDDEN', 'You can only view your own listings.');
    return;
  }
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: result.listing });
};

const createSellerListing = async (req: Request, res: Response) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const result = await catalogService.submitListing(user, body);
  if (result.status === 'invalid') {
    sendError(res, 400, 'VALIDATION_ERROR', result.message);
    return;
  }
  res.status(201).json({ data: result.listing });
};

const updateSellerListing = async (req: Request, res: Response) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const result = await catalogService.editSellerListing(String(req.params.id || '').trim(), user, body);
  if (result.status === 'not_found') {
    sendError(res, 404, 'NOT_FOUND', 'Listing not found.');
    return;
  }
  if (result.status === 'forbidden') {
    sendError(res, 403, 'FORBIDDEN', result.message);
    return;
  }
  if (result.status === 'sold') {
    sendError(res, 409, 'LISTING_SOLD', 'Sold listings cannot be edited.');
    return;
  }
  if (result.status === 'invalid') {
    sendError(res, 400, 'VALIDATION_ERROR', result.message);
    return;
  }
  res.json({ data: result.listing });
};

const deleteSellerListing = async (req: Request, res: Response) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const result = await catalogService.removeSellerListing(String(req.params.id || '').trim(), user);
  if (result.status === 'not_found') {
    sendError(res, 404, 'NOT_FOUND', 'Listing not found.');
    return;
  }
  if (result.status === 'forbidden') {
    sendError(res, 403, 'FORBIDDEN', result.message);
    return;
  }
  if (result.status === 'sold') {
    sendError(res, 409, 'LISTING_SOLD', 'Sold listings cannot be deleted.');
    return;
  }
  res.json({ deleted: true });
};

const listAdminListings = async (req: Request, res: Response) => {
  const status = typeof req.query.status === 'string' && req.query.status.trim() ? req.query.status.trim() : undefined;
  const items = await catalogService.listListingsForAdmin(status);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: items });
};

const updateAdminListingStatus = async (req: Request, res: Response) => {
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const result = await catalogService.moderateListing(String(req.params.id || '').trim(), body);
  if (result.status === 'not_found') {
    sendError(res, 404, 'NOT_FOUND', 'Listing not found.');
    return;
  }
  if (result.status === 'invalid') {
    sendError(res, 400, 'VALIDATION_ERROR', result.message);
    return;
  }
  res.json({ data: result.listing });
};

const deleteAdminListing = async (req: Request, res: Response) => {
  const deleted = await catalogService.removeListingAsAdmin(String(req.params.id || '').trim());
  if (!deleted) {
    sendError(res, 404, 'NOT_FOUND', 'Listing not found.');
    return;
  }
  res.json({ deleted: true });
};

const listAdminCategories = async (_req: Request, res: Response) => {
  const items = await catalogService.listCategoriesForAdmin();
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: items });
};

const createAdminCategory = async (req: Request, res: Response) => {
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const result = await catalogService.addCategory(body);
  if (result.status === 'invalid') {
    sendError(res, 400, 'VALIDATION_ERROR', result.message);
    return;
  }
  if (result.status === 'duplicate') {
    sendError(res, 409, 'DUPLICATE', 'A category with that identifier already exists.');
    return;
  }
  res.status(201).json({ data: result.category });
};

const updateAdminCategory = async (req: Request, res: Response) => {
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const updated = await catalogService.editCategory(String(req.params.id || '').trim(), body);
  if (!updated) {
    sendError(res, 404, 'NOT_FOUND', 'Category not found.');
    return;
  }
  res.json({ data: updated });
};

const deleteAdminCategory = async (req: Request, res: Response) => {
  const deleted = await catalogService.removeCategory(String(req.params.id || '').trim());
  if (deleted === 'in_use') {
    sendError(res, 409, 'CATEGORY_IN_USE', 'This category has listings. Hide it instead.');
    return;
  }
  if (deleted === 'not_found') {
    sendError(res, 404, 'NOT_FOUND', 'Category not found.');
    return;
  }
  res.json({ deleted: true });
};

export default {
  getCategorySummaries,
  getCategories,
  getListings,
  getListingById,
  listMyListings,
  getMyListingById,
  createSellerListing,
  updateSellerListing,
  deleteSellerListing,
  listAdminListings,
  updateAdminListingStatus,
  deleteAdminListing,
  listAdminCategories,
  createAdminCategory,
  updateAdminCategory,
  deleteAdminCategory,
};

import { Router } from 'express';
import { sendError } from '../../lib/http-error.js';
import { getSessionUser, requireRole } from '../../middleware/require-role.js';
import type { Listing } from './seed.js';
import {
  createCategory,
  createListing,
  deleteCategory,
  deleteListing,
  getAllCategories,
  getCategories,
  getListing,
  getListingAnyStatus,
  incrementListingViews,
  listAllListings,
  listCatalog,
  listListingsBySeller,
  updateCategory,
  updateListing,
} from './repository.js';

const CONDITIONS = ['new', 'like-new', 'used', 'refurbished'] as const;
const LISTING_STATUSES = ['approved', 'pending', 'rejected', 'sold', 'active'] as const;

function sanitizeListingInput(body: Record<string, unknown>) {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const categoryId = typeof body.categoryId === 'string' ? body.categoryId.trim() : '';
  const location = typeof body.location === 'string' ? body.location.trim() : '';
  const condition = typeof body.condition === 'string' ? body.condition.trim() : '';
  const price = Number(body.price);
  const rawImages = Array.isArray(body.images)
    ? body.images
    : typeof body.image === 'string' && body.image.trim()
      ? [body.image.trim()]
      : [];
  const images = rawImages
    .filter((v): v is string => typeof v === 'string' && (v.startsWith('/') || /^https?:\/\//i.test(v)))
    .map((v) => v.trim())
    .slice(0, 6);

  if (title.length < 3 || title.length > 120) return { error: 'Title must be between 3 and 120 characters.' };
  if (description.length < 10 || description.length > 2000) return { error: 'Description must be between 10 and 2000 characters.' };
  if (!categoryId) return { error: 'Choose a category.' };
  if (!location || location.length > 80) return { error: 'Enter a valid location.' };
  if (!(CONDITIONS as readonly string[]).includes(condition)) return { error: 'Choose a valid condition.' };
  if (!Number.isFinite(price) || price <= 0 || price > 10_000_000) return { error: 'Enter a valid price in BDT.' };

  return {
    data: {
      title,
      description,
      categoryId,
      location,
      condition: condition as Listing['condition'],
      price: Math.round(price),
      images: images.length ? images : ['/images/chair.jpg'],
    },
  };
}

export const catalogRouter = Router();

catalogRouter.get('/categories', async (_req, res) => res.json(await getCategories()));

catalogRouter.get('/listings', async (req, res) => {
  const str = (key: string) => (typeof req.query[key] === 'string' ? (req.query[key] as string).trim().slice(0, 100) : undefined);
  const num = (key: string) => {
    const value = str(key);
    return value && Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : undefined;
  };
  res.json(
    await listCatalog({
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
});

catalogRouter.get('/listings/:id', async (req, res) => {
  const listing = await getListing(req.params.id);
  if (!listing) {
    res.status(404).json({ message: 'Listing not found' });
    return;
  }
  void incrementListingViews(req.params.id).catch(() => {});
  res.json(listing);
});

export const sellerListingRouter = Router();
sellerListingRouter.use(requireRole('seller', 'admin'));

sellerListingRouter.get('/', async (_req, res) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const items = await listListingsBySeller(user.id);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: items });
});

sellerListingRouter.post('/', async (req, res) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const parsed = sanitizeListingInput(body);
  if ('error' in parsed) {
    sendError(res, 400, 'VALIDATION_ERROR', parsed.error || 'Invalid listing.');
    return;
  }
  const listing = await createListing({
    ...parsed.data,
    sellerId: user.id,
    sellerName: user.name,
    status: user.role === 'admin' ? 'approved' : 'pending',
    isFeatured: user.role === 'admin' ? Boolean(body.isFeatured) : false,
  });
  res.status(201).json({ data: listing });
});

sellerListingRouter.patch('/:id', async (req, res) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const id = String(req.params.id || '').trim();
  const existing = await getListingAnyStatus(id);
  if (!existing) {
    sendError(res, 404, 'NOT_FOUND', 'Listing not found.');
    return;
  }
  if (user.role !== 'admin' && existing.sellerId !== user.id) {
    sendError(res, 403, 'FORBIDDEN', 'You can only edit your own listings.');
    return;
  }
  if (existing.status === 'sold' && user.role !== 'admin') {
    sendError(res, 409, 'LISTING_SOLD', 'Sold listings cannot be edited.');
    return;
  }
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const parsed = sanitizeListingInput({ ...existing, ...body });
  if ('error' in parsed) {
    sendError(res, 400, 'VALIDATION_ERROR', parsed.error || 'Invalid listing.');
    return;
  }
  const updated = await updateListing(id, {
    ...parsed.data,
    status: user.role === 'admin' ? existing.status : 'pending',
  });
  res.json({ data: updated });
});

sellerListingRouter.delete('/:id', async (req, res) => {
  const user = getSessionUser(res);
  if (!user) {
    sendError(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return;
  }
  const id = String(req.params.id || '').trim();
  const existing = await getListingAnyStatus(id);
  if (!existing) {
    sendError(res, 404, 'NOT_FOUND', 'Listing not found.');
    return;
  }
  if (user.role !== 'admin' && existing.sellerId !== user.id) {
    sendError(res, 403, 'FORBIDDEN', 'You can only delete your own listings.');
    return;
  }
  if (existing.status === 'sold' && user.role !== 'admin') {
    sendError(res, 409, 'LISTING_SOLD', 'Sold listings cannot be deleted.');
    return;
  }
  await deleteListing(id);
  res.json({ deleted: true });
});

export const adminListingRouter = Router();
adminListingRouter.use(requireRole('admin'));

adminListingRouter.get('/', async (req, res) => {
  const status = typeof req.query.status === 'string' && req.query.status.trim() ? req.query.status.trim() : undefined;
  const items = await listAllListings(status);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: items });
});

adminListingRouter.patch('/:id/status', async (req, res) => {
  const id = String(req.params.id || '').trim();
  const existing = await getListingAnyStatus(id);
  if (!existing) {
    sendError(res, 404, 'NOT_FOUND', 'Listing not found.');
    return;
  }
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const updates: Partial<Omit<Listing, '_id' | 'createdAt'>> = {};

  if (body.status !== undefined) {
    if (typeof body.status !== 'string' || !(LISTING_STATUSES as readonly string[]).includes(body.status)) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Invalid listing status.');
      return;
    }
    updates.status = body.status as Listing['status'];
  }
  if (body.isFeatured !== undefined) {
    updates.isFeatured = Boolean(body.isFeatured);
  }
  const updated = await updateListing(id, updates);
  res.json({ data: updated });
});

adminListingRouter.delete('/:id', async (req, res) => {
  const deleted = await deleteListing(String(req.params.id || '').trim());
  if (!deleted) {
    sendError(res, 404, 'NOT_FOUND', 'Listing not found.');
    return;
  }
  res.json({ deleted: true });
});

export const adminCategoryRouter = Router();
adminCategoryRouter.use(requireRole('admin'));

adminCategoryRouter.get('/', async (_req, res) => {
  const items = await getAllCategories();
  res.setHeader('Cache-Control', 'no-store');
  res.json({ data: items });
});

adminCategoryRouter.post('/', async (req, res) => {
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const image = typeof body.image === 'string' && body.image.trim() ? body.image.trim() : '/images/chair.jpg';
  const rawSlug = typeof body._id === 'string' && body._id.trim() ? body._id.trim() : name;
  const slug = rawSlug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!name || !slug) {
    sendError(res, 400, 'VALIDATION_ERROR', 'Category name is required.');
    return;
  }
  try {
    const created = await createCategory({ _id: slug, name, description: description || 'Marketplace category', image, isActive: true });
    res.status(201).json({ data: created });
  } catch {
    sendError(res, 409, 'DUPLICATE', 'A category with that identifier already exists.');
  }
});

adminCategoryRouter.patch('/:id', async (req, res) => {
  const id = String(req.params.id || '').trim();
  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const updates: { name?: string; description?: string; image?: string; isActive?: boolean } = {};
  if (typeof body.name === 'string' && body.name.trim()) updates.name = body.name.trim();
  if (typeof body.description === 'string') updates.description = body.description.trim();
  if (typeof body.image === 'string' && body.image.trim()) updates.image = body.image.trim();
  if (typeof body.isActive === 'boolean') updates.isActive = body.isActive;
  const updated = await updateCategory(id, updates);
  if (!updated) {
    sendError(res, 404, 'NOT_FOUND', 'Category not found.');
    return;
  }
  res.json({ data: updated });
});

adminCategoryRouter.delete('/:id', async (req, res) => {
  const deleted = await deleteCategory(String(req.params.id || '').trim());
  if (!deleted) {
    sendError(res, 404, 'NOT_FOUND', 'Category not found.');
    return;
  }
  res.json({ deleted: true });
});

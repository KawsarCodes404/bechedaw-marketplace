import type { SessionUserInfo } from '../../middleware/require-role.js';
import {
  CONDITIONS,
  LISTING_STATUSES,
  type CatalogQuery,
  type Listing,
  type ListingInput,
} from './catalog.model.js';
import catalogRepository from './catalog.repository.js';

function sanitizeListingInput(body: Record<string, unknown>): { data: ListingInput } | { error: string } {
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

export async function browseCatalog(query: CatalogQuery) {
  return catalogRepository.listCatalog(query);
}

export async function getPublicListing(id: string) {
  const listing = await catalogRepository.getListing(id);
  if (listing) {
    void catalogRepository.incrementListingViews(id).catch(() => {});
  }
  return listing;
}

export async function listPublicCategories() {
  return catalogRepository.getCategories();
}

export const getCategorySummaries = catalogRepository.getCategorySummaries;

export async function getSellerListings(sellerId: string) {
  return catalogRepository.listListingsBySeller(sellerId);
}

export async function getSellerListingById(id: string, user: SessionUserInfo) {
  const existing = await catalogRepository.getListingAnyStatus(id);
  if (!existing) return { status: 'not_found' as const };
  if (user.role !== 'admin' && existing.sellerId !== user.id) {
    return { status: 'forbidden' as const };
  }
  return { status: 'found' as const, listing: existing };
}

export async function submitListing(user: SessionUserInfo, body: Record<string, unknown>) {
  const parsed = sanitizeListingInput(body);
  if ('error' in parsed) {
    return { status: 'invalid' as const, message: parsed.error };
  }
  const listing = await catalogRepository.createListing({
    ...parsed.data,
    sellerId: user.id,
    sellerName: user.name,
    status: user.role === 'admin' ? 'approved' : 'pending',
    isFeatured: user.role === 'admin' ? Boolean(body.isFeatured) : false,
  });
  return { status: 'created' as const, listing };
}

export async function editSellerListing(id: string, user: SessionUserInfo, body: Record<string, unknown>) {
  const existing = await catalogRepository.getListingAnyStatus(id);
  if (!existing) return { status: 'not_found' as const };
  if (user.role !== 'admin' && existing.sellerId !== user.id) {
    return { status: 'forbidden' as const, message: 'You can only edit your own listings.' };
  }
  if (existing.status === 'sold' && user.role !== 'admin') {
    return { status: 'sold' as const };
  }
  const parsed = sanitizeListingInput({ ...existing, ...body });
  if ('error' in parsed) {
    return { status: 'invalid' as const, message: parsed.error };
  }
  const listing = await catalogRepository.updateListing(id, {
    ...parsed.data,
    status: user.role === 'admin' ? existing.status : 'pending',
  });
  return { status: 'updated' as const, listing };
}

export async function removeSellerListing(id: string, user: SessionUserInfo) {
  const existing = await catalogRepository.getListingAnyStatus(id);
  if (!existing) return { status: 'not_found' as const };
  if (user.role !== 'admin' && existing.sellerId !== user.id) {
    return { status: 'forbidden' as const, message: 'You can only delete your own listings.' };
  }
  if (existing.status === 'sold' && user.role !== 'admin') {
    return { status: 'sold' as const };
  }
  await catalogRepository.deleteListing(id);
  return { status: 'deleted' as const };
}

export async function listListingsForAdmin(status?: string) {
  return catalogRepository.listAllListings(status);
}

export async function moderateListing(id: string, body: Record<string, unknown>) {
  const existing = await catalogRepository.getListingAnyStatus(id);
  if (!existing) return { status: 'not_found' as const };
  const updates: Partial<Omit<Listing, '_id' | 'createdAt'>> = {};

  if (body.status !== undefined) {
    if (typeof body.status !== 'string' || !(LISTING_STATUSES as readonly string[]).includes(body.status)) {
      return { status: 'invalid' as const, message: 'Invalid listing status.' };
    }
    updates.status = body.status as Listing['status'];
  }
  if (body.isFeatured !== undefined) {
    updates.isFeatured = Boolean(body.isFeatured);
  }
  const listing = await catalogRepository.updateListing(id, updates);
  return { status: 'updated' as const, listing };
}

export async function removeListingAsAdmin(id: string) {
  return catalogRepository.deleteListing(id);
}

export async function listCategoriesForAdmin() {
  return catalogRepository.getAllCategories();
}

export async function addCategory(body: Record<string, unknown>) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const image = typeof body.image === 'string' && body.image.trim() ? body.image.trim() : '/images/chair.jpg';
  const rawSlug = typeof body._id === 'string' && body._id.trim() ? body._id.trim() : name;
  const slug = rawSlug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!name || !slug) {
    return { status: 'invalid' as const, message: 'Category name is required.' };
  }
  try {
    const category = await catalogRepository.createCategory({
      _id: slug,
      name,
      description: description || 'Marketplace category',
      image,
      isActive: true,
    });
    return { status: 'created' as const, category };
  } catch {
    return { status: 'duplicate' as const };
  }
}

export async function editCategory(id: string, body: Record<string, unknown>) {
  const updates: { name?: string; description?: string; image?: string; isActive?: boolean } = {};
  if (typeof body.name === 'string' && body.name.trim()) updates.name = body.name.trim();
  if (typeof body.description === 'string') updates.description = body.description.trim();
  if (typeof body.image === 'string' && body.image.trim()) updates.image = body.image.trim();
  if (typeof body.isActive === 'boolean') updates.isActive = body.isActive;
  const category = await catalogRepository.updateCategory(id, updates);
  return category;
}

export async function removeCategory(id: string) {
  if (await catalogRepository.countCategoryListings(id)) return 'in_use' as const;
  return await catalogRepository.deleteCategory(id) ? 'deleted' as const : 'not_found' as const;
}

export default {
  getCategorySummaries,
  browseCatalog,
  getPublicListing,
  listPublicCategories,
  getSellerListings,
  getSellerListingById,
  submitListing,
  editSellerListing,
  removeSellerListing,
  listListingsForAdmin,
  moderateListing,
  removeListingAsAdmin,
  listCategoriesForAdmin,
  addCategory,
  editCategory,
  removeCategory,
};

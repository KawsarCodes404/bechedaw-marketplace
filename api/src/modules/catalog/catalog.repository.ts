import { randomUUID } from 'node:crypto';
import type { ClientSession, Filter } from 'mongodb';
import { getDatabase } from '../../config/db.js';
import { categories, seedListings } from './seed.js';
import type { CatalogQuery, CategoryDoc, Listing } from './catalog.model.js';

const escapeRegex = (value: string) =>
  Array.from(value, (char) => ('.*+?^${}()|[]\\'.includes(char) ? String.fromCharCode(92) + char : char)).join('');

export async function getCategorySummaries() {
  const db = getDatabase();
  if (!db) {
    return categories.map(category => {
      const listings = seedListings.filter(item => item.categoryId === category._id && ['approved', 'active'].includes(item.status || ''));
      return { categoryId: category._id, count: listings.length, lowestPrice: listings.length ? Math.min(...listings.map(item => item.price)) : null };
    });
  }
  return db.collection<Listing>('listings').aggregate<{ categoryId: string; count: number; lowestPrice: number }>([
    { $match: { status: { $in: ['approved', 'active'] } } },
    { $group: { _id: '$categoryId', count: { $sum: 1 }, lowestPrice: { $min: '$price' } } },
    { $project: { _id: 0, categoryId: '$_id', count: 1, lowestPrice: 1 } },
  ]).toArray();
}

export async function listCatalog(query: CatalogQuery) {
  const db = getDatabase();
  const { q, category, condition, location, min, max, sort, featured, page, limit } = query;
  if (db) {
    const filter: Filter<Listing> = { status: { $in: ['approved', 'active'] } };
    if (q) filter.$or = ['title', 'description'].map((field) => ({ [field]: { $regex: escapeRegex(q), $options: 'i' } }));
    if (category) filter.categoryId = category;
    if (featured) filter.isFeatured = true;
    if (condition) filter.condition = condition as Listing['condition'];
    if (location) filter.location = { $regex: escapeRegex(location), $options: 'i' };
    if (min !== undefined || max !== undefined) {
      filter.price = {
        ...(min !== undefined ? { $gte: min } : {}),
        ...(max !== undefined ? { $lte: max } : {}),
      };
    }
    const ordering: Record<string, 1 | -1> =
      sort === 'price-asc' ? { price: 1 } : sort === 'price-desc' ? { price: -1 } : sort === 'popular' ? { views: -1 } : { createdAt: -1 };
    const collection = db.collection<Listing>('listings');
    const [items, total] = await Promise.all([
      collection.find(filter).sort({ ...ordering, _id: 1 }).skip((page - 1) * limit).limit(limit).toArray(),
      collection.countDocuments(filter),
    ]);
    return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
  }
  let items = seedListings.filter(
    (x) =>
      (!featured || x.isFeatured) &&
      (!q || (x.title + ' ' + x.description).toLowerCase().includes(q.toLowerCase())) &&
      (!category || x.categoryId === category) &&
      (!condition || x.condition === condition) &&
      (!location || x.location.toLowerCase().includes(location.toLowerCase())) &&
      (min === undefined || x.price >= min) &&
      (max === undefined || x.price <= max)
  );
  items = [...items].sort((a, b) =>
    sort === 'price-asc'
      ? a.price - b.price
      : sort === 'price-desc'
        ? b.price - a.price
        : sort === 'popular'
          ? b.views - a.views
          : b.createdAt.localeCompare(a.createdAt)
  );
  return { items: items.slice((page - 1) * limit, page * limit), total: items.length, page, pages: Math.max(1, Math.ceil(items.length / limit)) };
}

export async function getListing(id: string) {
  const db = getDatabase();
  if (!db) return seedListings.find((x) => x._id === id) || null;
  return db.collection<Listing>('listings').findOne({ _id: id, status: { $in: ['approved', 'active'] } });
}

export async function getListingAnyStatus(id: string) {
  const db = getDatabase();
  if (!db) return seedListings.find((x) => x._id === id) || null;
  return db.collection<Listing>('listings').findOne({ _id: id });
}

export async function incrementListingViews(id: string) {
  const db = getDatabase();
  if (!db) return;
  await db.collection<Listing>('listings').updateOne({ _id: id }, { $inc: { views: 1 } });
}

export async function getListingsByIds(ids: string[]) {
  if (!ids.length) return [];
  const db = getDatabase();
  if (!db) return seedListings.filter((x) => ids.includes(x._id));
  return db.collection<Listing>('listings').find({ _id: { $in: ids } }).toArray();
}

export async function listListingsBySeller(sellerId: string) {
  const db = getDatabase();
  if (!db) return [];
  return db.collection<Listing>('listings').find({ sellerId }).sort({ createdAt: -1 }).toArray();
}

export async function listAllListings(status?: string) {
  const db = getDatabase();
  if (!db) return seedListings;
  const filter: Filter<Listing> = status ? { status: status as Listing['status'] } : {};
  return db.collection<Listing>('listings').find(filter).sort({ createdAt: -1 }).toArray();
}

export async function createListing(data: Omit<Listing, '_id' | 'views' | 'createdAt' | 'updatedAt'>) {
  const db = getDatabase();
  if (!db) throw new Error('Database not connected');
  const now = new Date().toISOString();
  const doc: Listing = {
    _id: `listing-${randomUUID().slice(0, 8)}`,
    ...data,
    views: 0,
    createdAt: now,
    updatedAt: now,
  };
  await db.collection<Listing>('listings').insertOne(doc);
  return doc;
}

export async function updateListing(id: string, updates: Partial<Omit<Listing, '_id' | 'createdAt'>>) {
  const db = getDatabase();
  if (!db) throw new Error('Database not connected');
  return db.collection<Listing>('listings').findOneAndUpdate(
    { _id: id },
    { $set: { ...updates, updatedAt: new Date().toISOString() } },
    { returnDocument: 'after' }
  );
}

export async function markListingSold(id: string, session?: ClientSession) {
  const db = getDatabase();
  if (!db) throw new Error('Database not connected');
  return db.collection<Listing>('listings').updateOne(
    { _id: id, status: { $in: ['approved', 'active'] } },
    { $set: { status: 'sold', updatedAt: new Date().toISOString() } },
    session ? { session } : undefined
  );
}

export async function deleteListing(id: string) {
  const db = getDatabase();
  if (!db) throw new Error('Database not connected');
  const result = await db.collection<Listing>('listings').deleteOne({ _id: id });
  return result.deletedCount === 1;
}

export async function getCategories() {
  const db = getDatabase();
  return db ? db.collection<CategoryDoc>('categories').find({ isActive: true }).toArray() : categories;
}

export async function getAllCategories() {
  const db = getDatabase();
  return db ? db.collection<CategoryDoc>('categories').find({}).sort({ name: 1 }).toArray() : categories;
}

export async function createCategory(data: CategoryDoc) {
  const db = getDatabase();
  if (!db) throw new Error('Database not connected');
  await db.collection<CategoryDoc>('categories').insertOne(data);
  return data;
}

export async function updateCategory(id: string, updates: Partial<Omit<CategoryDoc, '_id'>>) {
  const db = getDatabase();
  if (!db) throw new Error('Database not connected');
  return db.collection<CategoryDoc>('categories').findOneAndUpdate(
    { _id: id },
    { $set: updates },
    { returnDocument: 'after' }
  );
}

export async function deleteCategory(id: string) {
  const db = getDatabase();
  if (!db) throw new Error('Database not connected');
  const result = await db.collection<CategoryDoc>('categories').deleteOne({ _id: id });
  return result.deletedCount === 1;
}

export async function countCategoryListings(id: string) {
  const db = getDatabase();
  if (!db) return seedListings.filter(listing => listing.categoryId === id).length;
  return db.collection<Listing>('listings').countDocuments({ categoryId: id });
}

export default {
  getCategorySummaries,
  listCatalog,
  getListing,
  getListingAnyStatus,
  incrementListingViews,
  getListingsByIds,
  listListingsBySeller,
  listAllListings,
  createListing,
  updateListing,
  markListingSold,
  deleteListing,
  getCategories,
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  countCategoryListings,
};

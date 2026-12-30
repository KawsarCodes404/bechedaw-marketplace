import type { Filter } from 'mongodb';
import { getDatabase } from '../../config/db.js';
import { categories, seedListings, type Listing } from './seed.js';
export type Query = { q?: string; category?: string; condition?: string; location?: string; min?: number; max?: number; sort?: string; featured?: boolean; page: number; limit: number };
const escapeRegex = (value: string) => Array.from(value, char => '.*+?^${}()|[]\\'.includes(char) ? String.fromCharCode(92) + char : char).join('');
export async function listCatalog(query: Query) {
  const db = getDatabase();
  const { q, category, condition, location, min, max, sort, featured, page, limit } = query;
  if (db) {
    const filter: Filter<Listing> = { status: { $in: ['approved', 'active'] } };
    if (q) filter.$or = ['title', 'description'].map(field => ({ [field]: { $regex: escapeRegex(q), $options: 'i' } }));
    if (category) filter.categoryId = category;
    if (featured) filter.isFeatured = true;
    if (condition) filter.condition = condition as Listing['condition'];
    if (location) filter.location = { $regex: escapeRegex(location), $options: 'i' };
    if (min !== undefined || max !== undefined) filter.price = { ...(min !== undefined ? { $gte: min } : {}), ...(max !== undefined ? { $lte: max } : {}) };
    const ordering: Record<string, 1 | -1> = sort === 'price-asc' ? { price: 1 } : sort === 'price-desc' ? { price: -1 } : sort === 'popular' ? { views: -1 } : { createdAt: -1 };
    const collection = db.collection<Listing>('listings');
    const [items, total] = await Promise.all([collection.find(filter).sort({ ...ordering, _id: 1 }).skip((page - 1) * limit).limit(limit).toArray(), collection.countDocuments(filter)]);
    return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
  }
  let items = seedListings.filter(x => (!featured || x.isFeatured) && (!q || (x.title + ' ' + x.description).toLowerCase().includes(q.toLowerCase())) && (!category || x.categoryId === category) && (!condition || x.condition === condition) && (!location || x.location.toLowerCase().includes(location.toLowerCase())) && (min === undefined || x.price >= min) && (max === undefined || x.price <= max));
  items = [...items].sort((a, b) => sort === 'price-asc' ? a.price - b.price : sort === 'price-desc' ? b.price - a.price : sort === 'popular' ? b.views - a.views : b.createdAt.localeCompare(a.createdAt));
  return { items: items.slice((page - 1) * limit, page * limit), total: items.length, page, pages: Math.max(1, Math.ceil(items.length / limit)) };
}
export async function getListing(id: string) {
  const db = getDatabase();
  return db ? db.collection<Listing>('listings').findOne({ _id: id, status: { $in: ['approved', 'active'] } }) : seedListings.find(x => x._id === id) || null;
}
export async function getCategories() {
  const db = getDatabase();
  return db ? db.collection('categories').find({ isActive: true }).toArray() : categories;
}

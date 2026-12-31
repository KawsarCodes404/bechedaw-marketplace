import type { Listing } from './api';

const storageKey = 'bechedaw-recent-listings';
type RecentListing = Pick<Listing, '_id' | 'title' | 'images' | 'price' | 'categoryId' | 'location'> & { viewedAt: number };

export function readRecentListings(): RecentListing[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is RecentListing => item && typeof item._id === 'string' && typeof item.title === 'string' && Array.isArray(item.images) && typeof item.viewedAt === 'number' && Date.now() - item.viewedAt < 7 * 86400000).slice(0, 8);
  } catch { return []; }
}

export function rememberListing(item: Listing) {
  const { _id, title, images, price, categoryId, location } = item;
  const recent = [{ _id, title, images, price, categoryId, location, viewedAt: Date.now() }, ...readRecentListings().filter(row => row._id !== _id)].slice(0, 8);
  try { localStorage.setItem(storageKey, JSON.stringify(recent)); } catch {}
}

export function clearRecentListings() {
  try { localStorage.removeItem(storageKey); } catch {}
}

export type Listing = { _id: string; title: string; description: string; images: string[]; price: number; categoryId: string; condition: string; location: string; sellerName: string; views: number; isFeatured: boolean; createdAt: string };
export type Category = { _id: string; name: string; description: string; image: string };
export type Catalog = { items: Listing[]; total: number; page: number; pages: number };
export const API = '';
export async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(API + path, { ...options, cache: 'no-store' });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || 'Unable to load data. Please try again.');
  }
  return response.json();
}
export const price = (value: number) => '৳' + new Intl.NumberFormat('en-BD').format(value);
export const conditionLabel = (value: string) => value === 'like-new' ? 'Like new' : value.charAt(0).toUpperCase() + value.slice(1);
export function imageUrl(path: string) { return path.startsWith('/') ? path : path; }

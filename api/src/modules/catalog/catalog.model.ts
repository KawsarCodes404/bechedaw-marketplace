import type { Listing } from './seed.js';

export type { Listing };

export const CONDITIONS = ['new', 'like-new', 'used', 'refurbished'] as const;
export const LISTING_STATUSES = ['approved', 'pending', 'rejected', 'sold', 'active'] as const;

export type CategoryDoc = {
  _id: string;
  name: string;
  description: string;
  image: string;
  isActive: boolean;
};

export type CatalogQuery = {
  q?: string;
  category?: string;
  condition?: string;
  location?: string;
  min?: number;
  max?: number;
  sort?: string;
  featured?: boolean;
  page: number;
  limit: number;
};

export type ListingInput = {
  title: string;
  description: string;
  categoryId: string;
  location: string;
  condition: Listing['condition'];
  price: number;
  images: string[];
};

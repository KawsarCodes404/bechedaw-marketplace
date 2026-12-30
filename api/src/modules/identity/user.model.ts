import { ObjectId, type Document, type Filter } from 'mongodb';
import { db } from '../../config/db.js';
import { isRole, type Role } from '../../lib/roles.js';

export interface UserDocument extends Document {
  _id: ObjectId | string;
  name: string;
  email: string;
  role?: string;
  image?: string | null;
  phone?: string | null;
  address?: string | null;
  wishlist?: string[];
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  image: string | null;
  phone: string | null;
  address: string | null;
  wishlist: string[];
  createdAt: string | null;
}

export const userCollection = db.collection<UserDocument>('user');

export function buildUserIdFilter(userId: string): Filter<UserDocument> {
  if (ObjectId.isValid(userId) && userId.length === 24) {
    return { $or: [{ _id: new ObjectId(userId) }, { _id: userId }] };
  }
  return { _id: userId };
}

function toIso(value: unknown): string | null {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string') return value;
  return null;
}

export function toPublicUser(doc: UserDocument): PublicUser {
  return {
    id: String(doc._id),
    name: doc.name || 'Member',
    email: doc.email || '',
    role: isRole(doc.role) ? doc.role : 'user',
    image: typeof doc.image === 'string' && doc.image.trim() ? doc.image : null,
    phone: typeof doc.phone === 'string' ? doc.phone : null,
    address: typeof doc.address === 'string' ? doc.address : null,
    wishlist: Array.isArray(doc.wishlist) ? doc.wishlist.filter((id): id is string => typeof id === 'string') : [],
    createdAt: toIso(doc.createdAt),
  };
}

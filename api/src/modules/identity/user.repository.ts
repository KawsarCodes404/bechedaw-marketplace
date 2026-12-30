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

export async function findUserById(userId: string): Promise<PublicUser | null> {
  const doc = await userCollection.findOne(buildUserIdFilter(userId));
  return doc ? toPublicUser(doc) : null;
}

export async function findUserByEmail(email: string): Promise<PublicUser | null> {
  const doc = await userCollection.findOne({ email: email.toLowerCase() });
  return doc ? toPublicUser(doc) : null;
}

export async function listUsers(): Promise<PublicUser[]> {
  const docs = await userCollection.find({}).sort({ createdAt: -1 }).toArray();
  return docs.map(toPublicUser);
}

export async function updateUserProfile(
  userId: string,
  updates: { name?: string; phone?: string | null; address?: string | null; image?: string | null }
): Promise<PublicUser | null> {
  const $set: Record<string, unknown> = { updatedAt: new Date() };
  if (updates.name !== undefined) $set.name = updates.name;
  if (updates.phone !== undefined) $set.phone = updates.phone;
  if (updates.address !== undefined) $set.address = updates.address;
  if (updates.image !== undefined) $set.image = updates.image;

  const doc = await userCollection.findOneAndUpdate(
    buildUserIdFilter(userId),
    { $set },
    { returnDocument: 'after' }
  );
  return doc ? toPublicUser(doc) : null;
}

export async function updateUserRole(userId: string, role: Role): Promise<PublicUser | null> {
  const doc = await userCollection.findOneAndUpdate(
    buildUserIdFilter(userId),
    { $set: { role, updatedAt: new Date() } },
    { returnDocument: 'after' }
  );
  return doc ? toPublicUser(doc) : null;
}

export async function toggleWishlistItem(userId: string, listingId: string): Promise<{ wishlist: string[]; saved: boolean } | null> {
  const existing = await findUserById(userId);
  if (!existing) return null;
  const saved = !existing.wishlist.includes(listingId);
  const next = saved
    ? [...existing.wishlist, listingId]
    : existing.wishlist.filter((id) => id !== listingId);

  await userCollection.updateOne(buildUserIdFilter(userId), {
    $set: { wishlist: next, updatedAt: new Date() },
  });
  return { wishlist: next, saved };
}

export async function countUsersByRole() {
  const rows = await userCollection
    .aggregate<{ _id: string | null; count: number }>([
      { $group: { _id: '$role', count: { $sum: 1 } } },
    ])
    .toArray();
  return rows;
}

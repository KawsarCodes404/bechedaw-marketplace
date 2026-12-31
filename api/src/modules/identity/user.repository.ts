import { type Role } from '../../lib/roles.js';
import {
  buildUserIdFilter,
  toPublicUser,
  userCollection,
  type PublicUser,
  type SellerStatus,
} from './user.model.js';

export async function findUserById(userId: string): Promise<PublicUser | null> {
  const doc = await userCollection.findOne(buildUserIdFilter(userId));
  return doc ? toPublicUser(doc) : null;
}

export async function findUserByEmail(email: string): Promise<PublicUser | null> {
  const doc = await userCollection.findOne({ email: email.toLowerCase() });
  return doc ? toPublicUser(doc) : null;
}

export async function listUsers(roleFilter?: Role, sellerStatusFilter?: SellerStatus): Promise<PublicUser[]> {
  const query: Record<string, unknown> = {};
  if (roleFilter) query.role = roleFilter;
  if (sellerStatusFilter) query.sellerStatus = sellerStatusFilter;
  const docs = await userCollection.find(query).sort({ createdAt: -1 }).toArray();
  return docs.map(toPublicUser);
}

export async function updateUserProfile(
  userId: string,
  updates: {
    name?: string;
    phone?: string | null;
    address?: string | null;
    image?: string | null;
    businessName?: string | null;
    businessDescription?: string | null;
  }
): Promise<PublicUser | null> {
  const $set: Record<string, unknown> = { updatedAt: new Date() };
  if (updates.name !== undefined) $set.name = updates.name;
  if (updates.phone !== undefined) $set.phone = updates.phone;
  if (updates.address !== undefined) $set.address = updates.address;
  if (updates.image !== undefined) $set.image = updates.image;
  if (updates.businessName !== undefined) $set.businessName = updates.businessName;
  if (updates.businessDescription !== undefined) $set.businessDescription = updates.businessDescription;

  const doc = await userCollection.findOneAndUpdate(
    buildUserIdFilter(userId),
    { $set },
    { returnDocument: 'after' }
  );
  return doc ? toPublicUser(doc) : null;
}

export async function updateUserRole(
  userId: string,
  role: Role,
  sellerStatus?: SellerStatus
): Promise<PublicUser | null> {
  const resolvedSellerStatus: SellerStatus =
    sellerStatus ?? (role === 'seller' ? 'approved' : 'none');

  const doc = await userCollection.findOneAndUpdate(
    buildUserIdFilter(userId),
    { $set: { role, sellerStatus: resolvedSellerStatus, updatedAt: new Date() } },
    { returnDocument: 'after' }
  );
  return doc ? toPublicUser(doc) : null;
}

export async function updateUserBanStatus(userId: string, isBanned: boolean): Promise<PublicUser | null> {
  const doc = await userCollection.findOneAndUpdate(
    buildUserIdFilter(userId),
    { $set: { isBanned, updatedAt: new Date() } },
    { returnDocument: 'after' }
  );
  return doc ? toPublicUser(doc) : null;
}

export async function toggleWishlistItem(
  userId: string,
  listingId: string
): Promise<{ wishlist: string[]; saved: boolean } | null> {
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
  return userCollection
    .aggregate<{ _id: string | null; count: number }>([
      { $group: { _id: '$role', count: { $sum: 1 } } },
    ])
    .toArray();
}

export default {
  findUserById,
  findUserByEmail,
  listUsers,
  updateUserProfile,
  updateUserRole,
  updateUserBanStatus,
  toggleWishlistItem,
  countUsersByRole,
};

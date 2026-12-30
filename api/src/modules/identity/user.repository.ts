import { type Role } from '../../lib/roles.js';
import { buildUserIdFilter, toPublicUser, userCollection, type PublicUser } from './user.model.js';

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
  toggleWishlistItem,
  countUsersByRole,
};

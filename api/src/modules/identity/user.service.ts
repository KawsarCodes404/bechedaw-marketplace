import { isRole, type Role } from '../../lib/roles.js';
import { getListingsByIds } from '../catalog/catalog.repository.js';
import type { PublicUser } from './user.model.js';
import {
  findUserById,
  listUsers as repoListUsers,
  toggleWishlistItem,
  updateUserProfile,
  updateUserRole,
} from './user.repository.js';

export async function getMe(userId: string): Promise<PublicUser | null> {
  return findUserById(userId);
}

export async function updateMe(
  userId: string,
  input: Record<string, unknown>
): Promise<{ status: 'updated'; user: PublicUser } | { status: 'invalid'; message: string } | { status: 'not_found' }> {
  const updates: { name?: string; phone?: string | null; address?: string | null; image?: string | null } = {};

  if (typeof input.name === 'string') {
    const name = input.name.trim();
    if (name.length < 2 || name.length > 80) {
      return { status: 'invalid', message: 'Name must be between 2 and 80 characters.' };
    }
    updates.name = name;
  }

  if (input.phone !== undefined) {
    if (input.phone === null || input.phone === '') {
      updates.phone = null;
    } else if (typeof input.phone === 'string') {
      const phone = input.phone.trim();
      if (phone.length > 30) {
        return { status: 'invalid', message: 'Phone number is too long.' };
      }
      updates.phone = phone;
    }
  }

  if (input.address !== undefined) {
    if (input.address === null || input.address === '') {
      updates.address = null;
    } else if (typeof input.address === 'string') {
      const address = input.address.trim();
      if (address.length > 300) {
        return { status: 'invalid', message: 'Address must be 300 characters or fewer.' };
      }
      updates.address = address;
    }
  }

  if (input.image !== undefined) {
    if (input.image === null || input.image === '') {
      updates.image = null;
    } else if (typeof input.image === 'string') {
      const image = input.image.trim();
      if (!/^https?:\/\//i.test(image) && !image.startsWith('/')) {
        return { status: 'invalid', message: 'Image must be a valid URL.' };
      }
      updates.image = image.slice(0, 500);
    }
  }

  const user = await updateUserProfile(userId, updates);
  if (!user) return { status: 'not_found' };
  return { status: 'updated', user };
}

export async function getWishlist(userId: string) {
  const user = await findUserById(userId);
  if (!user) return null;
  const items = await getListingsByIds(user.wishlist);
  return { ids: user.wishlist, items };
}

export async function toggleWishlist(userId: string, listingId: string) {
  return toggleWishlistItem(userId, listingId);
}

export async function listUsers() {
  return repoListUsers();
}

export async function changeRole(
  userId: string,
  role: unknown
): Promise<{ status: 'updated'; user: PublicUser } | { status: 'invalid_role' } | { status: 'not_found' }> {
  if (!isRole(role)) {
    return { status: 'invalid_role' };
  }
  const user = await updateUserRole(userId, role as Role);
  if (!user) return { status: 'not_found' };
  return { status: 'updated', user };
}

export default {
  getMe,
  updateMe,
  getWishlist,
  toggleWishlist,
  listUsers,
  changeRole,
};

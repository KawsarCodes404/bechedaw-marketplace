import { isRole, type Role } from '../../lib/roles.js';
import { getListingsByIds } from '../catalog/catalog.repository.js';
import type { PublicUser, SellerStatus } from './user.model.js';
import {
  findUserById,
  listUsers as repoListUsers,
  toggleWishlistItem,
  updateUserBanStatus,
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
  const updates: {
    name?: string;
    phone?: string | null;
    address?: string | null;
    image?: string | null;
    businessName?: string | null;
    businessDescription?: string | null;
  } = {};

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

  if (input.businessName !== undefined) {
    updates.businessName =
      typeof input.businessName === 'string' && input.businessName.trim()
        ? input.businessName.trim().slice(0, 80)
        : null;
  }

  if (input.businessDescription !== undefined) {
    updates.businessDescription =
      typeof input.businessDescription === 'string' && input.businessDescription.trim()
        ? input.businessDescription.trim().slice(0, 600)
        : null;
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

export async function listUsers(role?: string, sellerStatus?: string) {
  const validRole = isRole(role) ? role : undefined;
  const validStatus =
    sellerStatus === 'none' || sellerStatus === 'pending' || sellerStatus === 'approved' || sellerStatus === 'rejected'
      ? (sellerStatus as SellerStatus)
      : undefined;
  return repoListUsers(validRole, validStatus);
}

export async function changeRole(
  userId: string,
  role: unknown,
  sellerStatus?: unknown
): Promise<{ status: 'updated'; user: PublicUser } | { status: 'invalid_role' } | { status: 'not_found' }> {
  if (!isRole(role)) {
    return { status: 'invalid_role' };
  }
  const validStatus =
    sellerStatus === 'none' || sellerStatus === 'pending' || sellerStatus === 'approved' || sellerStatus === 'rejected'
      ? (sellerStatus as SellerStatus)
      : undefined;
  const user = await updateUserRole(userId, role as Role, validStatus);
  if (!user) return { status: 'not_found' };
  return { status: 'updated', user };
}

export async function setBanStatus(
  userId: string,
  isBanned: boolean
): Promise<{ status: 'updated'; user: PublicUser } | { status: 'not_found' }> {
  const user = await updateUserBanStatus(userId, isBanned);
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
  setBanStatus,
};

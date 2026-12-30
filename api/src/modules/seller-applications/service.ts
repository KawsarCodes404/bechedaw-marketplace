import { updateUserRole } from '../identity/user.repository.js';
import type { SessionUserInfo } from '../../middleware/require-role.js';
import {
  createApplication,
  findById,
  findPendingByUser,
  listAll,
  listByUser,
  updateReview,
  type ApplicationStatus,
  type SellerApplication,
} from './repository.js';

export async function submitSellerApplication(
  user: SessionUserInfo,
  input: Record<string, unknown>
): Promise<
  | { status: 'created'; application: SellerApplication }
  | { status: 'invalid'; message: string }
  | { status: 'already_seller' }
  | { status: 'duplicate_pending' }
> {
  if (user.role === 'seller' || user.role === 'admin') {
    return { status: 'already_seller' };
  }
  const existing = await findPendingByUser(user.id);
  if (existing) {
    return { status: 'duplicate_pending' };
  }

  const shopName = typeof input.shopName === 'string' ? input.shopName.trim() : '';
  const description = typeof input.description === 'string' ? input.description.trim() : '';
  const location = typeof input.location === 'string' ? input.location.trim() : '';
  const phone = typeof input.phone === 'string' ? input.phone.trim() : '';

  if (shopName.length < 2 || shopName.length > 80) {
    return { status: 'invalid', message: 'Shop or seller name must be between 2 and 80 characters.' };
  }
  if (description.length < 10 || description.length > 600) {
    return { status: 'invalid', message: 'Describe what you plan to sell (10–600 characters).' };
  }
  if (location.length < 2 || location.length > 80) {
    return { status: 'invalid', message: 'Enter your city or location.' };
  }
  if (phone.length < 6 || phone.length > 25) {
    return { status: 'invalid', message: 'Enter a valid phone number.' };
  }

  const application = await createApplication({
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    shopName,
    description,
    location,
    phone,
  });

  return { status: 'created', application };
}

export async function getMyApplications(userId: string) {
  return listByUser(userId);
}

export async function listApplicationsForAdmin(status?: string) {
  const valid = status === 'pending' || status === 'approved' || status === 'rejected' ? (status as ApplicationStatus) : undefined;
  return listAll(valid);
}

export async function reviewSellerApplication(
  id: string,
  adminUser: SessionUserInfo,
  input: Record<string, unknown>
): Promise<
  | { status: 'updated'; application: SellerApplication }
  | { status: 'not_found' }
  | { status: 'invalid'; message: string }
> {
  const decision = input.status;
  if (decision !== 'approved' && decision !== 'rejected') {
    return { status: 'invalid', message: 'Status must be approved or rejected.' };
  }
  const existing = await findById(id);
  if (!existing) {
    return { status: 'not_found' };
  }
  const reviewNote = typeof input.reviewNote === 'string' && input.reviewNote.trim() ? input.reviewNote.trim().slice(0, 400) : null;
  const application = await updateReview(id, decision, adminUser.id, reviewNote);
  if (!application) {
    return { status: 'not_found' };
  }

  // Only an admin decision can promote a buyer account to `seller`.
  if (decision === 'approved') {
    await updateUserRole(application.userId, 'seller');
  }

  return { status: 'updated', application };
}

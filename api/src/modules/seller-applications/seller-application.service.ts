import type { SessionUserInfo } from '../../middleware/require-role.js';
import userRepository from '../identity/user.repository.js';
import type { ApplicationStatus, SellerApplication } from './seller-application.model.js';
import sellerApplicationRepository from './seller-application.repository.js';

export async function submitSellerApplication(
  user: SessionUserInfo,
  input: Record<string, unknown>
): Promise<
  | { status: 'created'; application: SellerApplication }
  | { status: 'invalid'; message: string }
  | { status: 'already_seller' }
  | { status: 'duplicate_pending' }
> {
  if (user.role === 'admin' || (user.role === 'seller' && user.sellerStatus === 'approved')) {
    return { status: 'already_seller' };
  }
  const existing = await sellerApplicationRepository.findPendingByUser(user.id);
  if (existing) {
    return { status: 'duplicate_pending' };
  }

  const shopName = typeof input.shopName === 'string' ? input.shopName.trim() : '';
  const description = typeof input.description === 'string' ? input.description.trim() : '';
  const location = typeof input.location === 'string' ? input.location.trim() : '';
  const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
  const nidOrDocument =
    typeof input.nidOrDocument === 'string' && input.nidOrDocument.trim()
      ? input.nidOrDocument.trim().slice(0, 300)
      : null;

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

  const application = await sellerApplicationRepository.createApplication({
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    shopName,
    description,
    location,
    phone,
    nidOrDocument,
  });

  return { status: 'created', application };
}

export async function getMyApplications(userId: string) {
  return sellerApplicationRepository.listByUser(userId);
}

export async function listApplicationsForAdmin(status?: string) {
  const valid =
    status === 'pending' || status === 'approved' || status === 'rejected'
      ? (status as ApplicationStatus)
      : undefined;
  return sellerApplicationRepository.listAll(valid);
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
  const existing = await sellerApplicationRepository.findById(id);
  if (!existing) {
    return { status: 'not_found' };
  }
  const reviewNote =
    typeof input.reviewNote === 'string' && input.reviewNote.trim()
      ? input.reviewNote.trim().slice(0, 400)
      : null;
  const application = await sellerApplicationRepository.updateReview(id, decision, adminUser.id, reviewNote);
  if (!application) {
    return { status: 'not_found' };
  }

  if (decision === 'approved') {
    await userRepository.updateUserRole(application.userId, 'seller', 'approved');
    await userRepository.updateUserProfile(application.userId, {
      businessName: application.shopName,
      businessDescription: application.description,
      phone: application.phone,
    });
  } else {
    const applicant = await userRepository.findUserById(application.userId);
    if (applicant?.role === 'seller') {
      await userRepository.updateUserRole(application.userId, 'user', 'rejected');
    }
  }

  return { status: 'updated', application };
}

export default {
  submitSellerApplication,
  getMyApplications,
  listApplicationsForAdmin,
  reviewSellerApplication,
};

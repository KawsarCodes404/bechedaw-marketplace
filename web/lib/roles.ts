export const ROLES = ['user', 'seller', 'admin'] as const;
export type Role = (typeof ROLES)[number];
export type SellerStatus = 'none' | 'pending' | 'approved' | 'rejected';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  sellerStatus: SellerStatus;
  isBanned: boolean;
  image: string | null;
}

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value);
}

export function normalizeSellerStatus(value: unknown, role: Role): SellerStatus {
  if (value === 'none' || value === 'pending' || value === 'approved' || value === 'rejected') {
    return value;
  }
  return role === 'seller' ? 'approved' : 'none';
}

export function dashboardPathForRole(role: Role): string {
  return `/dashboard/${role}`;
}

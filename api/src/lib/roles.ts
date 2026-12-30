export const ROLES = ['user', 'seller', 'admin'] as const;

export type Role = (typeof ROLES)[number];

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value);
}

export function isSellerOrAdmin(value: unknown): value is 'seller' | 'admin' {
  return value === 'seller' || value === 'admin';
}

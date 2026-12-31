import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { isRole, normalizeSellerStatus, type Role, type SessionUser } from './roles';

const apiUrl = (process.env.API_URL || 'http://localhost:5000').replace(/\/$/, '');

/**
 * Server-side fetch against the Express API forwarding the browser's Better Auth cookie.
 */
export async function fetchApi(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set('accept', 'application/json');

  const cookieHeader = (await cookies()).toString();
  if (cookieHeader) {
    headers.set('cookie', cookieHeader);
  }

  return fetch(`${apiUrl}${path}`, {
    ...init,
    headers,
    cache: 'no-store',
  });
}

export const getServerSession = cache(async (): Promise<SessionUser | null> => {
  try {
    const response = await fetchApi('/api/auth/get-session');
    if (!response.ok) return null;

    const body = await response.json().catch(() => null);
    const user = body?.user as Record<string, unknown> | undefined;
    if (!user || typeof user.id !== 'string' || typeof user.name !== 'string' || typeof user.email !== 'string') {
      return null;
    }

    // Fetch authoritative profile from /api/me so role, sellerStatus, and ban state are live.
    let role: Role = isRole(user.role) ? user.role : 'user';
    let sellerStatus = normalizeSellerStatus(user.sellerStatus, role);
    let isBanned = Boolean(user.isBanned);
    let image = typeof user.image === 'string' && user.image.trim() ? user.image : null;
    let name = user.name;

    const meRes = await fetchApi('/api/me').catch(() => null);
    if (meRes?.ok) {
      const me = (await meRes.json().catch(() => null)) as Record<string, unknown> | null;
      if (me) {
        if (isRole(me.role)) role = me.role;
        sellerStatus = normalizeSellerStatus(me.sellerStatus, role);
        isBanned = Boolean(me.isBanned);
        if (typeof me.name === 'string') name = me.name;
        if (typeof me.image === 'string' && me.image.trim()) image = me.image;
      }
    }

    return {
      id: user.id,
      name,
      email: user.email,
      role,
      sellerStatus,
      isBanned,
      image,
    };
  } catch {
    return null;
  }
});

export async function requireRole(allowed: Role[], fallback = '/unauthorized'): Promise<SessionUser> {
  const user = await getServerSession();
  if (!user) {
    redirect('/login');
  }
  if (user.isBanned || !allowed.includes(user.role)) {
    redirect(fallback);
  }
  return user;
}

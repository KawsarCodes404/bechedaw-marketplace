import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { dashboardPathForRole, isRole, type Role, type SessionUser } from './roles';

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

    const role: Role = isRole(user.role) ? user.role : 'user';
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role,
      image: typeof user.image === 'string' && user.image.trim() ? user.image : null,
    };
  } catch {
    return null;
  }
});

export async function requireRole(allowed: Role[], fallback?: string): Promise<SessionUser> {
  const user = await getServerSession();
  if (!user) {
    redirect('/login');
  }
  if (!allowed.includes(user.role)) {
    redirect(fallback || dashboardPathForRole(user.role));
  }
  return user;
}

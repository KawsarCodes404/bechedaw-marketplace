'use client';
import { useEffect, useState } from 'react';
import { api } from './api';
import { authClient } from './auth-client';

const key = 'bechedaw-wishlist';

function readLocal(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function useWishlist() {
  const { data: session } = authClient.useSession();
  const isSignedIn = Boolean(session?.user?.id);
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    const syncLocal = () => {
      if (active) setIds(readLocal());
    };

    if (isSignedIn) {
      api<{ ids: string[] }>('/api/me/wishlist')
        .then((res) => {
          if (active && Array.isArray(res.ids)) {
            setIds(res.ids);
          }
        })
        .catch(() => syncLocal());
    } else {
      syncLocal();
    }

    const onUpdate = () => {
      if (isSignedIn) {
        api<{ ids: string[] }>('/api/me/wishlist')
          .then((res) => {
            if (active && Array.isArray(res.ids)) setIds(res.ids);
          })
          .catch(() => {});
      } else {
        syncLocal();
      }
    };

    window.addEventListener('storage', syncLocal);
    window.addEventListener('bechedaw-wishlist', onUpdate);
    return () => {
      active = false;
      window.removeEventListener('storage', syncLocal);
      window.removeEventListener('bechedaw-wishlist', onUpdate);
    };
  }, [isSignedIn]);

  async function toggle(id: string) {
    if (isSignedIn) {
      try {
        const res = await api<{ wishlist: string[]; saved: boolean }>(
          `/api/me/wishlist/${encodeURIComponent(id)}`,
          { method: 'POST' }
        );
        setIds(res.wishlist);
        window.dispatchEvent(new Event('bechedaw-wishlist'));
        window.dispatchEvent(
          new CustomEvent('bechedaw-toast', {
            detail: res.saved ? 'Added to wishlist' : 'Removed from wishlist',
          })
        );
        return;
      } catch {
        // Fallback notice below
      }
    }

    const current = readLocal();
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    localStorage.setItem(key, JSON.stringify(next));
    setIds(next);
    window.dispatchEvent(new Event('bechedaw-wishlist'));
    window.dispatchEvent(
      new CustomEvent('bechedaw-toast', {
        detail: current.includes(id) ? 'Removed from wishlist' : 'Added to wishlist',
      })
    );
  }

  return { ids, toggle };
}

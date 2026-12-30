'use client';
import { useEffect, useState } from 'react';
const key = 'bechedaw-wishlist';
function read(): string[] {
  try { const value: unknown = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(value) ? value.filter((x): x is string => typeof x === 'string') : []; }
  catch { return []; }
}
export function useWishlist() {
  const [ids,setIds] = useState<string[]>([]);
  useEffect(() => {
    const update = () => setIds(read());
    update(); window.addEventListener('storage',update); window.addEventListener('bechedaw-wishlist',update);
    return () => {window.removeEventListener('storage',update); window.removeEventListener('bechedaw-wishlist',update);};
  }, []);
  function toggle(id: string) {
    const current = read();
    const next = current.includes(id) ? current.filter(x => x !== id) : [...current,id];
    localStorage.setItem(key,JSON.stringify(next));
    window.dispatchEvent(new Event('bechedaw-wishlist'));
    window.dispatchEvent(new CustomEvent('bechedaw-toast',{detail:current.includes(id) ? 'Removed from wishlist' : 'Added to wishlist'}));
  }
  return {ids,toggle};
}

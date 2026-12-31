'use client';

import { useEffect, useState } from 'react';

const key = 'bechedaw-comparison';
function read(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string').slice(0, 3) : [];
  } catch { return []; }
}
function write(ids: string[]) {
  try { localStorage.setItem(key, JSON.stringify(ids)); } catch { return; }
  window.dispatchEvent(new Event('bechedaw-comparison'));
}
export function useComparison() {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => setIds(read());
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener('bechedaw-comparison', sync);
    return () => { window.removeEventListener('storage', sync); window.removeEventListener('bechedaw-comparison', sync); };
  }, []);
  function toggle(id: string) {
    const current = read();
    if (!current.includes(id) && current.length >= 3) {
      window.dispatchEvent(new CustomEvent('bechedaw-toast', { detail: 'Compare up to three listings at a time.' }));
      return;
    }
    write(current.includes(id) ? current.filter(x => x !== id) : [...current, id]);
  }
  return { ids, toggle, clear: () => write([]) };
}

'use client';

import Link from 'next/link';
import { X } from 'lucide-react';
import type { Category } from '../lib/api';
import styles from './active-filters.module.css';

export function ActiveFilters({ query, categories }: { query: string; categories: Category[] }) {
  const params = new URLSearchParams(query);
  const labels: Record<string, string> = { q: 'Search', category: 'Category', condition: 'Condition', location: 'Location', min: 'Min price', max: 'Max price' };
  const entries = Object.entries(labels).filter(([key]) => params.get(key));
  if (!entries.length) return null;
  return <div className={styles.filters} aria-label="Active filters"><span>Applied filters</span>
    {entries.map(([key, label]) => {
      const next = new URLSearchParams(query);
      next.delete(key);
      next.delete('page');
      const value = key === 'category' ? categories.find(c => c._id === params.get(key))?.name || params.get(key) : params.get(key);
      return <Link key={key} href={`/browse${next.size ? '?' + next.toString() : ''}`} aria-label={`Remove ${label} filter`}>
        {label}: {value} <X size={13}/>
      </Link>;
    })}
    <Link className={styles.clear} href="/browse">Clear all</Link>
  </div>;
}

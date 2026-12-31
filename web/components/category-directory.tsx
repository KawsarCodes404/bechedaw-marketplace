'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { api, price, type Category } from '../lib/api';
import styles from './category-directory.module.css';

type Summary = { categoryId: string; count: number; lowestPrice: number | null };

export function CategoryDirectory() {
  const [data, setData] = useState<{ categories: Category[]; summaries: Summary[] } | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setError(false);
    Promise.all([api<Category[]>('/api/categories'), api<Summary[]>('/api/category-summaries')])
      .then(([categories, summaries]) => { if (active) setData({ categories, summaries }); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [attempt]);

  return <main className="container page">
    <div className="page-title"><h1>Categories</h1><p>Explore available finds by category.</p></div>
    {error ? <div className="empty">Categories could not be loaded. <button className="text-button" onClick={() => setAttempt(n => n + 1)}>Try again</button></div>
      : !data ? <div className="category-loading" aria-label="Loading categories"/>
      : !data.categories.length ? <div className="empty">No categories are available yet.</div>
      : <div className={styles.grid}>{data.categories.map(category => {
        const summary = data.summaries.find(row => row.categoryId === category._id);
        return <Link className={styles.card} href={`/browse?category=${encodeURIComponent(category._id)}`} key={category._id}>
          <div className={styles.image}>{category.image && <img src={category.image} alt=""/>}</div>
          <div className={styles.copy}><h2>{category.name}</h2><p>{category.description}</p>
            <div className={styles.meta}><span>{summary?.count || 0} listings</span>{summary?.lowestPrice != null && <span>From {price(summary.lowestPrice)}</span>}<ArrowUpRight size={16}/></div>
          </div>
        </Link>;
      })}</div>}
  </main>;
}

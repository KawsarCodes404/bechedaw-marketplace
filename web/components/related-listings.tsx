'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { api, price, conditionLabel, type Catalog, type Listing } from '../lib/api';
import styles from './related-listings.module.css';

export function RelatedListings({ category, currentId }: { category: string; currentId: string }) {
  const [items, setItems] = useState<Listing[]>([]);
  useEffect(() => {
    let active = true;
    api<Catalog>(`/api/listings?category=${encodeURIComponent(category)}&limit=5`)
      .then(result => { if (active) setItems(result.items.filter(item => item._id !== currentId).slice(0, 4)); })
      .catch(() => {});
    return () => { active = false; };
  }, [category, currentId]);
  if (!items.length) return null;
  return <section className="section"><div className="section-head"><div><h2>More in this category</h2><p>Other available finds you might like.</p></div>
    <Link className="text-link" href={`/browse?category=${encodeURIComponent(category)}`}>Browse category <ArrowUpRight size={15}/></Link></div>
    <div className={styles.grid}>{items.map(item => <Link key={item._id} className={styles.card} href={`/listings/${item._id}`}>
      <img src={item.images[0]} alt=""/><div><small>{conditionLabel(item.condition)} · {item.location}</small><strong>{item.title}</strong><b>{price(item.price)}</b></div>
    </Link>)}</div>
  </section>;
}

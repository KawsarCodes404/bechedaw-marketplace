'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { price } from '../lib/api';
import { clearRecentListings, readRecentListings } from '../lib/recent-listings';
import styles from './related-listings.module.css';

export function RecentListings() {
  const [items, setItems] = useState<ReturnType<typeof readRecentListings>>([]);
  useEffect(() => { setItems(readRecentListings()); }, []);
  if (!items.length) return null;
  return <section className="container section"><div className="section-head"><div><h2>Recently viewed</h2><p>Find your way back to items you explored on this device.</p></div>
    <button className="text-button" onClick={() => { clearRecentListings(); setItems([]); }}>Clear history</button></div>
    <div className={styles.grid}>{items.slice(0, 4).map(item => <Link className={styles.card} key={item._id} href={`/listings/${item._id}`}>
      <img src={item.images[0]} alt=""/><div><small>{item.location}</small><strong>{item.title}</strong><b>{price(item.price)}</b></div>
    </Link>)}</div>
  </section>;
}

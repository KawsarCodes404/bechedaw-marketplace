'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Columns3 } from 'lucide-react';
import { useComparison } from '../lib/comparison';
import { api, conditionLabel, price, type Listing } from '../lib/api';
import styles from './comparison.module.css';

export function CompareButton({ id }: { id: string }) {
  const { ids, toggle } = useComparison();
  return <button className={styles.button} aria-pressed={ids.includes(id)} onClick={() => toggle(id)}><Columns3 size={14}/> {ids.includes(id) ? 'Added' : 'Compare'}</button>;
}

export function CompareTray() {
  const { ids, clear } = useComparison();
  if (!ids.length) return null;
  return <div className={styles.tray}><span>{ids.length} of 3 selected</span><Link className="text-link" href="/compare">Compare listings</Link><button className="text-button" onClick={clear}>Clear</button></div>;
}

export function ComparisonPage() {
  const { ids, toggle } = useComparison();
  const [items, setItems] = useState<Listing[] | null>(null);
  useEffect(() => {
    let active = true;
    setItems(null);
    Promise.all(ids.map(id => api<Listing>(`/api/listings/${encodeURIComponent(id)}`).catch(() => null)))
      .then(rows => { if (active) setItems(rows.filter((row): row is Listing => !!row)); });
    return () => { active = false; };
  }, [ids]);
  return <main className="container page"><div className="page-title"><h1>Compare listings</h1><p>Compare up to three finds side by side.</p></div>
    {!items ? <p>Loading comparison…</p> : !items.length ? <div className="empty">No available listings selected. <Link className="text-link" href="/browse">Explore listings</Link></div> :
      <div className={styles.grid}>{items.map(item => <article className={styles.card} key={item._id}>
        <img src={item.images[0]} alt=""/><h2>{item.title}</h2><strong>{price(item.price)}</strong>
        <dl><dt>Condition</dt><dd>{conditionLabel(item.condition)}</dd><dt>Location</dt><dd>{item.location}</dd><dt>Seller</dt><dd>{item.sellerName}</dd></dl>
        <Link className="text-link" href={`/listings/${item._id}`}>View details</Link><button className="text-button" onClick={() => toggle(item._id)}>Remove</button>
      </article>)}</div>}
  </main>;
}

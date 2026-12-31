'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import styles from './listing-gallery.module.css';

export function ListingGallery({ images, title }: { images: string[]; title: string }) {
  const [index, setIndex] = useState(0);
  const current = Math.min(index, Math.max(0, images.length - 1));
  const move = (direction: number) => setIndex((current + direction + images.length) % images.length);
  if (!images.length) return <div className={styles.empty}>No photos available</div>;
  return <div className={styles.gallery} aria-label="Listing photos">
    <div className={styles.main}>
      <img src={images[current]} alt={`${title}, photo ${current + 1}`}/>
      {images.length > 1 && <><button onClick={() => move(-1)} aria-label="Previous photo"><ChevronLeft size={20}/></button>
        <button onClick={() => move(1)} aria-label="Next photo"><ChevronRight size={20}/></button><span>{current + 1} / {images.length}</span></>}
    </div>
    {images.length > 1 && <div className={styles.thumbnails}>{images.map((src, i) => <button key={`${src}-${i}`} aria-label={`Show photo ${i + 1}`} aria-pressed={i === current} onClick={() => setIndex(i)}><img src={src} alt=""/></button>)}</div>}
  </div>;
}

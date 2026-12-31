import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Browse, Skeletons } from '../../components/catalog';

export const metadata: Metadata = {
  title: 'Browse Listings | Bechedaw',
  description: 'Search and filter pre-owned goods by category, condition, location, and price in BDT.',
};

export default function Page() { return <Suspense fallback={<Skeletons/>}><Browse/></Suspense>; }

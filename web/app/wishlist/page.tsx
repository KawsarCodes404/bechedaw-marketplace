import type { Metadata } from 'next';
import { WishlistPage } from '../../components/catalog';

export const metadata: Metadata = {
  title: 'Saved Listings | Bechedaw',
  description: 'View and manage your saved marketplace listings.',
};

export default function Page() { return <WishlistPage/>; }

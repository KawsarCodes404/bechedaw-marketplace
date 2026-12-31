import type { Metadata } from 'next';
import { CategoryDirectory } from '../../components/category-directory';

export const metadata: Metadata = {
  title: 'Categories | Bechedaw',
  description: 'Explore marketplace categories for electronics, furniture, vehicles, books, fashion, and home appliances.',
};

export default function Page() { return <CategoryDirectory/>; }

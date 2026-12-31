import type { Metadata } from 'next';
import { ComparisonPage } from '../../components/comparison';

export const metadata: Metadata = { title: 'Compare listings | Bechedaw' };
export default function Page() { return <ComparisonPage/>; }

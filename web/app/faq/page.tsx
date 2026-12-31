import type { Metadata } from 'next';
import { FaqPage } from '../../components/faq';

export const metadata: Metadata = {
  title: 'FAQs | Bechedaw',
  description: 'Answers about buying, selling, SSLCommerz payments, delivery, and reviews on Bechedaw.',
};

export default function Page() { return <FaqPage/>; }

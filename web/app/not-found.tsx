import Link from 'next/link';
import { ArrowLeft, Search } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="container page payment-result">
      <div className="dashboard-box payment-result-card">
        <div className="section-kicker">404 · Page not found</div>
        <h1>We couldn’t find that page.</h1>
        <p>The listing or page you are looking for may have moved or been removed.</p>
        <div className="detail-actions">
          <Link href="/" className="button primary">
            <ArrowLeft size={15} /> Back to home
          </Link>
          <Link href="/browse" className="button outline">
            <Search size={15} /> Browse listings
          </Link>
        </div>
      </div>
    </main>
  );
}

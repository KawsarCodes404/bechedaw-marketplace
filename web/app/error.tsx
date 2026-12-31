'use client';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, RotateCcw } from 'lucide-react';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="container page payment-result">
      <div className="dashboard-box payment-result-card">
        <span className="result-icon fail">
          <AlertCircle size={28} />
        </span>
        <h1>Something went wrong</h1>
        <p>We hit an unexpected error loading this page. Try again or return to the homepage.</p>
        <div className="detail-actions">
          <button type="button" className="button primary" onClick={() => reset()}>
            <RotateCcw size={15} /> Try again
          </button>
          <Link href="/" className="button outline">
            <ArrowLeft size={15} /> Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}

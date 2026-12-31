import type { Metadata } from 'next';
import Link from 'next/link';
import { XCircle } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Payment Cancelled | Bechedaw',
  description: 'Checkout was cancelled before payment completed.',
};

export default async function PaymentCancelPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string }>;
}) {
  const { orderId } = await searchParams;
  return (
    <main className="container page payment-result">
      <div className="dashboard-box payment-result-card">
        <span className="result-icon warn">
          <XCircle size={28} />
        </span>
        <h1>Payment cancelled</h1>
        <p>
          You cancelled checkout before payment completed. Your order remains pending until you pay or cancel it.
        </p>
        {orderId && (
          <small className="result-ref">
            Order reference: <strong>{orderId}</strong>
          </small>
        )}
        <div className="detail-actions">
          <Link href="/dashboard/user/my-orders" className="button primary">
            Return to my orders
          </Link>
          <Link href="/browse" className="button outline">
            Browse listings
          </Link>
        </div>
      </div>
    </main>
  );
}

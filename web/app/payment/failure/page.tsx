import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertCircle } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Payment Failed | Bechedaw',
  description: 'SSLCommerz payment could not be verified.',
};

export default async function PaymentFailurePage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string }>;
}) {
  const { orderId } = await searchParams;
  return (
    <main className="container page payment-result">
      <div className="dashboard-box payment-result-card">
        <span className="result-icon fail">
          <AlertCircle size={28} />
        </span>
        <h1>Payment could not be verified</h1>
        <p>
          Your order has not been marked paid. You can retry SSLCommerz payment from your orders panel.
        </p>
        {orderId && (
          <small className="result-ref">
            Order reference: <strong>{orderId}</strong>
          </small>
        )}
        <div className="detail-actions">
          <Link href="/dashboard/user/my-orders" className="button primary">
            Go to my orders
          </Link>
          <Link href="/browse" className="button outline">
            Browse listings
          </Link>
        </div>
      </div>
    </main>
  );
}

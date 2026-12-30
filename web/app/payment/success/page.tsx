import Link from 'next/link';
import { CircleCheck } from 'lucide-react';

export default async function PaymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string }>;
}) {
  const { orderId } = await searchParams;
  return (
    <main className="container page payment-result">
      <div className="dashboard-box payment-result-card">
        <span className="result-icon ok">
          <CircleCheck size={28} />
        </span>
        <h1>Payment verified</h1>
        <p>
          Your SSLCommerz payment has been validated server-side. Your order is marked paid and the seller has been notified to ship your item.
        </p>
        {orderId && (
          <small className="result-ref">
            Order reference: <strong>{orderId}</strong>
          </small>
        )}
        <div className="detail-actions">
          <Link href="/dashboard/user/my-orders" className="button primary">
            View my orders
          </Link>
          <Link href="/browse" className="button outline">
            Continue browsing
          </Link>
        </div>
      </div>
    </main>
  );
}

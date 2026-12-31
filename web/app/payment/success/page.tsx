import type { Metadata } from 'next';
import Link from 'next/link';
import { CircleCheck } from 'lucide-react';
import { price, type Order } from '../../../lib/api';
import { fetchApi } from '../../../lib/session';

export const metadata: Metadata = {
  title: 'Payment Verified | Bechedaw',
  description: 'Server-verified SSLCommerz payment confirmation.',
};

async function loadVerifiedOrder(orderId?: string): Promise<Order | null> {
  if (!orderId) return null;
  try {
    const res = await fetchApi(`/api/orders/${encodeURIComponent(orderId)}`);
    if (!res.ok) return null;
    const body = (await res.json().catch(() => null)) as { data?: Order } | null;
    return body?.data ?? null;
  } catch {
    return null;
  }
}

export default async function PaymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string }>;
}) {
  const { orderId } = await searchParams;
  const order = await loadVerifiedOrder(orderId);

  return (
    <main className="container page payment-result">
      <div className="dashboard-box payment-result-card">
        <span className="result-icon ok">
          <CircleCheck size={28} />
        </span>
        <h1>Payment verified</h1>
        <p>
          Your SSLCommerz payment has been validated server-side against your order amount and transaction ID.
        </p>

        {order ? (
          <div className="result-details">
            <div className="sample-row">
              <span>Order</span>
              <strong>{order.orderNumber}</strong>
            </div>
            <div className="sample-row">
              <span>Item</span>
              <strong>{order.listingTitle}</strong>
            </div>
            <div className="sample-row">
              <span>Amount paid</span>
              <strong>{price(order.amount)}</strong>
            </div>
            <div className="sample-row">
              <span>Transaction ID</span>
              <strong>{order.providerTransactionId}</strong>
            </div>
            <div className="sample-row">
              <span>Status</span>
              <span className={'status-pill status-' + order.status}>{order.status}</span>
            </div>
          </div>
        ) : (
          orderId && (
            <small className="result-ref">
              Order reference: <strong>{orderId}</strong>
            </small>
          )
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

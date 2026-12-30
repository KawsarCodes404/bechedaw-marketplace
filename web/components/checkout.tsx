'use client';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, ArrowLeft, LoaderCircle, Lock, ShieldCheck } from 'lucide-react';
import { api, price, type Listing, type Order } from '../lib/api';
import { authClient } from '../lib/auth-client';

export function CheckoutView({ id }: { id: string }) {
  const { data: session, isPending: authPending } = authClient.useSession();
  const [item, setItem] = useState<Listing | null>(null);
  const [loadError, setLoadError] = useState('');
  const [shippingName, setShippingName] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingPhone, setShippingPhone] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api<Listing>('/api/listings/' + encodeURIComponent(id))
      .then(setItem)
      .catch(() => setLoadError('Listing not found or already sold.'));
  }, [id]);

  useEffect(() => {
    if (session?.user?.name && !shippingName) {
      setShippingName(session.user.name);
    }
  }, [session?.user?.name, shippingName]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!item || !session?.user) return;
    setError('');
    setSubmitting(true);
    try {
      const orderRes = await api<{ data: Order }>('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId: item._id,
          shippingName: shippingName.trim(),
          shippingAddress: shippingAddress.trim(),
          shippingPhone: shippingPhone.trim(),
        }),
      });

      const payRes = await api<{ success: boolean; url: string }>('/api/payments/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: orderRes.data._id }),
      });

      window.location.assign(payRes.url);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to start SSLCommerz checkout.');
      setSubmitting(false);
    }
  }

  return (
    <main className="container page checkout-page">
      <Link href={'/listings/' + id} className="text-link">
        <ArrowLeft size={15} /> Back to item
      </Link>
      <div className="page-title">
        <h1>Checkout</h1>
        <p>Confirm delivery details and continue to SSLCommerz payment verification.</p>
      </div>

      <div className="checkout-grid">
        {authPending ? (
          <div className="dashboard-box">
            <p>Checking your session…</p>
          </div>
        ) : !session?.user ? (
          <div className="dashboard-box">
            <h3>Sign in to complete checkout</h3>
            <p>Orders and SSLCommerz payments are linked to your verified Bechedaw account.</p>
            <div className="detail-actions">
              <Link className="button primary" href={`/login?next=${encodeURIComponent('/checkout/' + id)}`}>
                <Lock size={15} /> Log in
              </Link>
              <Link className="button outline" href={`/register?next=${encodeURIComponent('/checkout/' + id)}`}>
                Create account
              </Link>
            </div>
          </div>
        ) : (
          <form className="dashboard-box profile-preview" onSubmit={onSubmit}>
            <h3>Delivery details</h3>
            {error && (
              <div className="form-alert error" role="alert">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}
            <label>
              Full name
              <input
                required
                value={shippingName}
                onChange={(e) => setShippingName(e.target.value)}
                placeholder="Recipient full name"
              />
            </label>
            <label>
              Shipping address
              <textarea
                required
                rows={3}
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Street address, city and postal code"
              />
            </label>
            <label>
              Phone number
              <input
                required
                value={shippingPhone}
                onChange={(e) => setShippingPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
              />
            </label>
            <button className="button primary" disabled={submitting || !item}>
              {submitting ? <LoaderCircle size={15} className="spin" /> : <ShieldCheck size={16} />}
              {submitting ? 'Opening SSLCommerz…' : 'Pay with SSLCommerz'}
            </button>
            <small>
              Amount is verified server-side in BDT against the listing price before marking your order paid.
            </small>
          </form>
        )}

        <div className="dashboard-box">
          <h3>Order summary</h3>
          {item ? (
            <>
              <img className="summary-image" src={item.images[0]} alt={item.title} />
              <strong>{item.title}</strong>
              <small className="summary-meta">
                {item.location} · Sold by {item.sellerName}
              </small>
              <div className="sample-row">
                <span>Total (BDT)</span>
                <strong>{price(item.price)}</strong>
              </div>
            </>
          ) : (
            <p>{loadError || 'Loading item…'}</p>
          )}
        </div>
      </div>
    </main>
  );
}

'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  Heart,
  LoaderCircle,
  Package,
  Plus,
  ShoppingBag,
  Star,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  api,
  price,
  type Category,
  type DashboardAnalytics,
  type Listing,
  type Order,
  type PaymentRecord,
  type Report,
  type Review,
  type SellerApplication,
  type UserProfile,
} from '../lib/api';
import type { Role } from '../lib/roles';

const MENUS: Record<Role, string[]> = {
  user: ['Overview', 'My orders', 'Wishlist', 'My reviews', 'Profile', 'Become a seller'],
  seller: ['Overview', 'My listings', 'Sales', 'Purchases', 'Profile'],
  admin: ['Overview', 'Users', 'Seller applications', 'Listings', 'Categories', 'Orders', 'Payments', 'Reviews', 'Reports', 'Profile'],
};

const toSlug = (label: string) => label.toLowerCase().replaceAll(' ', '-');

function toast(message: string) {
  window.dispatchEvent(new CustomEvent('bechedaw-toast', { detail: message }));
}

function getUserCount(analytics: DashboardAnalytics | null, targetRole?: string) {
  if (!analytics) return 0;
  return analytics.users.reduce((sum, row) => {
    if ('count' in row) {
      if (!targetRole || row._id === targetRole) return sum + row.count;
    }
    return sum;
  }, 0);
}

function getWishlistCount(analytics: DashboardAnalytics | null) {
  if (!analytics) return 0;
  const row = analytics.users.find((item) => 'wishlistCount' in item);
  return row && 'wishlistCount' in row ? row.wishlistCount : 0;
}

export function DashboardClient({
  role,
  section,
  userName,
}: {
  role: Role;
  section?: string;
  userName: string;
}) {
  const menu = MENUS[role];
  const current = menu.find((label) => toSlug(label) === section) || 'Overview';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [sales, setSales] = useState<Order[]>([]);
  const [wishlistItems, setWishlistItems] = useState<Listing[]>([]);
  const [myReviews, setMyReviews] = useState<Review[]>([]);
  const [applications, setApplications] = useState<SellerApplication[]>([]);
  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  // Admin collections
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [allListings, setAllListings] = useState<Listing[]>([]);
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [allPayments, setAllPayments] = useState<PaymentRecord[]>([]);
  const [allReviews, setAllReviews] = useState<Review[]>([]);
  const [allReports, setAllReports] = useState<Report[]>([]);

  // Modals / forms
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const [listingFormOpen, setListingFormOpen] = useState(false);
  const [listingDraft, setListingDraft] = useState({
    title: '',
    description: '',
    price: '',
    categoryId: 'electronics',
    condition: 'like-new',
    location: 'Dhaka',
    image: '/images/chair.jpg',
  });

  const [appDraft, setAppDraft] = useState({ shopName: '', description: '', location: 'Dhaka', phone: '' });
  const [catDraft, setCatDraft] = useState({ name: '', description: '', image: '/images/chair.jpg' });
  const [profileDraft, setProfileDraft] = useState({ name: userName, phone: '', address: '', image: '' });
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dash, me, cats] = await Promise.all([
        api<DashboardAnalytics>(`/api/dashboard/${role}`),
        api<UserProfile>('/api/me'),
        api<Category[]>('/api/categories'),
      ]);
      setAnalytics(dash);
      setProfile(me);
      setCategories(cats);
      setProfileDraft({
        name: me.name,
        phone: me.phone || '',
        address: me.address || '',
        image: me.image || '',
      });

      if (role === 'user') {
        const [ord, wish, rev, apps] = await Promise.all([
          api<{ data: Order[] }>('/api/orders/mine'),
          api<{ items: Listing[] }>('/api/me/wishlist'),
          api<{ data: Review[] }>('/api/reviews/mine'),
          api<{ data: SellerApplication[] }>('/api/seller-applications/me'),
        ]);
        setOrders(ord.data);
        setWishlistItems(wish.items);
        setMyReviews(rev.data);
        setApplications(apps.data);
      } else if (role === 'seller') {
        const [list, sls, ord] = await Promise.all([
          api<{ data: Listing[] }>('/api/seller/listings'),
          api<{ data: Order[] }>('/api/orders/sales'),
          api<{ data: Order[] }>('/api/orders/mine'),
        ]);
        setMyListings(list.data);
        setSales(sls.data);
        setOrders(ord.data);
      } else if (role === 'admin') {
        const [u, apps, list, allCats, ord, pays, revs, reps] = await Promise.all([
          api<{ data: UserProfile[] }>('/api/admin/users'),
          api<{ data: SellerApplication[] }>('/api/admin/seller-applications'),
          api<{ data: Listing[] }>('/api/admin/listings'),
          api<{ data: Category[] }>('/api/admin/categories'),
          api<{ data: Order[] }>('/api/admin/orders'),
          api<{ data: PaymentRecord[] }>('/api/admin/payments'),
          api<{ data: Review[] }>('/api/admin/reviews'),
          api<{ data: Report[] }>('/api/admin/reports'),
        ]);
        setAllUsers(u.data);
        setApplications(apps.data);
        setAllListings(list.data);
        setCategories(allCats.data);
        setAllOrders(ord.data);
        setAllPayments(pays.data);
        setAllReviews(revs.data);
        setAllReports(reps.data);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function runAction(fn: () => Promise<void>, successMessage?: string) {
    setBusy(true);
    setError('');
    try {
      await fn();
      if (successMessage) toast(successMessage);
      await loadData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    await runAction(async () => {
      await api('/api/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileDraft),
      });
    }, 'Profile updated');
  }

  async function handleApplySeller(e: FormEvent) {
    e.preventDefault();
    await runAction(async () => {
      await api('/api/seller-applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(appDraft),
      });
      setAppDraft({ shopName: '', description: '', location: 'Dhaka', phone: '' });
    }, 'Seller application submitted');
  }

  async function handleCreateListing(e: FormEvent) {
    e.preventDefault();
    await runAction(async () => {
      await api('/api/seller/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...listingDraft,
          price: Number(listingDraft.price),
          images: [listingDraft.image.trim() || '/images/chair.jpg'],
        }),
      });
      setListingDraft({
        title: '',
        description: '',
        price: '',
        categoryId: categories[0]?._id || 'electronics',
        condition: 'like-new',
        location: 'Dhaka',
        image: '/images/chair.jpg',
      });
      setListingFormOpen(false);
    }, 'Listing submitted for review');
  }

  async function handleCreateCategory(e: FormEvent) {
    e.preventDefault();
    await runAction(async () => {
      await api('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(catDraft),
      });
      setCatDraft({ name: '', description: '', image: '/images/chair.jpg' });
    }, 'Category created');
  }

  async function handlePayOrder(orderId: string) {
    setBusy(true);
    setError('');
    try {
      const res = await api<{ success: boolean; url: string }>('/api/payments/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId }),
      });
      window.location.assign(res.url);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Payment could not be started.');
      setBusy(false);
    }
  }

  async function handleSubmitReview(e: FormEvent) {
    e.preventDefault();
    if (!reviewOrder) return;
    await runAction(async () => {
      await api('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: reviewOrder._id,
          rating: reviewRating,
          comment: reviewComment.trim(),
        }),
      });
      setReviewOrder(null);
      setReviewComment('');
      setReviewRating(5);
    }, 'Review submitted');
  }

  const statCards =
    role === 'admin'
      ? [
          ['Total users', String(getUserCount(analytics)), Users],
          ['Approved sellers', String(getUserCount(analytics, 'seller')), ShieldIcon],
          ['Listings', String(analytics?.listings.total || 0), Package],
          ['Orders', String(analytics?.orders.total || 0), ShoppingBag],
          ['Verified revenue', price(analytics?.orders.revenue || 0), Wallet],
          ['Pending reports', String(analytics?.pendingReports || 0), AlertCircle],
        ]
      : role === 'seller'
        ? [
            ['Listings', String(analytics?.listings.total || 0), Package],
            ['Orders received', String(analytics?.orders.total || 0), ShoppingBag],
            ['Sales revenue', price(analytics?.orders.revenue || 0), Wallet],
            [
              'Pending shipments',
              String(sales.filter((o) => o.status === 'paid').length),
              ShoppingBag,
            ],
          ]
        : [
            ['My orders', String(analytics?.orders.total || 0), ShoppingBag],
            ['Wishlist', String(getWishlistCount(analytics)), Heart],
            ['Total spent', price(analytics?.orders.revenue || 0), Wallet],
          ];

  const orderStatusMap = new Map(
    (analytics?.orders.statuses || []).map((row) => [row._id, row.count])
  );
  const statusBars = ['pending', 'paid', 'shipped', 'delivered', 'cancelled', 'refunded'].map((s) => ({
    label: s,
    count: orderStatusMap.get(s) || 0,
  }));
  const maxBar = Math.max(1, ...statusBars.map((b) => b.count));

  return (
    <main className="container page dashboard">
      <div className="section-kicker">{role} dashboard</div>
      <h1>Hello, {profile?.name || userName}.</h1>
      <p>
        {role === 'admin'
          ? 'Manage users, seller approvals, listings, orders, and verified payments.'
          : role === 'seller'
            ? 'Manage your listings and track incoming sales.'
            : 'Track your orders, saved finds, reviews, and seller application.'}
      </p>

      {error && (
        <div className="form-alert error dash-alert" role="alert">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="dashboard-layout">
        <aside className="dashboard-menu">
          {menu.map((item) => (
            <Link
              className={item === current ? 'selected' : ''}
              key={item}
              href={`/dashboard/${role}${item === 'Overview' ? '' : '/' + toSlug(item)}`}
            >
              {item}
            </Link>
          ))}
        </aside>

        <section>
          <div className="section-head compact-head">
            <h2>{current}</h2>
            {role === 'seller' && current === 'My listings' && (
              <button className="button primary" onClick={() => setListingFormOpen((v) => !v)}>
                <Plus size={15} /> {listingFormOpen ? 'Close form' : 'New listing'}
              </button>
            )}
          </div>

          {loading ? (
            <div className="dashboard-box">
              <LoaderCircle className="spin" size={18} /> Loading dashboard…
            </div>
          ) : current === 'Overview' ? (
            <>
              <div className="stat-grid">
                {statCards.map(([label, value, IconComp]) => {
                  const Icon = IconComp as typeof ShoppingBag;
                  return (
                    <div className="stat-card" key={label as string}>
                      <span>
                        {label as string}
                        <Icon size={18} />
                      </span>
                      <strong>{value as string}</strong>
                    </div>
                  );
                })}
              </div>

              {role === 'admin' && (
                <div className="dashboard-box">
                  <h3>Order activity</h3>
                  <div className="chart-bars">
                    {statusBars.map((bar) => (
                      <div key={bar.label}>
                        <span style={{ height: `${Math.max(8, Math.round((bar.count / maxBar) * 100))}%` }} />
                        <small>
                          {bar.label} ({bar.count})
                        </small>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="dashboard-box">
                <h3>
                  {role === 'admin' ? 'Recent orders' : role === 'seller' ? 'Recent sales' : 'Recent orders'}
                </h3>
                {(role === 'admin' ? allOrders : role === 'seller' ? sales : orders).slice(0, 5).map((order) => (
                  <div className="sample-row" key={order._id}>
                    <div>
                      <strong>{order.listingTitle}</strong>
                      <small>
                        {order.orderNumber} · {price(order.amount)} · {order.buyerName}
                      </small>
                    </div>
                    <span className={'status-pill status-' + order.status}>{order.status}</span>
                  </div>
                ))}
                {(role === 'admin' ? allOrders : role === 'seller' ? sales : orders).length === 0 && (
                  <p className="muted-copy">No orders recorded yet.</p>
                )}
              </div>
            </>
          ) : current === 'Profile' ? (
            <form className="dashboard-box profile-preview" onSubmit={handleSaveProfile}>
              <h3>Your profile</h3>
              <label>
                Full name
                <input
                  required
                  value={profileDraft.name}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, name: e.target.value }))}
                />
              </label>
              <label>
                Email address
                <input value={profile?.email || ''} disabled />
              </label>
              <label>
                Phone
                <input
                  value={profileDraft.phone}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="01XXXXXXXXX"
                />
              </label>
              <label>
                Address
                <textarea
                  rows={2}
                  value={profileDraft.address}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, address: e.target.value }))}
                  placeholder="City and delivery address"
                />
              </label>
              <label>
                Image URL
                <input
                  value={profileDraft.image}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, image: e.target.value }))}
                  placeholder="https://..."
                />
              </label>
              <button className="button primary" disabled={busy}>
                Save changes
              </button>
            </form>
          ) : current === 'Become a seller' ? (
            <div className="dashboard-box">
              <h3>Apply to sell</h3>
              {applications.some((a) => a.status === 'pending') ? (
                <p className="muted-copy">
                  Your seller application is pending admin review. Once approved, your account role upgrades to seller.
                </p>
              ) : (
                <form className="profile-preview" onSubmit={handleApplySeller}>
                  <label>
                    Shop or seller name
                    <input
                      required
                      value={appDraft.shopName}
                      onChange={(e) => setAppDraft((p) => ({ ...p, shopName: e.target.value }))}
                      placeholder="e.g. Dhaka Studio Finds"
                    />
                  </label>
                  <label>
                    What will you sell?
                    <textarea
                      required
                      rows={3}
                      value={appDraft.description}
                      onChange={(e) => setAppDraft((p) => ({ ...p, description: e.target.value }))}
                      placeholder="Describe the types of pre-owned goods you plan to list."
                    />
                  </label>
                  <div className="form-row-2">
                    <label>
                      Location
                      <input
                        required
                        value={appDraft.location}
                        onChange={(e) => setAppDraft((p) => ({ ...p, location: e.target.value }))}
                      />
                    </label>
                    <label>
                      Phone number
                      <input
                        required
                        value={appDraft.phone}
                        onChange={(e) => setAppDraft((p) => ({ ...p, phone: e.target.value }))}
                        placeholder="01XXXXXXXXX"
                      />
                    </label>
                  </div>
                  <button className="button primary" disabled={busy}>
                    Submit application
                  </button>
                </form>
              )}

              {applications.length > 0 && (
                <div className="sub-section">
                  <h3>Application history</h3>
                  {applications.map((app) => (
                    <div className="sample-row" key={app._id}>
                      <div>
                        <strong>{app.shopName}</strong>
                        <small>
                          {app.location} · {app.phone}
                          {app.reviewNote ? ` · Note: ${app.reviewNote}` : ''}
                        </small>
                      </div>
                      <span className={'status-pill status-' + app.status}>{app.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : current === 'My orders' || current === 'Purchases' ? (
            <div className="dashboard-box">
              <h3>{current}</h3>
              {orders.length === 0 ? (
                <p className="muted-copy">
                  No orders yet. <Link href="/browse" className="text-link">Browse listings</Link>
                </p>
              ) : (
                orders.map((order) => (
                  <div className="sample-row wrap-row" key={order._id}>
                    <div>
                      <strong>{order.listingTitle}</strong>
                      <small>
                        {order.orderNumber} · {price(order.amount)} · Payment: {order.paymentStatus}
                      </small>
                    </div>
                    <span className={'status-pill status-' + order.status}>{order.status}</span>
                    <div className="row-actions">
                      {order.status === 'pending' && (
                        <>
                          <button disabled={busy} onClick={() => handlePayOrder(order._id)}>
                            Pay now
                          </button>
                          <button
                            disabled={busy}
                            onClick={() =>
                              runAction(
                                () =>
                                  api(`/api/orders/${order._id}/status`, {
                                    method: 'PATCH',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ status: 'cancelled' }),
                                  }).then(() => {}),
                                'Order cancelled'
                              )
                            }
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {order.status === 'shipped' && (
                        <button
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              () =>
                                api(`/api/orders/${order._id}/status`, {
                                  method: 'PATCH',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ status: 'delivered' }),
                                }).then(() => {}),
                              'Marked delivered'
                            )
                          }
                        >
                          Confirm delivery
                        </button>
                      )}
                      {order.status === 'delivered' && (
                        <button onClick={() => setReviewOrder(order)}>Leave review</button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : current === 'Wishlist' ? (
            <div className="dashboard-box">
              <h3>Saved listings</h3>
              {wishlistItems.length === 0 ? (
                <p className="muted-copy">No saved listings yet.</p>
              ) : (
                wishlistItems.map((item) => (
                  <div className="sample-row" key={item._id}>
                    <div>
                      <Link href={`/listings/${item._id}`}>
                        <strong>{item.title}</strong>
                      </Link>
                      <small>
                        {item.location} · {price(item.price)}
                      </small>
                    </div>
                    <button
                      disabled={busy}
                      onClick={() =>
                        runAction(
                          () => api(`/api/me/wishlist/${encodeURIComponent(item._id)}`, { method: 'POST' }).then(() => {}),
                          'Removed from wishlist'
                        )
                      }
                    >
                      Remove
                    </button>
                  </div>
                ))
              )}
            </div>
          ) : current === 'My reviews' ? (
            <div className="dashboard-box">
              <h3>My reviews</h3>
              {myReviews.length === 0 ? (
                <p className="muted-copy">No reviews submitted yet.</p>
              ) : (
                myReviews.map((rev) => (
                  <div className="sample-row" key={rev._id}>
                    <div>
                      <strong>{rev.listingTitle}</strong>
                      <small>{rev.comment}</small>
                    </div>
                    <span className="status-pill">
                      <Star size={12} /> {rev.rating}/5
                    </span>
                  </div>
                ))
              )}
            </div>
          ) : current === 'My listings' ? (
            <>
              {listingFormOpen && (
                <form className="dashboard-box profile-preview" onSubmit={handleCreateListing}>
                  <h3>Submit a new listing</h3>
                  <label>
                    Title
                    <input
                      required
                      value={listingDraft.title}
                      onChange={(e) => setListingDraft((p) => ({ ...p, title: e.target.value }))}
                      placeholder="e.g. Mechanical Keyboard"
                    />
                  </label>
                  <label>
                    Description
                    <textarea
                      required
                      rows={3}
                      value={listingDraft.description}
                      onChange={(e) => setListingDraft((p) => ({ ...p, description: e.target.value }))}
                    />
                  </label>
                  <div className="form-row-2">
                    <label>
                      Price (BDT)
                      <input
                        type="number"
                        min="1"
                        required
                        value={listingDraft.price}
                        onChange={(e) => setListingDraft((p) => ({ ...p, price: e.target.value }))}
                      />
                    </label>
                    <label>
                      Category
                      <select
                        value={listingDraft.categoryId}
                        onChange={(e) => setListingDraft((p) => ({ ...p, categoryId: e.target.value }))}
                      >
                        {categories.map((cat) => (
                          <option key={cat._id} value={cat._id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="form-row-2">
                    <label>
                      Condition
                      <select
                        value={listingDraft.condition}
                        onChange={(e) => setListingDraft((p) => ({ ...p, condition: e.target.value }))}
                      >
                        <option value="new">New</option>
                        <option value="like-new">Like new</option>
                        <option value="used">Used</option>
                        <option value="refurbished">Refurbished</option>
                      </select>
                    </label>
                    <label>
                      Location
                      <input
                        required
                        value={listingDraft.location}
                        onChange={(e) => setListingDraft((p) => ({ ...p, location: e.target.value }))}
                      />
                    </label>
                  </div>
                  <label>
                    Image URL
                    <input
                      value={listingDraft.image}
                      onChange={(e) => setListingDraft((p) => ({ ...p, image: e.target.value }))}
                      placeholder="/images/laptop.jpg or https://..."
                    />
                  </label>
                  <button className="button primary" disabled={busy}>
                    Submit for approval
                  </button>
                </form>
              )}

              <div className="dashboard-box seller-listings-panel">
                <div className="seller-listings-heading">
                  <div>
                    <h3>Your listings</h3>
                    <p>Track the status of your submitted items.</p>
                  </div>
                  <span className="seller-listings-count">
                    {myListings.length} {myListings.length === 1 ? 'listing' : 'listings'}
                  </span>
                </div>
                {myListings.length === 0 ? (
                  <p className="seller-listings-empty">No listings yet. Use New listing to get started.</p>
                ) : (
                  <ul className="seller-listings-list">
                  {myListings.map((item) => (
                    <li className="seller-listing-row" key={item._id}>
                      <div className="seller-listing-details">
                        <strong>{item.title}</strong>
                        <small>
                          {item.categoryId} · {item.location} · {price(item.price)}
                        </small>
                      </div>
                      <div className="seller-listing-actions">
                        <span className={'status-pill status-' + (item.status || 'pending')}>
                          {item.status || 'pending'}
                        </span>
                        {item.status !== 'sold' && (
                          <button
                            type="button"
                            className="seller-listing-delete"
                            aria-label={`Delete ${item.title}`}
                            disabled={busy}
                            onClick={() =>
                              runAction(
                                () => api(`/api/seller/listings/${item._id}`, { method: 'DELETE' }).then(() => {}),
                                'Listing deleted'
                              )
                            }
                          >
                            <Trash2 size={16} aria-hidden="true" /> Delete
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                  </ul>
                )}
              </div>
            </>
          ) : current === 'Sales' ? (
            <div className="dashboard-box">
              <h3>Incoming sales</h3>
              {sales.length === 0 ? (
                <p className="muted-copy">No sales yet.</p>
              ) : (
                sales.map((order) => (
                  <div className="sample-row wrap-row" key={order._id}>
                    <div>
                      <strong>{order.listingTitle}</strong>
                      <small>
                        {order.orderNumber} · {order.buyerName} · {price(order.amount)} · Ship to: {order.shippingAddress}
                      </small>
                    </div>
                    <span className={'status-pill status-' + order.status}>{order.status}</span>
                    {order.status === 'paid' && (
                      <button
                        disabled={busy}
                        onClick={() =>
                          runAction(
                            () =>
                              api(`/api/orders/${order._id}/status`, {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ status: 'shipped' }),
                              }).then(() => {}),
                            'Order marked shipped'
                          )
                        }
                      >
                        Mark shipped
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          ) : current === 'Users' && role === 'admin' ? (
            <div className="dashboard-box">
              <h3>All users</h3>
              {allUsers.map((u) => (
                <div className="sample-row wrap-row" key={u.id}>
                  <div>
                    <strong>{u.name}</strong>
                    <small>{u.email}</small>
                  </div>
                  <select
                    aria-label={`Role for ${u.email}`}
                    className="role-select"
                    value={u.role}
                    disabled={busy}
                    onChange={(e) =>
                      runAction(
                        () =>
                          api(`/api/admin/users/${u.id}/role`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ role: e.target.value }),
                          }).then(() => {}),
                        'User role updated'
                      )
                    }
                  >
                    <option value="user">user</option>
                    <option value="seller">seller</option>
                    <option value="admin">admin</option>
                  </select>
                </div>
              ))}
            </div>
          ) : current === 'Seller applications' && role === 'admin' ? (
            <div className="dashboard-box">
              <h3>Seller applications</h3>
              {applications.length === 0 ? (
                <p className="muted-copy">No seller applications yet.</p>
              ) : (
                applications.map((app) => (
                  <div className="sample-row wrap-row" key={app._id}>
                    <div>
                      <strong>{app.shopName}</strong>
                      <small>
                        {app.userName} ({app.userEmail}) · {app.location} · {app.phone}
                      </small>
                      <small>{app.description}</small>
                    </div>
                    <span className={'status-pill status-' + app.status}>{app.status}</span>
                    {app.status === 'pending' && (
                      <div className="row-actions">
                        <button
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              () =>
                                api(`/api/admin/seller-applications/${app._id}`, {
                                  method: 'PATCH',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ status: 'approved' }),
                                }).then(() => {}),
                              'Seller approved'
                            )
                          }
                        >
                          <Check size={14} /> Approve
                        </button>
                        <button
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              () =>
                                api(`/api/admin/seller-applications/${app._id}`, {
                                  method: 'PATCH',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ status: 'rejected' }),
                                }).then(() => {}),
                              'Seller rejected'
                            )
                          }
                        >
                          <X size={14} /> Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          ) : current === 'Listings' && role === 'admin' ? (
            <div className="dashboard-box">
              <h3>Moderate listings</h3>
              {allListings.map((item) => (
                <div className="sample-row wrap-row" key={item._id}>
                  <div>
                    <strong>{item.title}</strong>
                    <small>
                      {item.sellerName} · {item.categoryId} · {price(item.price)}
                    </small>
                  </div>
                  <span className={'status-pill status-' + (item.status || 'pending')}>
                    {item.status || 'pending'}
                  </span>
                  <div className="row-actions">
                    {item.status !== 'approved' && item.status !== 'sold' && (
                      <button
                        disabled={busy}
                        onClick={() =>
                          runAction(
                            () =>
                              api(`/api/admin/listings/${item._id}/status`, {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ status: 'approved' }),
                              }).then(() => {}),
                            'Listing approved'
                          )
                        }
                      >
                        Approve
                      </button>
                    )}
                    {item.status !== 'rejected' && item.status !== 'sold' && (
                      <button
                        disabled={busy}
                        onClick={() =>
                          runAction(
                            () =>
                              api(`/api/admin/listings/${item._id}/status`, {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ status: 'rejected' }),
                              }).then(() => {}),
                            'Listing rejected'
                          )
                        }
                      >
                        Reject
                      </button>
                    )}
                    <button
                      disabled={busy}
                      onClick={() =>
                        runAction(
                          () =>
                            api(`/api/admin/listings/${item._id}/status`, {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ isFeatured: !item.isFeatured }),
                            }).then(() => {}),
                          item.isFeatured ? 'Removed from featured' : 'Marked featured'
                        )
                      }
                    >
                      {item.isFeatured ? 'Unfeature' : 'Feature'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : current === 'Categories' && role === 'admin' ? (
            <>
              <form className="dashboard-box profile-preview" onSubmit={handleCreateCategory}>
                <h3>Add category</h3>
                <div className="form-row-2">
                  <label>
                    Name
                    <input
                      required
                      value={catDraft.name}
                      onChange={(e) => setCatDraft((p) => ({ ...p, name: e.target.value }))}
                      placeholder="e.g. Cameras"
                    />
                  </label>
                  <label>
                    Image URL
                    <input
                      value={catDraft.image}
                      onChange={(e) => setCatDraft((p) => ({ ...p, image: e.target.value }))}
                    />
                  </label>
                </div>
                <label>
                  Description
                  <input
                    value={catDraft.description}
                    onChange={(e) => setCatDraft((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Short description"
                  />
                </label>
                <button className="button primary" disabled={busy}>
                  Create category
                </button>
              </form>
              <div className="dashboard-box">
                <h3>All categories</h3>
                {categories.map((cat) => (
                  <div className="sample-row wrap-row" key={cat._id}>
                    <div>
                      <strong>{cat.name}</strong>
                      <small>
                        {cat._id} · {cat.description}
                      </small>
                    </div>
                    <span className="status-pill">{cat.isActive === false ? 'Hidden' : 'Active'}</span>
                    <button
                      disabled={busy}
                      onClick={() =>
                        runAction(
                          () => api(`/api/admin/categories/${cat._id}`, { method: 'DELETE' }).then(() => {}),
                          'Category deleted'
                        )
                      }
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </>
          ) : current === 'Orders' && role === 'admin' ? (
            <div className="dashboard-box">
              <h3>All orders</h3>
              {allOrders.length === 0 ? (
                <p className="muted-copy">No orders yet.</p>
              ) : (
                allOrders.map((order) => (
                  <div className="sample-row wrap-row" key={order._id}>
                    <div>
                      <strong>{order.listingTitle}</strong>
                      <small>
                        {order.orderNumber} · {order.buyerName} · {price(order.amount)} · {order.paymentStatus}
                      </small>
                    </div>
                    <span className={'status-pill status-' + order.status}>{order.status}</span>
                    <div className="row-actions">
                      {order.status === 'paid' && (
                        <button
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              () =>
                                api(`/api/orders/${order._id}/status`, {
                                  method: 'PATCH',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ status: 'shipped' }),
                                }).then(() => {}),
                              'Marked shipped'
                            )
                          }
                        >
                          Ship
                        </button>
                      )}
                      {['paid', 'shipped', 'delivered'].includes(order.status) && (
                        <button
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              () =>
                                api(`/api/orders/${order._id}/status`, {
                                  method: 'PATCH',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ status: 'refunded' }),
                                }).then(() => {}),
                              'Order refunded'
                            )
                          }
                        >
                          Refund
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : current === 'Payments' && role === 'admin' ? (
            <div className="dashboard-box">
              <h3>Verified SSLCommerz payments</h3>
              {allPayments.length === 0 ? (
                <p className="muted-copy">No verified payments yet.</p>
              ) : (
                allPayments.map((pay) => (
                  <div className="sample-row wrap-row" key={pay._id}>
                    <div>
                      <strong>{pay.providerTransactionId}</strong>
                      <small>
                        {pay.orderNumber} · {pay.listingTitle} · {pay.buyerName} · {price(pay.amount)}
                      </small>
                    </div>
                    <span className={'status-pill status-' + pay.status}>{pay.status}</span>
                  </div>
                ))
              )}
            </div>
          ) : current === 'Reviews' && role === 'admin' ? (
            <div className="dashboard-box">
              <h3>Reviews moderation</h3>
              {allReviews.length === 0 ? (
                <p className="muted-copy">No reviews yet.</p>
              ) : (
                allReviews.map((rev) => (
                  <div className="sample-row wrap-row" key={rev._id}>
                    <div>
                      <strong>
                        {rev.listingTitle} ({rev.rating}/5)
                      </strong>
                      <small>
                        {rev.buyerName}: {rev.comment}
                      </small>
                    </div>
                    <button
                      disabled={busy}
                      onClick={() =>
                        runAction(
                          () => api(`/api/admin/reviews/${rev._id}`, { method: 'DELETE' }).then(() => {}),
                          'Review removed'
                        )
                      }
                    >
                      Delete
                    </button>
                  </div>
                ))
              )}
            </div>
          ) : current === 'Reports' && role === 'admin' ? (
            <div className="dashboard-box">
              <h3>Listing reports</h3>
              {allReports.length === 0 ? (
                <p className="muted-copy">No reports submitted yet.</p>
              ) : (
                allReports.map((rep) => (
                  <div className="sample-row wrap-row" key={rep._id}>
                    <div>
                      <strong>{rep.listingTitle}</strong>
                      <small>
                        {rep.reason} · by {rep.reporterName}
                        {rep.details ? ` · ${rep.details}` : ''}
                      </small>
                    </div>
                    <span className={'status-pill status-' + rep.status}>{rep.status}</span>
                    {rep.status === 'pending' && (
                      <div className="row-actions">
                        <button
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              () =>
                                api(`/api/admin/reports/${rep._id}`, {
                                  method: 'PATCH',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ status: 'resolved' }),
                                }).then(() => {}),
                              'Report resolved'
                            )
                          }
                        >
                          Resolve
                        </button>
                        <button
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              () =>
                                api(`/api/admin/reports/${rep._id}`, {
                                  method: 'PATCH',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ status: 'dismissed' }),
                                }).then(() => {}),
                              'Report dismissed'
                            )
                          }
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          ) : null}
        </section>
      </div>

      {reviewOrder && (
        <div className="preview-modal" role="dialog" aria-modal="true" aria-label="Leave review">
          <div>
            <button onClick={() => setReviewOrder(null)} aria-label="Close">
              <X size={18} />
            </button>
            <h2>Review {reviewOrder.listingTitle}</h2>
            <form className="profile-preview" onSubmit={handleSubmitReview}>
              <label>
                Rating
                <select value={reviewRating} onChange={(e) => setReviewRating(Number(e.target.value))}>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} star{n > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Comment
                <textarea
                  required
                  minLength={4}
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share how the item matched the description."
                />
              </label>
              <button className="button primary" disabled={busy}>
                Submit review
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

function ShieldIcon({ size }: { size: number }) {
  return <Users size={size} />;
}

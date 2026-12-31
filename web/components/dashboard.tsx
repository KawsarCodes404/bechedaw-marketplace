'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'motion/react';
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
  Pencil,
  ArrowUpRight,
  Printer,
  Search,
  Bell,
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
import { downloadReceipt } from '../lib/receipt';

const MENUS: Record<Role, string[]> = {
  user: ['Overview', 'My orders', 'Wishlist', 'My reviews', 'Profile', 'Become a seller'],
  seller: ['Overview', 'My listings', 'Sales', 'Purchases', 'Profile'],
  admin: ['Overview', 'Users', 'Sellers', 'Listings', 'Categories', 'Orders', 'Transactions', 'Reviews', 'Reports', 'Profile'],
};

const toSlug = (label: string) => ({ 'My orders': 'orders', 'My listings': 'listings', 'My reviews': 'reviews', 'Become a seller': 'become-seller' }[label] || label.toLowerCase().replaceAll(' ', '-'));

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
  detail,
  action,
  userName,
}: {
  role: Role;
  section?: string;
  detail?: string;
  action?: string;
  userName: string;
}) {
  const menu = MENUS[role];
  const current = menu.find((label) => toSlug(label) === section) || (section === 'seller-applications' ? 'Sellers' : section === 'payments' ? 'Transactions' : section === 'my-listings' ? 'My listings' : section === 'my-orders' ? 'My orders' : section === 'my-reviews' ? 'My reviews' : section === 'become-a-seller' ? 'Become a seller' : 'Overview');
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [listingSort, setListingSort] = useState('newest');
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Listing | null>(null);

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
    image: '',
  });

  const [appDraft, setAppDraft] = useState({ shopName: '', description: '', location: 'Dhaka', phone: '' });
  const [catDraft, setCatDraft] = useState({ name: '', description: '', image: '/images/chair.jpg' });
  const [profileDraft, setProfileDraft] = useState({ name: userName, phone: '', address: '', image: '' });
  const [busy, setBusy] = useState(false);
  const editingListing = role === 'seller' && current === 'My listings' && action === 'edit' ? myListings.find(item => item._id === detail) : undefined;

  useEffect(() => { setSearch(''); setFilter('all'); setPaymentFilter('all'); setDateFilter(''); setListingSort('newest'); }, [section]);
  useEffect(() => {
    if (editingListing) {
      setListingDraft({ title: editingListing.title, description: editingListing.description, price: String(editingListing.price), categoryId: editingListing.categoryId, condition: editingListing.condition, location: editingListing.location, image: editingListing.images.join('\n') });
      setListingFormOpen(true);
    } else if (role === 'seller' && current === 'My listings') {
      setListingFormOpen(detail === 'create');
      if (detail === 'create') setListingDraft({ title: '', description: '', price: '', categoryId: categories[0]?._id || 'electronics', condition: 'like-new', location: 'Dhaka', image: '' });
    }
  }, [editingListing, detail, role, current, categories]);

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
        const [list, sls, ord, rev] = await Promise.all([
          api<{ data: Listing[] }>('/api/seller/listings'),
          api<{ data: Order[] }>('/api/orders/sales'),
          api<{ data: Order[] }>('/api/orders/mine'),
          api<{ data: Review[] }>('/api/reviews/mine'),
        ]);
        setMyListings(list.data);
        setSales(sls.data);
        setOrders(ord.data);
        setMyReviews(rev.data);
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
      await api(editingListing ? `/api/seller/listings/${editingListing._id}` : '/api/seller/listings', {
        method: editingListing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...listingDraft,
          price: Number(listingDraft.price),
          images: listingDraft.image.split('\n').map(value => value.trim()).filter(Boolean).slice(0, 6),
        }),
      });
      setListingDraft({
        title: '',
        description: '',
        price: '',
        categoryId: categories[0]?._id || 'electronics',
        condition: 'like-new',
        location: 'Dhaka',
        image: '',
      });
      setListingFormOpen(false);
      router.push('/dashboard/seller/listings');
    }, editingListing ? 'Listing updated and submitted for review' : 'Listing submitted for review');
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
  const matches = (value: string, status?: string) => value.toLowerCase().includes(search.trim().toLowerCase()) && (filter === 'all' || status === filter);
  const selectedOrder = detail && (current === 'My orders' || current === 'Purchases' || current === 'Orders')
    ? (role === 'admin' ? allOrders : orders).find(order => order._id === detail) : undefined;
  const activity = role === 'admin'
    ? applications.filter(app => app.status === 'pending').map(app => ({ id: app._id, title: `Seller application from ${app.shopName}`, date: app.createdAt, href: '/dashboard/admin/sellers' }))
    : [
        ...applications.map(app => ({ id: app._id, title: `Seller application ${app.status}`, date: app.createdAt, href: '/dashboard/user/become-seller' })),
        ...myListings.filter(item => item.status === 'approved' || item.status === 'rejected').map(item => ({ id: item._id, title: `${item.title} · ${item.status}`, date: item.createdAt, href: '/dashboard/seller/listings' })),
        ...(role === 'seller' ? sales : orders).map(order => ({ id: order._id, title: `${order.listingTitle} · ${order.status}`, date: order.createdAt, href: `/dashboard/${role}/${role === 'seller' ? 'sales' : 'orders'}` })),
      ];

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
          <div className="dashboard-menu-label">Workspace</div>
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
            {role === 'seller' && current === 'My listings' && !detail && (
              <Link className="button primary" href="/dashboard/seller/listings/create">
                <Plus size={15} /> New listing
              </Link>
            )}
          </div>

          {loading ? (
            <div className="dashboard-box">
              <LoaderCircle className="spin" size={18} /> Loading dashboard…
            </div>
          ) : current === 'Overview' ? (
            <motion.div initial={reducedMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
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

              <ActivityTrends analytics={analytics} reducedMotion={!!reducedMotion} role={role}/>

              <div className="dashboard-box"><h3 className="activity-title"><Bell size={17}/> Recent activity</h3>
                {activity.length ? activity.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map(event => <div className="sample-row" key={event.id}><div><Link className="text-link" href={event.href}>{event.title}</Link><small>{new Date(event.date).toLocaleDateString('en-GB')}</small></div></div>) : <p className="muted-copy">Your recent marketplace updates will appear here.</p>}
              </div>

              {role === 'user' && <div className="dashboard-box"><h3>Recent reviews</h3>{myReviews.length ? myReviews.slice(0, 3).map(review => <div className="sample-row" key={review._id}><div><strong>{review.listingTitle}</strong><small>{review.comment}</small></div><span>{review.rating}/5</span></div>) : <p className="muted-copy">Reviews you leave after delivery will appear here.</p>}</div>}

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
            </motion.div>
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
          ) : detail && ['My orders', 'Purchases', 'Orders'].includes(current) && !selectedOrder ? (
            <div className="dashboard-box"><p>Order not found.</p><Link className="text-link" href={`/dashboard/${role}/${toSlug(current)}`}>Back to orders</Link></div>
          ) : selectedOrder ? (
            <OrderDetails order={selectedOrder} backHref={`/dashboard/${role}/${toSlug(current)}`}
              onDelivered={role !== 'admin' && selectedOrder.status === 'shipped' ? () => void runAction(() => api(`/api/orders/${selectedOrder._id}/status`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'delivered' }) }).then(() => {}), 'Marked delivered') : undefined}
              onReview={role !== 'admin' && selectedOrder.status === 'delivered' && !myReviews.some(review => review.orderId === selectedOrder._id) ? () => setReviewOrder(selectedOrder) : undefined}
              busy={busy}/>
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
                      <Link className="listing-edit-link" href={`/dashboard/${role}/${toSlug(current)}/${order._id}`}>Details <ArrowUpRight size={14}/></Link>
                      {order.status === 'pending' && (
                        <>
                          <button disabled={busy} onClick={() => handlePayOrder(order._id)}>
                            Pay now
                          </button>
                          <button
                            disabled={busy}
                            onClick={() => {
                              if (!window.confirm('Cancel this order?')) return;
                              void runAction(
                                () =>
                                  api(`/api/orders/${order._id}/status`, {
                                    method: 'PATCH',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ status: 'cancelled' }),
                                  }).then(() => {}),
                                'Order cancelled'
                              );
                            }}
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
              {action === 'edit' && !editingListing && <div className="dashboard-box">Listing not found. <Link className="text-link" href="/dashboard/seller/listings">Back to listings</Link></div>}
              {listingFormOpen && (
                <form className="dashboard-box profile-preview" onSubmit={handleCreateListing}>
                  <h3>{editingListing ? 'Edit listing' : 'Submit a new listing'}</h3>
                  <label>
                    Title
                    <input
                      required
                      minLength={3}
                      maxLength={120}
                      value={listingDraft.title}
                      onChange={(e) => setListingDraft((p) => ({ ...p, title: e.target.value }))}
                      placeholder="e.g. Mechanical Keyboard"
                    />
                  </label>
                  <label>
                    Description
                    <textarea
                      required
                      minLength={10}
                      maxLength={2000}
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
                    Image URLs
                    <textarea
                      rows={3}
                      required
                      value={listingDraft.image}
                      onChange={(e) => setListingDraft((p) => ({ ...p, image: e.target.value }))}
                      placeholder="One image URL per line, up to 6"
                    />
                  </label>
                  <button className="button primary" disabled={busy}>
                    {busy ? 'Saving…' : editingListing ? 'Save for review' : 'Submit for approval'}
                  </button>
                  <Link className="text-link" href="/dashboard/seller/listings">Cancel</Link>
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
                          {item.categoryId} · {item.location} · {price(item.price)} · {item.views} views · {new Date(item.createdAt).toLocaleDateString('en-GB')}
                        </small>
                      </div>
                      <div className="seller-listing-actions">
                        <span className={'status-pill status-' + (item.status || 'pending')}>
                          {item.status || 'pending'}
                        </span>
                        {item.status !== 'sold' && (
                          <Link className="listing-edit-link" href={`/dashboard/seller/listings/${item._id}/edit`}><Pencil size={15}/> Edit</Link>
                        )}
                        {item.status !== 'sold' && (
                          <button
                            type="button"
                            className="seller-listing-delete"
                            aria-label={`Delete ${item.title}`}
                            disabled={busy}
                            onClick={() => setDeleteTarget(item)}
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
              <DashboardFilters search={search} setSearch={setSearch} filter={filter} setFilter={setFilter} options={['user','seller','admin']}/>
              {allUsers.filter(u => matches(`${u.name} ${u.email}`, u.role)).map((u) => (
                <div className="sample-row wrap-row" key={u.id}>
                  <div>
                    <strong>{u.name}</strong>
                    <small>{u.email}</small>
                    <details className="directory-entry"><summary>Order history</summary>{allOrders.filter(order => order.buyerId === u.id).map(order => <p key={order._id}><Link className="text-link" href={`/dashboard/admin/orders/${order._id}`}>{order.orderNumber}</Link> · {price(order.amount)}</p>)}{!allOrders.some(order => order.buyerId === u.id) && <p>No orders yet.</p>}</details>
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
          ) : current === 'Sellers' && role === 'admin' ? (
            <><div className="dashboard-box">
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
            </div><div className="dashboard-box"><h3>Seller directory</h3>
              <DashboardFilters search={search} setSearch={setSearch} filter={filter} setFilter={setFilter} options={['approved']}/>
              {allUsers.filter(user => user.role === 'seller' && matches(`${user.name} ${user.email}`, 'approved')).map(user => <details className="directory-entry" key={user.id}>
                <summary><strong>{user.name}</strong><span>{user.email}</span></summary>
                <p>{allListings.filter(item => item.sellerId === user.id).length} listings · {allOrders.filter(order => order.sellerId === user.id).length} sales</p>
                {allListings.filter(item => item.sellerId === user.id).map(item => <div className="sample-row" key={item._id}><strong>{item.title}</strong><span className={`status-pill status-${item.status}`}>{item.status}</span></div>)}
                {allOrders.filter(order => order.sellerId === user.id).map(order => <div className="sample-row" key={order._id}><Link className="text-link" href={`/dashboard/admin/orders/${order._id}`}>{order.orderNumber}</Link><span>{price(order.amount)}</span></div>)}
              </details>)}
              {!allUsers.some(user => user.role === 'seller' && matches(`${user.name} ${user.email}`, 'approved')) && <p className="muted-copy">No matching sellers.</p>}
            </div></>
          ) : current === 'Listings' && role === 'admin' ? (
            <div className="dashboard-box">
              <h3>Moderate listings</h3>
              <DashboardFilters search={search} setSearch={setSearch} filter={filter} setFilter={setFilter} options={['pending','approved','active','rejected','sold']}/>
              <label className="dashboard-sort">Sort <select value={listingSort} onChange={e => setListingSort(e.target.value)}><option value="newest">Newest first</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></label>
              {allListings.filter(item => matches(`${item.title} ${item.sellerName} ${item.categoryId}`, item.status)).sort((a,b) => listingSort === 'low' ? a.price - b.price : listingSort === 'high' ? b.price - a.price : b.createdAt.localeCompare(a.createdAt)).map((item) => (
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
              <form className="dashboard-box profile-preview" onSubmit={e => {
                if (!editingCategory) { void handleCreateCategory(e); return; }
                e.preventDefault();
                void runAction(async () => {
                  await api(`/api/admin/categories/${editingCategory}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(catDraft) });
                  setEditingCategory(null);
                  setCatDraft({ name: '', description: '', image: '/images/chair.jpg' });
                }, 'Category updated');
              }}>
                <h3>{editingCategory ? 'Edit category' : 'Add category'}</h3>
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
                  {editingCategory ? 'Save category' : 'Create category'}
                </button>
                {editingCategory && <button type="button" className="button outline" onClick={() => { setEditingCategory(null); setCatDraft({ name: '', description: '', image: '/images/chair.jpg' }); }}>Cancel editing</button>}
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
                    <button disabled={busy} onClick={() => { setEditingCategory(cat._id); setCatDraft({ name: cat.name, description: cat.description, image: cat.image }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button>
                    <button disabled={busy} onClick={() => runAction(() => api(`/api/admin/categories/${cat._id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isActive: cat.isActive === false }) }).then(() => {}), cat.isActive === false ? 'Category activated' : 'Category hidden')}>{cat.isActive === false ? 'Activate' : 'Hide'}</button>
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
              <DashboardFilters search={search} setSearch={setSearch} filter={filter} setFilter={setFilter} options={['pending','paid','shipped','delivered','cancelled','refunded']}/>
              <div className="dashboard-extra-filters"><label>Payment <select value={paymentFilter} onChange={e => setPaymentFilter(e.target.value)}><option value="all">All payments</option>{['unpaid','paid','failed','refunded'].map(status => <option key={status} value={status}>{status}</option>)}</select></label><label>Date <input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)}/></label>{dateFilter && <button className="text-button" onClick={() => setDateFilter('')}>Clear date</button>}</div>
              {allOrders.length === 0 ? (
                <p className="muted-copy">No orders yet.</p>
              ) : (
                allOrders.filter(order => matches(`${order.orderNumber} ${order.buyerName} ${order.listingTitle}`, order.status) && (paymentFilter === 'all' || order.paymentStatus === paymentFilter) && (!dateFilter || order.createdAt.slice(0, 10) === dateFilter)).map((order) => (
                  <div className="sample-row wrap-row" key={order._id}>
                    <div>
                      <strong>{order.listingTitle}</strong>
                      <small>
                        {order.orderNumber} · {order.buyerName} · {price(order.amount)} · {order.paymentStatus}
                      </small>
                    </div>
                    <span className={'status-pill status-' + order.status}>{order.status}</span>
                    <div className="row-actions">
                      <Link className="listing-edit-link" href={`/dashboard/admin/orders/${order._id}`}>Details <ArrowUpRight size={14}/></Link>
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
          ) : current === 'Transactions' && role === 'admin' ? (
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
      {deleteTarget && <div className="preview-modal" role="dialog" aria-modal="true" aria-label="Delete listing">
        <div><button onClick={() => setDeleteTarget(null)} aria-label="Close"><X size={18}/></button>
          <h2>Delete listing?</h2><p>Remove “{deleteTarget.title}” from your listings?</p>
          <div className="detail-actions"><button className="button outline" onClick={() => setDeleteTarget(null)}>Keep listing</button>
            <button className="seller-listing-delete" disabled={busy} onClick={() => { const id = deleteTarget._id; void runAction(async () => { await api(`/api/seller/listings/${id}`, { method: 'DELETE' }); setDeleteTarget(null); }, 'Listing deleted'); }}>Delete listing</button></div>
        </div>
      </div>}
    </main>
  );
}

function ShieldIcon({ size }: { size: number }) {
  return <Users size={size} />;
}

function DashboardFilters({ search, setSearch, filter, setFilter, options }: {
  search: string; setSearch: (value: string) => void; filter: string; setFilter: (value: string) => void; options: string[];
}) {
  return <div className="dashboard-filters">
    <label><Search size={16}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search this list" aria-label="Search this list"/></label>
    <select value={filter} onChange={e => setFilter(e.target.value)} aria-label="Filter by status">
      <option value="all">All statuses</option>{options.map(option => <option key={option} value={option}>{option}</option>)}
    </select>
  </div>;
}

function ActivityTrends({ analytics, reducedMotion, role }: { analytics: DashboardAnalytics | null; reducedMotion: boolean; role: Role }) {
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + i, 1));
    const key = date.toISOString().slice(0, 7);
    return { key, label: date.toLocaleDateString('en', { month: 'short', timeZone: 'UTC' }), orders: analytics?.orders.monthly?.find(row => row._id === key)?.count || 0, listings: analytics?.listings.monthly?.find(row => row._id === key)?.count || 0 };
  });
  const max = Math.max(1, ...months.flatMap(month => [month.orders, month.listings]));
  return <section className="dashboard-box trend-panel" aria-label="Monthly marketplace activity">
    <div className="trend-heading"><div><h3>Activity over time</h3><p>{role === 'user' ? 'Orders by month' : 'Listings and orders by month'}</p></div><span>Last 6 months</span></div>
    <div className="trend-legend"><span><i/> Orders</span>{role !== 'user' && <span><i/> Listings</span>}</div>
    <div className="trend-chart">{months.map(month => <div className="trend-column" key={month.key} aria-label={`${month.label}: ${month.orders} orders, ${month.listings} listings`}>
      <div className="trend-bars">{(role === 'user' ? [month.orders] : [month.orders, month.listings]).map((value, i) => <motion.div key={i} className={i ? 'trend-listings' : 'trend-orders'} initial={reducedMotion ? false : { scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: .45 }} style={{ height: `${Math.max(2, value / max * 100)}%` }}/>)}</div>
      <small>{month.label}</small>
    </div>)}</div>
  </section>;
}

function OrderDetails({ order, backHref, onDelivered, onReview, busy }: { order: Order; backHref: string; onDelivered?: () => void; onReview?: () => void; busy: boolean }) {
  const steps = ['pending', 'paid', 'shipped', 'delivered'];
  const index = steps.indexOf(order.status);
  return <div className="dashboard-box order-detail">
    <Link className="text-link no-print" href={backHref}>← Back to orders</Link>
    <div className="order-detail-heading"><div><p>Order {order.orderNumber}</p><h3>{order.listingTitle}</h3></div><span className={`status-pill status-${order.status}`}>{order.status}</span></div>
    <div className="order-detail-product">{order.listingImage && <img src={order.listingImage} alt=""/>}<div><strong>{order.listingTitle}</strong><p>Seller: {order.sellerName}</p><strong>{price(order.amount)}</strong></div></div>
    <dl className="order-facts"><div><dt>Payment</dt><dd>{order.paymentStatus}</dd></div><div><dt>Placed</dt><dd>{new Date(order.createdAt).toLocaleDateString('en-GB')}</dd></div><div><dt>Delivery address</dt><dd>{order.shippingAddress}</dd></div></dl>
    <ol className="order-timeline">{steps.map((step, i) => <li className={i <= index ? 'complete' : ''} key={step}><span>{i <= index ? <Check size={14}/> : i + 1}</span>{step}</li>)}</ol>
    {index < 0 && <p>Order status: {order.status}</p>}
    <div className="detail-actions no-print">
      {onDelivered && <button className="button primary" disabled={busy} onClick={onDelivered}>Mark as delivered</button>}
      {onReview && <button className="button primary" onClick={onReview}>Leave a review</button>}
    </div>
    {order.paymentStatus === 'paid' && <div className="detail-actions no-print">
      <button className="button outline" onClick={() => void downloadReceipt(order).catch(() => toast('Receipt could not be downloaded. Please try again.'))}>Download PDF receipt</button>
      <button className="button outline" onClick={() => window.print()}><Printer size={16}/> Print</button>
    </div>}
  </div>;
}

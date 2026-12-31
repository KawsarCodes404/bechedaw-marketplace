'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  Check,
  Clock,
  Download,
  Edit3,
  Heart,
  LoaderCircle,
  Package,
  Plus,
  Search,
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
import type { Role, SellerStatus } from '../lib/roles';

type MenuItem = { label: string; slug: string };

const MENUS: Record<Role, MenuItem[]> = {
  user: [
    { label: 'Overview', slug: '' },
    { label: 'My orders', slug: 'orders' },
    { label: 'Wishlist', slug: 'wishlist' },
    { label: 'My reviews', slug: 'reviews' },
    { label: 'Become a seller', slug: 'become-seller' },
    { label: 'Profile', slug: 'profile' },
  ],
  seller: [
    { label: 'Overview', slug: '' },
    { label: 'My listings', slug: 'listings' },
    { label: 'Create listing', slug: 'listings/create' },
    { label: 'My sales', slug: 'sales' },
    { label: 'My purchases', slug: 'purchases' },
    { label: 'Profile', slug: 'profile' },
  ],
  admin: [
    { label: 'Overview', slug: '' },
    { label: 'Users', slug: 'users' },
    { label: 'Sellers', slug: 'sellers' },
    { label: 'Listings', slug: 'listings' },
    { label: 'Categories', slug: 'categories' },
    { label: 'Orders', slug: 'orders' },
    { label: 'Transactions', slug: 'transactions' },
    { label: 'Reviews', slug: 'reviews' },
    { label: 'Reports', slug: 'reports' },
    { label: 'Profile', slug: 'profile' },
  ],
};

const ALIAS_MAP: Record<string, string> = {
  'my-orders': 'orders',
  'my-reviews': 'reviews',
  'become-a-seller': 'become-seller',
  'my-listings': 'listings',
  'seller-applications': 'sellers',
  payments: 'transactions',
};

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

function downloadOrderReceipt(order: Order) {
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Receipt ${order.orderNumber}</title>
  <style>body{font-family:Arial,sans-serif;max-width:640px;margin:40px auto;color:#20332f;line-height:1.5}
  h1{color:#00746b;margin-bottom:4px}table{width:100%;border-collapse:collapse;margin-top:20px}
  td,th{padding:10px;border-bottom:1px solid #dfe3de;text-align:left}</style></head><body>
  <h1>Bechedaw.com Receipt</h1><p>Order <strong>${order.orderNumber}</strong></p>
  <table><tr><th>Item</th><td>${order.listingTitle}</td></tr>
  <tr><th>Buyer</th><td>${order.buyerName} (${order.buyerEmail})</td></tr>
  <tr><th>Seller</th><td>${order.sellerName}</td></tr>
  <tr><th>Shipping Address</th><td>${order.shippingAddress}</td></tr>
  <tr><th>Amount Paid</th><td><strong>BDT ${order.amount}</strong></td></tr>
  <tr><th>Payment Status</th><td>${order.paymentStatus}</td></tr>
  <tr><th>Transaction ID</th><td>${order.providerTransactionId}</td></tr>
  <tr><th>Order Status</th><td>${order.status}</td></tr>
  <tr><th>Date</th><td>${new Date(order.createdAt).toLocaleString()}</td></tr></table></body></html>`;
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bechedaw-receipt-${order.orderNumber}.html`;
  a.click();
  URL.revokeObjectURL(url);
}

export function DashboardClient({
  role,
  section,
  subId,
  subAction,
  userName,
  sellerStatus,
}: {
  role: Role;
  section?: string;
  subId?: string;
  subAction?: string;
  userName: string;
  sellerStatus: SellerStatus;
}) {
  const router = useRouter();
  const normalizedSection = section ? ALIAS_MAP[section] || section : '';
  const isCreateListingRoute = role === 'seller' && normalizedSection === 'listings' && subId === 'create';
  const isEditListingRoute = role === 'seller' && normalizedSection === 'listings' && Boolean(subId) && subAction === 'edit';
  const isOrderDetailRoute =
    (role === 'user' || role === 'seller') &&
    (normalizedSection === 'orders' || normalizedSection === 'purchases') &&
    Boolean(subId);

  const activeSlug = isCreateListingRoute ? 'listings/create' : normalizedSection;
  const menu = MENUS[role];
  const currentMenu = menu.find((item) => item.slug === activeSlug) || menu[0];

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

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

  // Filters & search
  const [userSearch, setUserSearch] = useState('');
  const [sellerStatusFilter, setSellerStatusFilter] = useState('all');
  const [listingSearch, setListingSearch] = useState('');
  const [listingStatusFilter, setListingStatusFilter] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');

  // Forms & modals
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const [listingDraft, setListingDraft] = useState({
    title: '',
    description: '',
    price: '',
    categoryId: 'electronics',
    condition: 'like-new',
    location: 'Dhaka',
    image: '/images/chair.jpg',
  });
  const [editLoadedId, setEditLoadedId] = useState('');

  const [appDraft, setAppDraft] = useState({
    shopName: '',
    description: '',
    location: 'Dhaka',
    phone: '',
    nidOrDocument: '',
  });
  const [catDraft, setCatDraft] = useState({ name: '', description: '', image: '/images/chair.jpg' });
  const [profileDraft, setProfileDraft] = useState({
    name: userName,
    phone: '',
    address: '',
    image: '',
    businessName: '',
    businessDescription: '',
  });

  const isPendingSeller = role === 'seller' && sellerStatus !== 'approved';

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [me, cats] = await Promise.all([api<UserProfile>('/api/me'), api<Category[]>('/api/categories')]);
      setProfile(me);
      setCategories(cats);
      setProfileDraft({
        name: me.name,
        phone: me.phone || '',
        address: me.address || '',
        image: me.image || '',
        businessName: me.businessName || '',
        businessDescription: me.businessDescription || '',
      });

      if (role === 'seller' && me.sellerStatus !== 'approved') {
        const apps = await api<{ data: SellerApplication[] }>('/api/seller-applications/me');
        setApplications(apps.data);
        setLoading(false);
        return;
      }

      const dash = await api<DashboardAnalytics>(`/api/dashboard/${role}`);
      setAnalytics(dash);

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

  useEffect(() => {
    if (isEditListingRoute && subId && editLoadedId !== subId) {
      const found = myListings.find((item) => item._id === subId);
      if (found) {
        setListingDraft({
          title: found.title,
          description: found.description,
          price: String(found.price),
          categoryId: found.categoryId,
          condition: found.condition,
          location: found.location,
          image: found.images[0] || '/images/chair.jpg',
        });
        setEditLoadedId(subId);
      }
    }
  }, [isEditListingRoute, subId, myListings, editLoadedId]);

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
      setAppDraft({ shopName: '', description: '', location: 'Dhaka', phone: '', nidOrDocument: '' });
    }, 'Seller application submitted');
  }

  async function handleSaveListing(e: FormEvent) {
    e.preventDefault();
    await runAction(async () => {
      if (isEditListingRoute && subId) {
        await api(`/api/seller/listings/${encodeURIComponent(subId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...listingDraft,
            price: Number(listingDraft.price),
            images: [listingDraft.image.trim() || '/images/chair.jpg'],
          }),
        });
        router.push('/dashboard/seller/listings');
      } else {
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
        router.push('/dashboard/seller/listings');
      }
    }, isEditListingRoute ? 'Listing updated and sent for re-approval' : 'Listing submitted for admin approval');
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

  // Pending / rejected seller gate
  if (isPendingSeller) {
    const liveStatus = profile?.sellerStatus || sellerStatus;
    return (
      <main className="container page payment-result">
        <div className="dashboard-box payment-result-card">
          <span className={`result-icon ${liveStatus === 'rejected' ? 'fail' : 'warn'}`}>
            <Clock size={28} />
          </span>
          <h1>
            {liveStatus === 'rejected'
              ? 'Seller application rejected'
              : 'Seller account awaiting approval'}
          </h1>
          <p>
            {liveStatus === 'rejected'
              ? 'Your seller application was rejected by an administrator. You can still browse and buy, or update your details and reapply.'
              : 'Your seller account is registered and currently pending admin approval. Once approved, you can create listings and access the Seller Dashboard.'}
          </p>
          {applications[0] && (
            <div className="result-details">
              <div className="sample-row">
                <span>Store</span>
                <strong>{applications[0].shopName}</strong>
              </div>
              <div className="sample-row">
                <span>Status</span>
                <span className={'status-pill status-' + applications[0].status}>{applications[0].status}</span>
              </div>
              {applications[0].reviewNote && (
                <div className="sample-row">
                  <span>Note</span>
                  <small>{applications[0].reviewNote}</small>
                </div>
              )}
            </div>
          )}
          <div className="detail-actions">
            <Link href="/browse" className="button primary">
              Browse marketplace
            </Link>
            <Link href="/" className="button outline">
              Back to home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const statCards =
    role === 'admin'
      ? [
          ['Total users', String(getUserCount(analytics)), Users],
          ['Approved sellers', String(getUserCount(analytics, 'seller')), Users],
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
            ['Pending shipments', String(sales.filter((o) => o.status === 'paid').length), ShoppingBag],
          ]
        : [
            ['My orders', String(analytics?.orders.total || 0), ShoppingBag],
            ['Wishlist', String(getWishlistCount(analytics)), Heart],
            ['Total spent', price(analytics?.orders.revenue || 0), Wallet],
          ];

  const orderStatusMap = new Map((analytics?.orders.statuses || []).map((row) => [row._id, row.count]));
  const statusBars = ['pending', 'paid', 'shipped', 'delivered', 'cancelled', 'refunded'].map((s) => ({
    label: s,
    count: orderStatusMap.get(s) || 0,
  }));
  const maxBar = Math.max(1, ...statusBars.map((b) => b.count));

  const detailOrder = isOrderDetailRoute ? orders.find((o) => o._id === subId) : null;

  const filteredUsers = allUsers.filter(
    (u) =>
      !userSearch.trim() ||
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  const filteredSellers = allUsers.filter(
    (u) =>
      u.role === 'seller' &&
      (sellerStatusFilter === 'all' || u.sellerStatus === sellerStatusFilter)
  );

  const filteredListings = allListings.filter(
    (item) =>
      (listingStatusFilter === 'all' || item.status === listingStatusFilter) &&
      (!listingSearch.trim() ||
        item.title.toLowerCase().includes(listingSearch.toLowerCase()) ||
        item.sellerName.toLowerCase().includes(listingSearch.toLowerCase()))
  );

  const filteredOrders = allOrders.filter(
    (o) =>
      (orderStatusFilter === 'all' || o.status === orderStatusFilter) &&
      (!orderSearch.trim() ||
        o.orderNumber.toLowerCase().includes(orderSearch.toLowerCase()) ||
        o.buyerName.toLowerCase().includes(orderSearch.toLowerCase()) ||
        o.listingTitle.toLowerCase().includes(orderSearch.toLowerCase()))
  );

  return (
    <main className="container page dashboard">
      <div className="section-kicker">{role} dashboard</div>
      <h1>Hello, {profile?.name || userName}.</h1>
      <p>
        {role === 'admin'
          ? 'Manage users, seller approvals, listings, orders, and verified transactions.'
          : role === 'seller'
            ? 'Manage your listings, track sales, and fulfil orders.'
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
          {menu.map((item) => {
            const isSelected = item.slug === currentMenu.slug && !isOrderDetailRoute && !isEditListingRoute;
            return (
              <Link
                className={isSelected ? 'selected' : ''}
                aria-current={isSelected ? 'page' : undefined}
                key={item.slug || 'overview'}
                href={`/dashboard/${role}${item.slug ? '/' + item.slug : ''}`}
              >
                {item.label}
              </Link>
            );
          })}
        </aside>

        <section>
          <div className="section-head compact-head">
            <h2>
              {isOrderDetailRoute
                ? 'Order details'
                : isEditListingRoute
                  ? 'Edit listing'
                  : currentMenu.label}
            </h2>
            {role === 'seller' && activeSlug === 'listings' && !isEditListingRoute && (
              <Link className="button primary" href="/dashboard/seller/listings/create">
                <Plus size={15} /> Create listing
              </Link>
            )}
          </div>

          {loading ? (
            <div className="dashboard-box">
              <LoaderCircle className="spin" size={18} /> Loading dashboard…
            </div>
          ) : isOrderDetailRoute ? (
            detailOrder ? (
              <div className="dashboard-box">
                <Link href={`/dashboard/${role}/${role === 'seller' ? 'purchases' : 'orders'}`} className="text-link">
                  <ArrowLeft size={14} /> Back to orders
                </Link>
                <div className="result-details" style={{ marginTop: 14 }}>
                  <div className="sample-row">
                    <span>Order Number</span>
                    <strong>{detailOrder.orderNumber}</strong>
                  </div>
                  <div className="sample-row">
                    <span>Item</span>
                    <strong>{detailOrder.listingTitle}</strong>
                  </div>
                  <div className="sample-row">
                    <span>Seller</span>
                    <strong>{detailOrder.sellerName}</strong>
                  </div>
                  <div className="sample-row">
                    <span>Shipping Address</span>
                    <small>{detailOrder.shippingAddress}</small>
                  </div>
                  <div className="sample-row">
                    <span>Amount</span>
                    <strong>{price(detailOrder.amount)}</strong>
                  </div>
                  <div className="sample-row">
                    <span>Payment Status</span>
                    <span className={'status-pill status-' + detailOrder.paymentStatus}>{detailOrder.paymentStatus}</span>
                  </div>
                  <div className="sample-row">
                    <span>Order Status</span>
                    <span className={'status-pill status-' + detailOrder.status}>{detailOrder.status}</span>
                  </div>
                </div>
                <div className="detail-actions" style={{ marginTop: 16 }}>
                  {detailOrder.paymentStatus === 'paid' && (
                    <button className="button outline" onClick={() => downloadOrderReceipt(detailOrder)}>
                      <Download size={15} /> Download receipt
                    </button>
                  )}
                  {detailOrder.status === 'shipped' && (
                    <button
                      className="button primary"
                      disabled={busy}
                      onClick={() =>
                        runAction(
                          () =>
                            api(`/api/orders/${detailOrder._id}/status`, {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ status: 'delivered' }),
                            }).then(() => {}),
                          'Order marked delivered'
                        )
                      }
                    >
                      Mark as delivered
                    </button>
                  )}
                  {detailOrder.status === 'delivered' && (
                    <button className="button primary" onClick={() => setReviewOrder(detailOrder)}>
                      Leave a review
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="dashboard-box">
                <p className="muted-copy">Order not found.</p>
              </div>
            )
          ) : activeSlug === '' ? (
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
          ) : activeSlug === 'profile' ? (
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
              {role === 'seller' && (
                <>
                  <label>
                    Business / Shop name
                    <input
                      value={profileDraft.businessName}
                      onChange={(e) => setProfileDraft((p) => ({ ...p, businessName: e.target.value }))}
                      placeholder="Your shop name"
                    />
                  </label>
                  <label>
                    Business description
                    <textarea
                      rows={2}
                      value={profileDraft.businessDescription}
                      onChange={(e) => setProfileDraft((p) => ({ ...p, businessDescription: e.target.value }))}
                      placeholder="Describe what you sell"
                    />
                  </label>
                </>
              )}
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
                Profile image URL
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
          ) : activeSlug === 'become-seller' ? (
            <div className="dashboard-box">
              <h3>Apply to become a seller</h3>
              {applications.some((a) => a.status === 'pending') ? (
                <p className="muted-copy">
                  Your seller application is pending admin review. Once approved, your account upgrades to seller.
                </p>
              ) : (
                <form className="profile-preview" onSubmit={handleApplySeller}>
                  <label>
                    Business / Shop name
                    <input
                      required
                      value={appDraft.shopName}
                      onChange={(e) => setAppDraft((p) => ({ ...p, shopName: e.target.value }))}
                      placeholder="e.g. Dhaka Studio Finds"
                    />
                  </label>
                  <label>
                    Business description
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
                  <label>
                    NID / Verification document URL or reference (optional)
                    <input
                      value={appDraft.nidOrDocument}
                      onChange={(e) => setAppDraft((p) => ({ ...p, nidOrDocument: e.target.value }))}
                      placeholder="NID number or document link"
                    />
                  </label>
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
          ) : activeSlug === 'orders' || activeSlug === 'purchases' ? (
            <div className="dashboard-box">
              <h3>{currentMenu.label}</h3>
              {orders.length === 0 ? (
                <p className="muted-copy">
                  No orders yet.{' '}
                  <Link href="/browse" className="text-link">
                    Browse listings
                  </Link>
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
                      <Link
                        className="row-link-btn"
                        href={`/dashboard/${role}/${role === 'seller' ? 'purchases' : 'orders'}/${order._id}`}
                      >
                        Details
                      </Link>
                      {order.paymentStatus === 'paid' && (
                        <button onClick={() => downloadOrderReceipt(order)}>
                          <Download size={13} /> Receipt
                        </button>
                      )}
                      {order.status === 'pending' && (
                        <>
                          <button disabled={busy} onClick={() => handlePayOrder(order._id)}>
                            Pay now
                          </button>
                          <button
                            disabled={busy}
                            onClick={() => {
                              if (!window.confirm('Cancel this pending order?')) return;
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
          ) : activeSlug === 'wishlist' ? (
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
          ) : activeSlug === 'reviews' && role !== 'admin' ? (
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
          ) : isCreateListingRoute || isEditListingRoute ? (
            <form className="dashboard-box profile-preview" onSubmit={handleSaveListing}>
              <h3>{isEditListingRoute ? 'Update listing details' : 'Submit a new listing'}</h3>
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
              <div className="detail-actions">
                <button className="button primary" disabled={busy}>
                  {isEditListingRoute ? 'Save changes' : 'Submit for approval'}
                </button>
                <Link href="/dashboard/seller/listings" className="button outline">
                  Cancel
                </Link>
              </div>
            </form>
          ) : activeSlug === 'listings' && role === 'seller' ? (
            <div className="dashboard-box">
              <h3>Your listings</h3>
              {myListings.length === 0 ? (
                <p className="muted-copy">No listings created yet.</p>
              ) : (
                myListings.map((item) => (
                  <div className="sample-row wrap-row" key={item._id}>
                    <div>
                      <strong>{item.title}</strong>
                      <small>
                        {item.categoryId} · {item.location} · {price(item.price)} · {item.views} views
                      </small>
                    </div>
                    <span className={'status-pill status-' + (item.status || 'pending')}>
                      {item.status || 'pending'}
                    </span>
                    {item.status !== 'sold' && (
                      <div className="row-actions">
                        <Link className="row-link-btn" href={`/dashboard/seller/listings/${item._id}/edit`}>
                          <Edit3 size={13} /> Edit
                        </Link>
                        <button
                          disabled={busy}
                          onClick={() => {
                            if (!window.confirm('Delete this listing? Historical orders remain preserved.')) return;
                            void runAction(
                              () => api(`/api/seller/listings/${item._id}`, { method: 'DELETE' }).then(() => {}),
                              'Listing deleted'
                            );
                          }}
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          ) : activeSlug === 'sales' ? (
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
                              'Order marked shipped'
                            )
                          }
                        >
                          Mark shipped
                        </button>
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
                              'Order marked delivered'
                            )
                          }
                        >
                          Mark delivered
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : activeSlug === 'users' && role === 'admin' ? (
            <div className="dashboard-box">
              <div className="dash-toolbar">
                <div className="dash-search">
                  <Search size={15} />
                  <input
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search users by name or email..."
                    aria-label="Search users"
                  />
                </div>
              </div>
              {filteredUsers.map((u) => (
                <div className="sample-row wrap-row" key={u.id}>
                  <div>
                    <strong>
                      {u.name} {u.isBanned && <span className="status-pill status-rejected">Banned</span>}
                    </strong>
                    <small>{u.email}</small>
                  </div>
                  <div className="row-actions">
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
                              body: JSON.stringify({
                                role: e.target.value,
                                sellerStatus: e.target.value === 'seller' ? 'approved' : 'none',
                              }),
                            }).then(() => {}),
                          'User role updated'
                        )
                      }
                    >
                      <option value="user">user</option>
                      <option value="seller">seller</option>
                      <option value="admin">admin</option>
                    </select>
                    <button
                      disabled={busy}
                      onClick={() => {
                        if (!u.isBanned && !window.confirm(`Ban ${u.email}?`)) return;
                        void runAction(
                          () =>
                            api(`/api/admin/users/${u.id}/ban`, {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ isBanned: !u.isBanned }),
                            }).then(() => {}),
                          u.isBanned ? 'User unbanned' : 'User banned'
                        );
                      }}
                    >
                      <Ban size={13} /> {u.isBanned ? 'Unban' : 'Ban'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : activeSlug === 'sellers' && role === 'admin' ? (
            <>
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
                          {app.nidOrDocument ? ` · Doc: ${app.nidOrDocument}` : ''}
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

              <div className="dashboard-box">
                <div className="dash-toolbar">
                  <h3>Seller accounts</h3>
                  <select
                    className="role-select"
                    value={sellerStatusFilter}
                    onChange={(e) => setSellerStatusFilter(e.target.value)}
                    aria-label="Filter sellers by status"
                  >
                    <option value="all">All statuses</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                {filteredSellers.length === 0 ? (
                  <p className="muted-copy">No matching seller accounts.</p>
                ) : (
                  filteredSellers.map((s) => (
                    <div className="sample-row wrap-row" key={s.id}>
                      <div>
                        <strong>{s.businessName || s.name}</strong>
                        <small>{s.email}</small>
                      </div>
                      <span className={'status-pill status-' + s.sellerStatus}>{s.sellerStatus}</span>
                      <div className="row-actions">
                        {s.sellerStatus !== 'approved' && (
                          <button
                            disabled={busy}
                            onClick={() =>
                              runAction(
                                () =>
                                  api(`/api/admin/users/${s.id}/role`, {
                                    method: 'PATCH',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ role: 'seller', sellerStatus: 'approved' }),
                                  }).then(() => {}),
                                'Seller approved'
                              )
                            }
                          >
                            Approve
                          </button>
                        )}
                        <button
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              () =>
                                api(`/api/admin/users/${s.id}/ban`, {
                                  method: 'PATCH',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ isBanned: !s.isBanned }),
                                }).then(() => {}),
                              s.isBanned ? 'Seller unsuspended' : 'Seller suspended'
                            )
                          }
                        >
                          {s.isBanned ? 'Unsuspend' : 'Suspend'}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          ) : activeSlug === 'listings' && role === 'admin' ? (
            <div className="dashboard-box">
              <div className="dash-toolbar">
                <div className="dash-search">
                  <Search size={15} />
                  <input
                    value={listingSearch}
                    onChange={(e) => setListingSearch(e.target.value)}
                    placeholder="Search listings or sellers..."
                    aria-label="Search listings"
                  />
                </div>
                <select
                  className="role-select"
                  value={listingStatusFilter}
                  onChange={(e) => setListingStatusFilter(e.target.value)}
                  aria-label="Filter listings by status"
                >
                  <option value="all">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="sold">Sold</option>
                </select>
              </div>
              {filteredListings.map((item) => (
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
                    <button
                      disabled={busy}
                      onClick={() => {
                        if (!window.confirm('Remove this listing permanently?')) return;
                        void runAction(
                          () => api(`/api/admin/listings/${item._id}`, { method: 'DELETE' }).then(() => {}),
                          'Listing deleted'
                        );
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : activeSlug === 'categories' && role === 'admin' ? (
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
                      onClick={() => {
                        if (!window.confirm('Delete this category?')) return;
                        void runAction(
                          () => api(`/api/admin/categories/${cat._id}`, { method: 'DELETE' }).then(() => {}),
                          'Category deleted'
                        );
                      }}
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </>
          ) : activeSlug === 'orders' && role === 'admin' ? (
            <div className="dashboard-box">
              <div className="dash-toolbar">
                <div className="dash-search">
                  <Search size={15} />
                  <input
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search order ID, buyer, or item..."
                    aria-label="Search orders"
                  />
                </div>
                <select
                  className="role-select"
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  aria-label="Filter orders by status"
                >
                  <option value="all">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>
              {filteredOrders.length === 0 ? (
                <p className="muted-copy">No matching orders.</p>
              ) : (
                filteredOrders.map((order) => (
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
                          onClick={() => {
                            if (!window.confirm('Refund this order?')) return;
                            void runAction(
                              () =>
                                api(`/api/orders/${order._id}/status`, {
                                  method: 'PATCH',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ status: 'refunded' }),
                                }).then(() => {}),
                              'Order refunded'
                            );
                          }}
                        >
                          Refund
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : activeSlug === 'transactions' && role === 'admin' ? (
            <div className="dashboard-box">
              <h3>Verified SSLCommerz transactions</h3>
              {allPayments.length === 0 ? (
                <p className="muted-copy">No verified payments yet.</p>
              ) : (
                allPayments.map((pay) => (
                  <div className="sample-row wrap-row" key={pay._id}>
                    <div>
                      <strong>{pay.providerTransactionId}</strong>
                      <small>
                        {pay.orderNumber} · {pay.listingTitle} · {pay.buyerName} · {price(pay.amount)} · {pay.provider}
                      </small>
                    </div>
                    <span className={'status-pill status-' + pay.status}>{pay.status}</span>
                  </div>
                ))
              )}
            </div>
          ) : activeSlug === 'reviews' && role === 'admin' ? (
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
                      onClick={() => {
                        if (!window.confirm('Delete this review?')) return;
                        void runAction(
                          () => api(`/api/admin/reviews/${rev._id}`, { method: 'DELETE' }).then(() => {}),
                          'Review removed'
                        );
                      }}
                    >
                      Delete
                    </button>
                  </div>
                ))
              )}
            </div>
          ) : activeSlug === 'reports' && role === 'admin' ? (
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

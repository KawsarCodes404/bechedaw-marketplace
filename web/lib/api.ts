export type Listing = {
  _id: string;
  title: string;
  description: string;
  images: string[];
  price: number;
  categoryId: string;
  condition: string;
  location: string;
  sellerId?: string;
  sellerName: string;
  status?: 'approved' | 'pending' | 'rejected' | 'sold' | 'active';
  views: number;
  isFeatured: boolean;
  createdAt: string;
};

export type Category = {
  _id: string;
  name: string;
  description: string;
  image: string;
  isActive?: boolean;
};

export type Catalog = { items: Listing[]; total: number; page: number; pages: number };

export type UserProfile = {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'seller' | 'admin';
  sellerStatus: 'none' | 'pending' | 'approved' | 'rejected';
  businessName: string | null;
  businessDescription: string | null;
  isBanned: boolean;
  image: string | null;
  phone: string | null;
  address: string | null;
  wishlist: string[];
  createdAt: string | null;
};

export type SellerApplication = {
  _id: string;
  userId: string;
  userName: string;
  userEmail: string;
  shopName: string;
  description: string;
  location: string;
  phone: string;
  nidOrDocument?: string | null;
  status: 'pending' | 'approved' | 'rejected';
  reviewNote: string | null;
  createdAt: string;
};

export type Order = {
  _id: string;
  orderNumber: string;
  listingId: string;
  listingTitle: string;
  listingImage: string;
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  sellerId: string;
  sellerName: string;
  amount: number;
  currency: 'BDT';
  shippingName: string;
  shippingAddress: string;
  shippingPhone: string;
  providerTransactionId: string;
  status: 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
  paymentStatus: 'unpaid' | 'paid' | 'failed' | 'refunded';
  paymentValidationId: string | null;
  createdAt: string;
};

export type PaymentRecord = {
  _id: string;
  orderId: string;
  orderNumber: string;
  listingTitle: string;
  buyerName: string;
  provider: 'SSLCOMMERZ';
  providerTransactionId: string;
  providerValidationId: string;
  status: 'succeeded' | 'failed' | 'refunded';
  amount: number;
  currency: 'BDT';
  receivedAt: string;
};

export type Review = {
  _id: string;
  orderId: string;
  listingId: string;
  listingTitle: string;
  sellerId: string;
  buyerId: string;
  buyerName: string;
  rating: number;
  comment: string;
  createdAt: string;
};

export type Testimonial = {
  _id: string;
  listingId: string;
  listingTitle: string;
  buyerName: string;
  rating: number;
  comment: string;
  createdAt: string;
};

export type Report = {
  _id: string;
  listingId: string;
  listingTitle: string;
  reporterId: string;
  reporterName: string;
  reason: string;
  details: string;
  status: 'pending' | 'resolved' | 'dismissed';
  createdAt: string;
};

export type DashboardAnalytics = {
  generatedAt: string;
  scope: 'user' | 'seller' | 'admin';
  listings: {
    total: number;
    statuses: { _id: string; count: number }[];
    categories: { _id: string; name?: string; count: number }[];
    monthly: { _id: string | null; count: number }[];
  };
  orders: {
    total: number;
    revenue: number;
    statuses: { _id: string; count: number }[];
    monthly: { _id: string | null; count: number; revenue?: number }[];
  };
  applications: { _id: string; count: number }[];
  users: ({ _id: string | null; count: number } | { wishlistCount: number })[];
  pendingReports: number;
};

export const API = '';

export async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(API + path, {
    ...options,
    credentials: 'include',
    cache: 'no-store',
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || body.error?.message || 'Unable to load data. Please try again.');
  }
  return response.json();
}

export const price = (value: number) => '৳' + new Intl.NumberFormat('en-BD').format(value);
export const conditionLabel = (value: string) =>
  value === 'like-new' ? 'Like new' : value.charAt(0).toUpperCase() + value.slice(1);
export function imageUrl(path: string) {
  return path.startsWith('/') ? path : path;
}

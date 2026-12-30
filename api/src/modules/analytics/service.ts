import type { Document } from 'mongodb';
import { getDatabase } from '../../config/db.js';

export type AnalyticsScope = { kind: 'admin' } | { kind: 'seller'; id: string } | { kind: 'user'; id: string };
const month = { $dateToString: { format: '%Y-%m', date: { $convert: { input: '$createdAt', to: 'date', onError: null, onNull: null } } } };

// Internal aggregation service for dashboard data.
export async function dashboardAnalytics(scope: AnalyticsScope) {
  const db = getDatabase();
  if (!db) throw new Error('MongoDB is required for dashboard analytics.');
  const listingMatch: Document = scope.kind === 'admin' ? {} : scope.kind === 'seller' ? { sellerId: scope.id } : { $expr: { $eq: [1, 0] } };
  const orderMatch: Document = scope.kind === 'admin' ? {} : scope.kind === 'seller' ? { sellerId: scope.id } : { buyerId: scope.id };
  const applicationMatch: Document = scope.kind === 'admin' ? {} : { userId: scope.id };
  const [listings, orders, applications, users] = await Promise.all([
    db.collection('listings').aggregate([
      { $match: listingMatch },
      { $facet: {
        statuses: [{ $group: { _id: '$status', count: { $sum: 1 } } }, { $sort: { count: -1 } }],
        categories: [
          { $group: { _id: '$categoryId', count: { $sum: 1 } } },
          { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'category' } },
          { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
          { $project: { name: '$category.name', count: 1 } }, { $sort: { count: -1 } }
        ],
        monthly: [{ $group: { _id: month, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]
      } }
    ]).toArray(),
    db.collection('orders').aggregate([
      { $match: orderMatch },
      { $facet: {
        totals: [{ $group: { _id: null, count: { $sum: 1 }, revenue: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$amount', 0] } } } }, { $project: { _id: 0, count: 1, revenue: 1 } }],
        statuses: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        monthly: [{ $group: { _id: month, count: { $sum: 1 }, revenue: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$amount', 0] } } } }, { $sort: { _id: 1 } }]
      } }
    ]).toArray(),
    db.collection('sellerApplications').aggregate([
      { $match: applicationMatch },
      { $group: { _id: { status: '$status', month }, count: { $sum: 1 } } },
      { $sort: { '_id.month': 1 } }
    ]).toArray(),
    db.collection('users').aggregate(scope.kind === 'admin' ? [
      { $group: { _id: '$role', count: { $sum: 1 } } }
    ] : [
      { $match: { _id: scope.id } }, { $project: { _id: 0, wishlistCount: { $size: { $ifNull: ['$wishlist', []] } } } }
    ]).toArray()
  ]);
  return { listings: listings[0] || {}, orders: orders[0] || {}, applications, users };
}

import type { Document } from 'mongodb';
import { getDatabase } from '../../config/db.js';
import { buildUserIdFilter, type UserDocument } from '../identity/user.repository.js';

export type AnalyticsScope = { kind: 'admin' } | { kind: 'seller'; id: string } | { kind: 'user'; id: string };

const month = {
  $dateToString: {
    format: '%Y-%m',
    date: { $convert: { input: '$createdAt', to: 'date', onError: null, onNull: null } },
  },
};

export async function dashboardAnalytics(scope: AnalyticsScope) {
  const db = getDatabase();
  if (!db) throw new Error('MongoDB is required for dashboard analytics.');

  const listingMatch: Document =
    scope.kind === 'admin' ? {} : scope.kind === 'seller' ? { sellerId: scope.id } : { $expr: { $eq: [1, 0] } };
  const orderMatch: Document =
    scope.kind === 'admin' ? {} : scope.kind === 'seller' ? { sellerId: scope.id } : { buyerId: scope.id };
  const applicationMatch: Document = scope.kind === 'admin' ? {} : { userId: scope.id };

  const [listings, orders, applications, users, pendingReports] = await Promise.all([
    db
      .collection('listings')
      .aggregate([
        { $match: listingMatch },
        {
          $facet: {
            totals: [{ $count: 'count' }],
            statuses: [{ $group: { _id: '$status', count: { $sum: 1 } } }, { $sort: { count: -1 } }],
            categories: [
              { $group: { _id: '$categoryId', count: { $sum: 1 } } },
              { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'category' } },
              { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
              { $project: { name: '$category.name', count: 1 } },
              { $sort: { count: -1 } },
            ],
            monthly: [{ $group: { _id: month, count: { $sum: 1 } } }, { $sort: { _id: 1 } }],
          },
        },
      ])
      .toArray(),
    db
      .collection('orders')
      .aggregate([
        { $match: orderMatch },
        {
          $facet: {
            totals: [
              {
                $group: {
                  _id: null,
                  count: { $sum: 1 },
                  revenue: {
                    $sum: {
                      $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$amount', 0],
                    },
                  },
                },
              },
              { $project: { _id: 0, count: 1, revenue: 1 } },
            ],
            statuses: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
            monthly: [
              {
                $group: {
                  _id: month,
                  count: { $sum: 1 },
                  revenue: {
                    $sum: {
                      $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$amount', 0],
                    },
                  },
                },
              },
              { $sort: { _id: 1 } },
            ],
          },
        },
      ])
      .toArray(),
    db
      .collection('sellerApplications')
      .aggregate([
        { $match: applicationMatch },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ])
      .toArray(),
    scope.kind === 'admin'
      ? db.collection('user').aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]).toArray()
      : db
          .collection<UserDocument>('user')
          .findOne(buildUserIdFilter(scope.id))
          .then((doc) => [{ wishlistCount: Array.isArray(doc?.wishlist) ? doc.wishlist.length : 0 }]),
    scope.kind === 'admin' ? db.collection('reports').countDocuments({ status: 'pending' }) : Promise.resolve(0),
  ]);

  const listingFacet = (listings[0] || {}) as {
    totals?: { count: number }[];
    statuses?: { _id: string; count: number }[];
    categories?: { _id: string; name?: string; count: number }[];
    monthly?: { _id: string; count: number }[];
  };
  const orderFacet = (orders[0] || {}) as {
    totals?: { count: number; revenue: number }[];
    statuses?: { _id: string; count: number }[];
    monthly?: { _id: string; count: number; revenue: number }[];
  };

  return {
    generatedAt: new Date().toISOString(),
    scope: scope.kind,
    listings: {
      total: listingFacet.totals?.[0]?.count || 0,
      statuses: listingFacet.statuses || [],
      categories: listingFacet.categories || [],
      monthly: listingFacet.monthly || [],
    },
    orders: {
      total: orderFacet.totals?.[0]?.count || 0,
      revenue: orderFacet.totals?.[0]?.revenue || 0,
      statuses: orderFacet.statuses || [],
      monthly: orderFacet.monthly || [],
    },
    applications,
    users,
    pendingReports,
  };
}

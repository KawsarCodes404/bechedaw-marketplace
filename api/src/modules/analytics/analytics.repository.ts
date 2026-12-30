import type { Document } from 'mongodb';
import { getDatabase } from '../../config/db.js';
import { buildUserIdFilter, type UserDocument } from '../identity/user.model.js';
import type { AnalyticsScope, CategoryCountRow, MonthlyCountRow, StatusCountRow } from './analytics.model.js';

const month = {
  $dateToString: {
    format: '%Y-%m',
    date: { $convert: { input: '$createdAt', to: 'date', onError: null, onNull: null } },
  },
};

export async function aggregateDashboard(scope: AnalyticsScope) {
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
      .aggregate<StatusCountRow>([
        { $match: applicationMatch },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ])
      .toArray(),
    scope.kind === 'admin'
      ? db.collection('user').aggregate<{ _id: string | null; count: number }>([{ $group: { _id: '$role', count: { $sum: 1 } } }]).toArray()
      : db
          .collection<UserDocument>('user')
          .findOne(buildUserIdFilter(scope.id))
          .then((doc) => [{ wishlistCount: Array.isArray(doc?.wishlist) ? doc.wishlist.length : 0 }]),
    scope.kind === 'admin' ? db.collection('reports').countDocuments({ status: 'pending' }) : Promise.resolve(0),
  ]);

  return {
    listingFacet: (listings[0] || {}) as {
      totals?: { count: number }[];
      statuses?: StatusCountRow[];
      categories?: CategoryCountRow[];
      monthly?: MonthlyCountRow[];
    },
    orderFacet: (orders[0] || {}) as {
      totals?: { count: number; revenue: number }[];
      statuses?: StatusCountRow[];
      monthly?: MonthlyCountRow[];
    },
    applications,
    users,
    pendingReports,
  };
}

export default {
  aggregateDashboard,
};

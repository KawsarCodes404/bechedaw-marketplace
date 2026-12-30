import type { AnalyticsScope, DashboardAnalyticsResult } from './analytics.model.js';
import analyticsRepository from './analytics.repository.js';

export async function dashboardAnalytics(scope: AnalyticsScope): Promise<DashboardAnalyticsResult> {
  const { listingFacet, orderFacet, applications, users, pendingReports } =
    await analyticsRepository.aggregateDashboard(scope);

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

export default {
  dashboardAnalytics,
};

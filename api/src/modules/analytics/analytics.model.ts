export type AnalyticsScope =
  | { kind: 'admin' }
  | { kind: 'seller'; id: string }
  | { kind: 'user'; id: string };

export interface StatusCountRow {
  _id: string;
  count: number;
}

export interface CategoryCountRow {
  _id: string;
  name?: string;
  count: number;
}

export interface MonthlyCountRow {
  _id: string | null;
  count: number;
  revenue?: number;
}

export interface DashboardAnalyticsResult {
  generatedAt: string;
  scope: AnalyticsScope['kind'];
  listings: {
    total: number;
    statuses: StatusCountRow[];
    categories: CategoryCountRow[];
    monthly: MonthlyCountRow[];
  };
  orders: {
    total: number;
    revenue: number;
    statuses: StatusCountRow[];
    monthly: MonthlyCountRow[];
  };
  applications: StatusCountRow[];
  users: ({ _id: string | null; count: number } | { wishlistCount: number })[];
  pendingReports: number;
}

import express, { type Express } from 'express';
import { toNodeHandler } from 'better-auth/node';
import { connectToMongoDB } from './config/db.js';
import { env } from './config/env.js';
import { auth } from './modules/identity/auth.js';
import { adminUserRouter, meRouter } from './modules/identity/user.routes.js';
import {
  adminCategoryRouter,
  adminListingRouter,
  catalogRouter,
  sellerListingRouter,
} from './modules/catalog/routes.js';
import {
  adminSellerApplicationRouter,
  sellerApplicationRouter,
} from './modules/seller-applications/routes.js';
import { adminOrderRouter, orderRouter } from './modules/orders/routes.js';
import { adminPaymentRouter, paymentRouter } from './modules/payments/routes.js';
import { adminReviewRouter, reviewRouter } from './modules/reviews/routes.js';
import { adminReportRouter, reportRouter } from './modules/reports/routes.js';
import { dashboardRouter } from './modules/analytics/routes.js';
import { assistantRouter } from './modules/assistant/routes.js';

const app: Express = express();

// CORS configured for credentials so Better Auth session cookies work across dev hosts.
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const allowedOrigins = new Set([env.clientHostUrl, env.betterAuthUrl]);
  if (origin && allowedOrigins.has(origin)) {
    res.header('Access-Control-Allow-Origin', origin);
    res.header('Access-Control-Allow-Credentials', 'true');
  } else {
    res.header('Access-Control-Allow-Origin', env.clientHostUrl);
    res.header('Access-Control-Allow-Credentials', 'true');
  }
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

app.get('/health', (_req, res) => res.json({ status: 'ok', database: env.mongo_database }));

// Ensure MongoDB is connected before Better Auth or any /api handler executes.
app.use('/api', async (_req, _res, next) => {
  try {
    await connectToMongoDB();
    next();
  } catch (err) {
    next(err);
  }
});

// Better Auth owns /api/auth/* — registered BEFORE body parsers so it reads the raw stream.
app.use('/api/auth', toNodeHandler(auth));

// Form-encoded body parsing is required for SSLCommerz POST callbacks.
app.use(express.urlencoded({ extended: true }));
app.use(express.json({ limit: '100kb' }));

// Public & assistant endpoints
app.use('/api', catalogRouter, assistantRouter, reviewRouter);

// Authenticated account & marketplace endpoints
app.use('/api/me', meRouter);
app.use('/api/seller-applications', sellerApplicationRouter);
app.use('/api/seller/listings', sellerListingRouter);
app.use('/api/orders', orderRouter);
app.use('/api/payments', paymentRouter);
app.use('/api/reports', reportRouter);
app.use('/api/dashboard', dashboardRouter);

// Admin-only endpoints
app.use('/api/admin/users', adminUserRouter);
app.use('/api/admin/seller-applications', adminSellerApplicationRouter);
app.use('/api/admin/listings', adminListingRouter);
app.use('/api/admin/categories', adminCategoryRouter);
app.use('/api/admin/orders', adminOrderRouter);
app.use('/api/admin/payments', adminPaymentRouter);
app.use('/api/admin/reviews', adminReviewRouter);
app.use('/api/admin/reports', adminReportRouter);

app.use((_req, res) => res.status(404).json({ message: 'Endpoint not found' }));
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err.message);
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
});

export default app;

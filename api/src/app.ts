import express, { type Express } from 'express';
import { toNodeHandler } from 'better-auth/node';
import { connectToMongoDB } from './config/db.js';
import { env } from './config/env.js';
import { auth } from './modules/identity/auth.js';
import router from './routes/index.js';

const app: Express = express();

// CORS configured for credentials so Better Auth session cookies work across dev hosts.
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const allowedOrigins = new Set(env.trustedOrigins);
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

app.use('/api', router);

app.use((_req, res) => res.status(404).json({ message: 'Endpoint not found' }));
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err.message);
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
});

export default app;

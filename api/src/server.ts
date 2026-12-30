import 'dotenv/config';
import express from 'express';
import { connectToMongoDB } from './config/db.js';
import { env } from './config/env.js';
import { catalogRouter } from './modules/catalog/routes.js';
import { assistantRouter } from './modules/assistant/routes.js';
const app = express();
app.use(express.json({ limit: '32kb' }));
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', process.env.WEB_ORIGIN || 'http://localhost:3000');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  if (req.method === 'OPTIONS') { res.sendStatus(204); return; }
  next();
});
app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api', catalogRouter, assistantRouter);
app.use((_req, res) => res.status(404).json({ message: 'Endpoint not found' }));
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err.message);
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
});
await connectToMongoDB();
app.listen(env.port, () => console.log('Bechedaw API listening on ' + env.port));

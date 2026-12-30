import 'dotenv/config';
import app from './app.js';
import { connectToMongoDB } from './config/db.js';
import { env } from './config/env.js';

if (!process.env.VERCEL) {
  app.listen(env.port, () => {
    console.log(`Bechedaw API listening on ${env.port}`);
    void connectToMongoDB().catch(() => {
      console.error('MongoDB unavailable at startup; requests will retry.');
    });
  });
}

export default app;

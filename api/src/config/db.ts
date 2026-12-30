import { MongoClient } from 'mongodb';
import 'dotenv/config';
import { env } from './env.js';

function buildMongoUri() {
  if (process.env.MONGODB_URI) {
    return process.env.MONGODB_URI;
  }
  return `mongodb://${process.env.DB_USER}:${process.env.DB_PASS}@ac-tfbmyvt-shard-00-00.drmhua0.mongodb.net:27017,ac-tfbmyvt-shard-00-01.drmhua0.mongodb.net:27017,ac-tfbmyvt-shard-00-02.drmhua0.mongodb.net:27017/?ssl=true&replicaSet=atlas-ggve46-shard-0&authSource=admin`;
}

export const client = new MongoClient(buildMongoUri(), {
  serverSelectionTimeoutMS: 8000,
});

export const db = client.db(env.mongo_database);

let connected = false;
let indexesEnsured = false;

async function ensureIndexes() {
  if (indexesEnsured) return;
  try {
    await Promise.all([
      db.collection('orders').createIndex({ providerTransactionId: 1 }, { unique: true, sparse: true }),
      db.collection('orders').createIndex({ buyerId: 1, createdAt: -1 }),
      db.collection('orders').createIndex({ sellerId: 1, createdAt: -1 }),
      db.collection('payments').createIndex({ providerTransactionId: 1 }, { unique: true }),
      db.collection('payments').createIndex({ orderId: 1 }),
      db.collection('reviews').createIndex({ orderId: 1 }, { unique: true }),
      db.collection('reviews').createIndex({ listingId: 1, createdAt: -1 }),
      db.collection('sellerApplications').createIndex({ userId: 1, createdAt: -1 }),
      db.collection('listings').createIndex({ sellerId: 1, createdAt: -1 }),
      db.collection('listings').createIndex({ status: 1, isFeatured: -1, createdAt: -1 }),
    ]);
    indexesEnsured = true;
  } catch (err) {
    console.warn('Could not ensure all MongoDB indexes:', err instanceof Error ? err.message : err);
  }
}

/**
 * Idempotent per-process connection. `client.connect()` is a no-op while
 * connected and reopens the topology if an earlier attempt closed it, which
 * keeps Vercel serverless instances recoverable after a transient failure.
 */
export async function connectToMongoDB() {
  try {
    await client.connect();
    if (!connected) {
      console.log(`You successfully connected to MongoDB (${env.mongo_database})!`);
      connected = true;
    }
    await ensureIndexes();
    return client;
  } catch (err) {
    connected = false;
    console.error('MongoDB connection failed:', err instanceof Error ? err.message : err);
    throw err;
  }
}

/** Returns the marketplace database after the connection has opened. */
export function getDatabase() {
  return connected ? db : undefined;
}

// Call this only when your application terminates
export async function disconnectFromMongoDB() {
  await client.close();
  connected = false;
  indexesEnsured = false;
}

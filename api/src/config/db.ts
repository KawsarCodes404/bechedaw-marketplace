import { MongoClient } from 'mongodb';
import 'dotenv/config'
import { env } from './env.js';

export const client = new MongoClient(
  `mongodb://${process.env.DB_USER}:${process.env.DB_PASS}@ac-tfbmyvt-shard-00-00.drmhua0.mongodb.net:27017,ac-tfbmyvt-shard-00-01.drmhua0.mongodb.net:27017,ac-tfbmyvt-shard-00-02.drmhua0.mongodb.net:27017/?ssl=true&replicaSet=atlas-ggve46-shard-0&authSource=admin`,
  { serverSelectionTimeoutMS: 8000 }
);

let connected = false;

/**
 * Idempotent per-process connection. `client.connect()` is a no-op while
 * connected and reopens the topology if an earlier attempt closed it, which
 * keeps Vercel serverless instances recoverable after a transient failure.
 */
export async function connectToMongoDB() {
  try {
    await client.connect();
    if (!connected) {
      console.log("You successfully connected to MongoDB!");
      connected = true;
    }
    return client;
  } catch (err) {
    connected = false;
    console.error(
      "MongoDB connection failed:",
      err instanceof Error ? err.message : err
    );
    throw err;
  }
}

export const db = client.db(env.mongo_database);

/** Returns the marketplace database after the connection has opened. */
export function getDatabase() {
  return connected ? db : undefined;
}

// Call this only when your application terminates
export async function disconnectFromMongoDB() {
  await client.close();
  connected = false;
}

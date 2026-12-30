import 'dotenv/config';
import { connectToMongoDB, disconnectFromMongoDB, getDatabase } from '../src/config/db.js';
import { categories, seedListings } from '../src/modules/catalog/seed.js';
import { auth } from '../src/modules/identity/auth.js';
import { findUserByEmail, updateUserRole } from '../src/modules/identity/user.repository.js';

const DEMO_USERS = [
  { name: 'Admin User', email: 'admin@bechedaw.local', role: 'admin' as const, password: process.env.SEED_ADMIN_PASSWORD || 'AdminPass123!' },
  { name: 'Nadia Rahman', email: 'seller@bechedaw.local', role: 'seller' as const, password: process.env.SEED_SELLER_PASSWORD || 'SellerPass123!' },
  { name: 'Ayesha Karim', email: 'buyer@bechedaw.local', role: 'user' as const, password: process.env.SEED_BUYER_PASSWORD || 'BuyerPass123!' },
];

await connectToMongoDB();
const db = getDatabase();
if (!db) throw new Error('Set DB_USER and DB_PASS (or MONGODB_URI) before running the seed script.');

for (const item of categories) {
  await db.collection<{ _id: string }>('categories').updateOne({ _id: item._id }, { $setOnInsert: item }, { upsert: true });
}
for (const item of seedListings) {
  await db.collection<{ _id: string }>('listings').updateOne({ _id: item._id }, { $setOnInsert: item }, { upsert: true });
}

if (process.argv.includes('--with-users')) {
  for (const account of DEMO_USERS) {
    let existing = await findUserByEmail(account.email);
    if (!existing) {
      await auth.api.signUpEmail({
        body: {
          name: account.name,
          email: account.email,
          password: account.password,
        },
      });
      existing = await findUserByEmail(account.email);
    }
    if (existing && existing.role !== account.role) {
      await updateUserRole(existing.id, account.role);
    }
    console.log(`Seeded ${account.role} account: ${account.email}`);
  }
}

console.log('Catalog seeded.');
await disconnectFromMongoDB();
process.exit(0);

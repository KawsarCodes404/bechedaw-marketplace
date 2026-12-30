import { betterAuth } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { bearer, jwt } from 'better-auth/plugins';

import { client, db } from '../../config/db.js';
import { env } from '../../config/env.js';

/**
 * Better Auth server instance following the railway-express-tickets pattern.
 *
 * - Shares the MongoDB client with application modules so writes live in the
 *   `bachedaw` database and can participate in transactions.
 * - `role` is server-owned (`input: false`): client-supplied roles are ignored
 *   and every registration receives `user`. Becoming a seller requires admin
 *   approval through `/api/seller-applications`.
 * - `bearer()` and `jwt()` enable both HTTP-only session cookies and signed
 *   JWT / Bearer tokens (`/api/auth/token`, `/api/auth/jwks`, `Authorization: Bearer ...`).
 */
export const auth = betterAuth({
  database: mongodbAdapter(db, { client }),
  secret: env.betterAuthSecret || undefined,
  baseURL: env.betterAuthUrl,
  trustedOrigins: env.trustedOrigins,
  plugins: [bearer(), jwt()],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        input: false,
        defaultValue: 'user',
      },
      phone: {
        type: 'string',
        required: false,
        input: true,
      },
      address: {
        type: 'string',
        required: false,
        input: true,
      },
      wishlist: {
        type: 'string[]',
        required: false,
        input: false,
        defaultValue: [],
      },
    },
  },
});

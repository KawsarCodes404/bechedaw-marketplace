import { betterAuth } from 'better-auth';
import { APIError } from 'better-auth/api';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { bearer, jwt } from 'better-auth/plugins';

import { client, db } from '../../config/db.js';
import { env } from '../../config/env.js';

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 6) {
    return 'Password must be at least 6 characters long.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must contain at least one uppercase letter.';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must contain at least one lowercase letter.';
  }
  return null;
}

/**
 * Better Auth server instance with MongoDB adapter, JWT/Bearer plugins,
 * password strength enforcement, and safe Buy/Sell role selection on signup.
 */
export const auth = betterAuth({
  database: mongodbAdapter(db, { client }),
  secret: env.betterAuthSecret || undefined,
  baseURL: env.betterAuthUrl,
  trustedOrigins: env.trustedOrigins,
  plugins: [bearer(), jwt()],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        input: true,
        defaultValue: 'user',
      },
      sellerStatus: {
        type: 'string',
        input: false,
        defaultValue: 'none',
      },
      businessName: {
        type: 'string',
        required: false,
        input: true,
      },
      businessDescription: {
        type: 'string',
        required: false,
        input: true,
      },
      isBanned: {
        type: 'boolean',
        required: false,
        input: false,
        defaultValue: false,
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
  databaseHooks: {
    user: {
      create: {
        before: async (user, ctx) => {
          const password = (ctx?.body as { password?: unknown } | undefined)?.password;
          if (typeof password === 'string') {
            const passwordError = validatePasswordStrength(password);
            if (passwordError) {
              throw new APIError('BAD_REQUEST', { message: passwordError });
            }
          }

          // Only 'user' (Buy) or 'seller' (Sell, pending admin approval) may be chosen at signup.
          // Never allow self-assigning 'admin' or 'approved' sellerStatus.
          const wantsSeller = user.role === 'seller';
          return {
            data: {
              ...user,
              role: wantsSeller ? 'seller' : 'user',
              sellerStatus: wantsSeller ? 'pending' : 'none',
              isBanned: false,
            },
          };
        },
        after: async (user) => {
          if (user.role === 'seller') {
            const now = new Date().toISOString();
            const shopName =
              typeof user.businessName === 'string' && user.businessName.trim()
                ? user.businessName.trim()
                : `${user.name}'s Store`;
            const description =
              typeof user.businessDescription === 'string' && user.businessDescription.trim()
                ? user.businessDescription.trim()
                : 'Registered as a seller during account creation.';
            await db.collection<{ _id: string } & Record<string, unknown>>('sellerApplications').insertOne({
              _id: `app-${String(user.id).slice(-8)}`,
              userId: String(user.id),
              userName: user.name,
              userEmail: user.email,
              shopName,
              description,
              location: 'Dhaka',
              phone: typeof user.phone === 'string' ? user.phone : '',
              status: 'pending',
              reviewNote: null,
              reviewedBy: null,
              reviewedAt: null,
              createdAt: now,
              updatedAt: now,
            });
          }
        },
      },
    },
  },
});

# Bechedaw.com — Community Buy & Sell Marketplace for Pre-Owned Goods

Bechedaw.com is a Bangladesh-focused, role-based community marketplace for discovering, buying, and selling pre-owned goods. The Next.js App Router client lives in `web` and the modular Express 5 API lives in `api`.

## Live URL

- **Local Development**: [http://localhost:3000](http://localhost:3000) (API on port `5000`)
- **Production client**: [Bechedaw marketplace](https://bechedaw-marketplace-client.vercel.app)
- **Production API**: [API health](https://bechedaw-marketplace-server.vercel.app/health)
- **Repository**: [GitHub](https://github.com/KawsarCodes404/bechedaw-marketplace)

## Test Credentials (Seeded via `npm run seed --prefix api -- --with-users`)

| Role | Email | Local password setting |
| --- | --- | --- |
| **Admin** | `admin@bechedaw.local` | `SEED_ADMIN_PASSWORD` |
| **Approved Seller** | `seller@bechedaw.local` | `SEED_SELLER_PASSWORD` |
| **Buyer (User)** | `buyer@bechedaw.local` | `SEED_BUYER_PASSWORD` |

Use the locally configured values for these demonstration accounts. Existing accounts retain their original passwords.

## Key Features

- **Authentication & RBAC (BetterAuth + MongoDB Adapter + JWT/Bearer)**:
  - Registration with Buy (`user`) or Sell (`seller` with `sellerStatus: 'pending'`) selection, unique email enforcement, and password validation (minimum 6 characters, at least 1 uppercase and 1 lowercase letter).
  - Server-side session cookies + BetterAuth `bearer()` and `jwt()` plugins (`/api/auth/token`, `/api/auth/jwks`).
  - Pending sellers see an approval status screen and are blocked from seller-only APIs (`requireApprovedSeller`) until approved by an admin.
- **Seller Verification & Moderation**:
  - Dedicated `/become-a-seller` and `/dashboard/user/become-seller` flows stored in `sellerApplications`.
  - Admin approval/rejection, user search, ban/unban, and role promotion in `/dashboard/admin/users` and `/dashboard/admin/sellers`.
- **Catalog, Search, Filtering, Sorting & Pagination**:
  - Server-side MongoDB queries for search (`q`), category, condition, location, min/max price, sorting (`newest`, `price-asc`, `price-desc`, `popular`), and pagination.
  - Seller listing CRUD (`/dashboard/seller/listings`, `/listings/create`, `/listings/[id]/edit`) with admin approval/feature moderation and category protection against deleting categories with attached listings.
- **Orders & SSLCommerz Payment Verification**:
  - Server-derived BDT pricing, SSLCommerz initiation (`/api/payments/init`), server-side `val_id` validation (`/api/payments/success` & `/api/payments/ipn`), duplicate prevention, atomic order/listing updates, and downloadable PDF receipts.
- **Reviews, Reports, Wishlist & AI Shopping Assistant**:
  - One review per delivered order, dynamic homepage testimonials (`/api/testimonials`), listing reports, account-persisted wishlist, and **Bechedaw Assistant** powered by Google Gemini with FAQ matching and catalog fallback.
- **Persistent Role-Based Dashboards & MongoDB Aggregations**:
  - `/dashboard/user`, `/dashboard/seller`, and `/dashboard/admin` powered by MongoDB aggregation pipelines (`$match`, `$group`, `$lookup`, `$facet`, `$sort`).
  - Monthly activity charts, recent activity, order timelines and dashboard filters.

## NPM Packages Used

- **Client (`web`)**: `next`, `react`, `react-dom`, `better-auth`, `motion`, `lucide-react`, `jspdf`, `tailwindcss`, `@tailwindcss/postcss`, `typescript`
- **Server (`api`)**: `express`, `mongodb`, `better-auth`, `sslcommerz-lts`, `@google/genai`, `dotenv`, `tsx`, `typescript`

## Run Locally

Use Node.js 22 or newer. Install dependencies in both folders:

~~~powershell
npm install --prefix api
npm install --prefix web
if (!(Test-Path api/.env)) { Copy-Item api/.env.example api/.env }
if (!(Test-Path web/.env)) { Copy-Item web/.env.example web/.env }
~~~

Configure `api/.env` (`DB_USER`, `DB_PASS`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `CLIENT_HOST_URL`, `SERVER_HOST_URL`, `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASS`, `SSLCOMMERZ_STORE_IS_LIVE`, `GEMINI_API_KEY`, `GEMINI_AI_MODEL`) and `web/.env` (`API_URL`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`).

Seed the MongoDB `bachedaw` database and test accounts:

~~~powershell
npm run seed --prefix api -- --with-users
~~~

Start both servers in separate terminals:

~~~powershell
npm run dev --prefix api
npm run dev --prefix web
~~~

## Project Structure

- `web` — Next.js App Router, React, Tailwind CSS, BetterAuth React client, Motion, and Lucide
- `api` — Express 5, MongoDB driver, BetterAuth, `sslcommerz-lts`, and Google Gen AI SDK
  - `api/src/config/` — `env.ts` and `db.ts` (`bachedaw` database)
  - `api/src/lib/` — role definitions and error envelope helpers
  - `api/src/middleware/` — BetterAuth session, RBAC, ban, and approved-seller guards
  - `api/src/routes/index.ts` — central Express router mounting all modules
  - `api/src/modules/` — `identity`, `catalog`, `seller-applications`, `orders`, `payments`, `reviews`, `reports`, `analytics`, and `assistant` (each structured as `*.model.ts`, `*.repository.ts`, `*.service.ts`, `*.controller.ts`, and `*.routes.ts`)

## Verification

~~~powershell
npm test --prefix api
npm run typecheck --prefix api
npm run typecheck --prefix web
npm run build --prefix api
npm run build --prefix web
~~~

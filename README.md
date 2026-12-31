# Bechedaw

Bechedaw is a Bangladesh-focused community marketplace for discovering, buying, and selling pre-owned goods. The Next.js client lives in `web` and the modular Express API lives in `api`, following the architecture and BetterAuth/SSLCommerz conventions from `railway-express-tickets`.

## Project links

- Repository — [Bechedaw on GitHub](https://github.com/KawsarCodes404/bechedaw-marketplace)
- Live site — production URL not yet documented. Local development opens at [localhost:3000](http://localhost:3000).

## Local demonstration accounts

Run the seed command with `--with-users` as shown below. The local accounts are listed here for demonstration.

| Role | Email | Local password setting |
| --- | --- | --- |
| Admin | `admin@bechedaw.local` | `SEED_ADMIN_PASSWORD` |
| Seller | `seller@bechedaw.local` | `SEED_SELLER_PASSWORD` |
| Buyer | `buyer@bechedaw.local` | `SEED_BUYER_PASSWORD` |

Set demonstration passwords in your local environment before seeding. Keep local values out of version control. Existing seeded accounts retain their original passwords.

## Technology

- Client — Next.js App Router, React, TypeScript, Tailwind CSS, Motion, Lucide React and jsPDF.
- API — Express, TypeScript, MongoDB Node.js driver, Better Auth, SSLCommerz and Google Gen AI SDK.
- Development — npm, tsx and the TypeScript compiler.

## Run locally

Use Node.js 22 or newer. Install dependencies in both folders:

~~~powershell
npm install --prefix api
npm install --prefix web
if (!(Test-Path api/.env)) { Copy-Item api/.env.example api/.env }
if (!(Test-Path web/.env)) { Copy-Item web/.env.example web/.env }
~~~

Configure `api/.env` with your MongoDB credentials (`DB_USER`, `DB_PASS`, or `MONGODB_URI`), `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `CLIENT_HOST_URL`, `SERVER_HOST_URL`, `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASS`, `SSLCOMMERZ_STORE_IS_LIVE`, and optional `GEMINI_API_KEY` / `GEMINI_AI_MODEL`. Configure `web/.env` with `API_URL`, `BETTER_AUTH_URL`, and `BETTER_AUTH_SECRET`.

Seed the MongoDB `bachedaw` database (add `-- --with-users` to create local test accounts for all three roles):

~~~powershell
npm run seed --prefix api
npm run seed --prefix api -- --with-users
~~~

Start the API and client in separate terminals:

~~~powershell
npm run dev --prefix api
npm run dev --prefix web
~~~

Open [http://localhost:3000](http://localhost:3000). The API listens on port 5000 by default and connects to the `bachedaw` MongoDB database. The Next.js server proxies `/api/*` requests to `API_URL` so BetterAuth session cookies stay same-origin and can be forwarded by Server Components.

## Implemented features

- **Authentication & RBAC (BetterAuth + MongoDB adapter)**: email/password signup and login with server-owned `role` (`user`, `seller`, `admin`) enforced in Express middleware (`requireRole`) and Next.js Server Component guards.
- **Seller applications & approval workflow**: buyers apply to sell via `/dashboard/user/become-a-seller`; admins approve/reject in `/dashboard/admin/seller-applications`, automatically upgrading approved accounts to `seller`.
- **Listing management & moderation**: sellers create, view, and delete listings (`pending` until admin approval); admins approve, reject, or feature listings and manage categories.
- **Orders & SSLCommerz payment verification**: buyers place orders with server-derived BDT pricing and pay via SSLCommerz (`sslcommerz-lts`). Callbacks (`/api/payments/success` and `/api/payments/ipn`) validate `val_id`, exact amount, and currency server-side before atomically recording the payment, marking the order `paid`, and marking the listing `sold`.
- **Reviews & reports**: buyers submit one review per delivered order; signed-in users can report listings; admins moderate reviews and reports.
- **Persistent role-based dashboards**: `/dashboard/user`, `/dashboard/seller`, and `/dashboard/admin` backed by live MongoDB aggregations and CRUD APIs.
- **Storefront, wishlist & assistant**: responsive home, browse, filters, sorting, pagination, listing detail pages with reviews, persistent account wishlist (with local fallback for guests), FAQ page (`/faq`), and floating Gemini shopping assistant with catalog fallback.
- **Marketplace presentation**: Motion-powered hero and card interactions, responsive dashboard charts, recent activity, and testimonials drawn from actual reviews when available.
- **Listing and order tools**: seller listing editing, category editing and visibility controls, order detail timelines, and downloadable PDF receipts for paid orders.

## Project structure

- `web` — Next.js App Router, React, Tailwind CSS, BetterAuth React client, Motion, and Lucide
- `api` — Express 5, MongoDB driver, BetterAuth, `sslcommerz-lts`, and Google Gen AI SDK
  - `api/src/config/` — `env.ts` and `db.ts` (`bachedaw` database)
  - `api/src/lib/` — role definitions and error envelope helpers
  - `api/src/middleware/` — BetterAuth session & RBAC guard
  - `api/src/routes/index.ts` — central Express router mounting all modules
  - `api/src/modules/` — `identity`, `catalog`, `seller-applications`, `orders`, `payments`, `reviews`, `reports`, `analytics`, and `assistant` (each structured as `*.model.ts`, `*.repository.ts`, `*.service.ts`, `*.controller.ts`, and `*.routes.ts`)
- `docs` — design decisions and implementation plan
- `.agents/skills/frontend-design` — frontend design skill

## Remaining / deployment items

- Production deployment URLs (Vercel / host environment variables with live `CLIENT_HOST_URL` and `SERVER_HOST_URL` for SSLCommerz callbacks)
- Live SSLCommerz credentials (sandbox mode is configured by default)
- External image upload storage (listings currently accept image URLs)
- Seller document upload and storage are not implemented.
- Newsletter signup is a UI preview and does not subscribe addresses.
- Google social login, real-time messaging, email notifications and price-drop alerts are not implemented.
- Production payment and deployment behavior require verification on the deployed hosts.

## Verification

~~~powershell
npm test --prefix api
npm run typecheck --prefix api
npm run typecheck --prefix web
npm run build --prefix api
npm run build --prefix web
~~~

## Imagery

The hero and featured image crops are from the supplied visual guide. Other sample product photographs are from Unsplash. The local font is Plus Jakarta Sans.

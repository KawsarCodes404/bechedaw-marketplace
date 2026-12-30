# Project plan

## Implemented

- Responsive storefront matching the supplied visual guide
- Catalog browsing, detail pages, category navigation, and server-side filtering, sorting, and pagination
- MongoDB-backed catalog (`bachedaw` database) with sample seed script and local fallback
- BetterAuth authentication with MongoDB adapter and server-owned roles (`user`, `seller`, `admin`)
- RBAC middleware (`requireRole`) across Express API and Next.js Server Component dashboard routes
- Seller application submission and admin approval workflow (promotes user to `seller`)
- Seller listing creation/deletion and admin listing & category moderation
- Order lifecycle (`pending` -> `paid` -> `shipped` -> `delivered` / `cancelled` / `refunded`)
- SSLCommerz payment initiation, server-side `val_id` validation, idempotency, IPN handling, and payment result pages
- Buyer reviews (one per delivered order) and listing reports with admin moderation
- Persistent account wishlist (with guest `localStorage` fallback)
- Persistent `/dashboard/user`, `/dashboard/seller`, and `/dashboard/admin` powered by MongoDB aggregations
- Shared marketplace FAQ page and Gemini shopping assistant with catalog fallback

## Remaining deployment items

- Production deployment and live environment variables for SSLCommerz callback URLs
- Switching from SSLCommerz sandbox to live credentials when deploying for production
- Dedicated image upload storage provider (currently accepts image URLs)

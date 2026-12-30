# Bechedaw

Bechedaw is a Bangladesh-focused community marketplace for discovering pre-owned goods. This workspace contains a responsive storefront and a modular Express catalog API, with the supplied visual guide informing the interface.

## Run locally

Use Node.js 22 or newer. From the project root, install dependencies in both folders.

~~~powershell
npm install --prefix api
npm install --prefix web
if (!(Test-Path api/.env)) { Copy-Item api/.env.example api/.env }
if (!(Test-Path web/.env)) { Copy-Item web/.env.example web/.env }
~~~

Start the API and client in separate terminals.

~~~powershell
npm run dev --prefix api
npm run dev --prefix web
~~~

Open [http://localhost:3000](http://localhost:3000). The API listens on port 5000 by default. The API connects to MongoDB at startup using `api/src/config/db.ts` and `api/src/config/env.ts`. The database name is `bachedaw`. Set `DB_USER` and `DB_PASS` in `api/.env`. Run `npm run seed --prefix api` to insert missing sample catalog records without replacing existing ones. Set `GEMINI_API_KEY` to enable generated assistant responses. Without it, the assistant returns catalog-based responses.

The Next.js server reads `API_URL` from `web/.env` and forwards `/api/*` requests to the Express server. The API reads `PORT` and `WEB_ORIGIN` from `api/.env`.

The assistant reads `GEMINI_API_KEY` and `GEMINI_AI_MODEL` from `api/.env`. FAQ answers work without a model call. Shopping questions use the current catalog and Gemini when available. If Gemini is unavailable, the assistant returns catalog results.

The FAQ page is at [http://localhost:3000/faq](http://localhost:3000/faq). Its entries live in `api/src/modules/assistant/faq.ts` and are shared with the assistant.

## Features

- Responsive home, browse, categories, listing details and information pages
- Search, category, condition, location and price filters with sorting and pagination
- Device-local wishlist with confirmation toasts
- Floating shopping assistant with links to real catalog entries
- Shared marketplace FAQs and conversational budget follow-ups
- Visual account, checkout and dashboard previews

## Preview and submission status

The login, registration, checkout and dashboard screens are **visual previews**. They do not authenticate users, process payments or manage real records. BetterAuth, role-based access, seller moderation, orders, reviews, payment processing and persistent dashboard analytics remain unfinished.

There is no deployed live URL or working test credential set. Dashboard previews can be opened from the login and sign-up pages. Separate repository links and the requested commit counts have not been created.

## Project structure

- `web` — Next.js App Router, React, Tailwind CSS, Motion and Lucide
- `api` — Express, MongoDB driver and Google Gen AI SDK
- `docs` — design decisions and implementation plan
- `.agents/skills/frontend-design` — design skill carried over from the reference project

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

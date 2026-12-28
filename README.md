# FoodieHub — Full-Stack Food Ordering & Delivery Platform

FoodieHub is a responsive, multi-role food ordering and delivery platform built with a warm editorial visual identity (warm cream `#FAF6EE`, vibrant orange `#EA580C`, dark charcoal `#1C1917`, and emerald veg badges `#15803D`).

It connects **Customers**, **Restaurant Owners**, **Delivery Partners**, and **Platform Administrators** with a modular Node.js + Express + MongoDB + Socket.IO backend and a Next.js App Router + Tailwind CSS + shadcn/ui + Framer Motion frontend.

---

## 1. Key Features

### Customer Experience
- **Editorial Homepage:** Responsive navbar with city selector, search, hero showcase, popular categories, featured restaurants, best-selling & recommended dishes, active promotional banners, verified customer testimonials, and newsletter subscription.
- **Restaurant Discovery & Details:** Search, cuisine/rating/price/pure-veg/open filters, sorting, pagination, restaurant menus with veg/non-veg indicators, customizable dish add-ons, and customer reviews.
- **Dish Detail View:** Multi-image gallery, ingredients list, spice/prep metadata, add-on selector, quantity controls, and related dish recommendations.
- **Cart & Checkout:** Persistent server-backed cart, live quantity/remove controls, coupon validation (`FOODIE20`, `WELCOME100`, `FREEDEL`), server-authoritative GST (5%), delivery fee (free above ₹499), saved addresses, delivery instructions, idempotent order placement, Razorpay / Stripe / Cash on Delivery payment support, and real-time order confirmation + Socket.IO tracking.
- **Customer Dashboard:** Profile editor, saved addresses, order history & live tracking links, favorite restaurants, dish wishlist, submitted reviews, and notification feed.

### Restaurant Owner Dashboard
- Register new restaurants (enters Admin approval queue) and manage restaurant open/closed status & profile.
- Add, edit, toggle availability, and delete menu items with customizable add-ons and validated image uploads (Cloudinary when configured, safe local disk upload in development).
- Real-time incoming order feed (`Socket.IO`) with one-click kitchen status updates (`CONFIRMED` → `PREPARING` → `READY_FOR_PICKUP` / `CANCELLED`).
- Recharts revenue analytics, total orders, and sales breakdown.

### Delivery Partner Dashboard
- View automatically assigned deliveries and open `READY_FOR_PICKUP` orders.
- Accept, reject, confirm restaurant pickup (`OUT_FOR_DELIVERY`), and confirm drop-off (`DELIVERED`).
- Customer contact & delivery address details, completed delivery history, and live earnings counter.

### Admin Dashboard
- Marketplace KPIs and daily revenue charts (`Recharts`).
- Restaurant onboarding approval queue (`APPROVED` / `REJECTED` / `PENDING`).
- User & role management (`CUSTOMER`, `RESTAURANT_OWNER`, `DELIVERY_PARTNER`, `ADMIN`) with instant token-version invalidation.
- Category, coupon, and promotional banner CRUD.
- Payment audit table and admin refund workflow.

### Security & Platform Engineering
- JWT access + refresh tokens stored in `HttpOnly`, `SameSite=Lax` (and `Secure` in production) cookies with `tokenVersion` revocation.
- Server-side RBAC on every protected REST route and Socket.IO room (`order:join`, `restaurant:join`).
- Helmet security headers, configured CORS, auth & API rate limiting, Zod request validation, NoSQL operator sanitization, Multer 2.x MIME/size upload enforcement, Pino structured logging with secret redaction, and Swagger/OpenAPI 3.0 docs at `/api/docs`.
- Server-side timing-safe HMAC-SHA256 verification for Razorpay payments & webhooks and Stripe webhooks — never trusting client-reported payment success.

---

## 2. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui primitives, Framer Motion, Lucide Icons, Recharts, Socket.IO Client |
| **Backend** | Node.js 24, Express 4, TypeScript, Mongoose 8, MongoDB 7, Socket.IO 4, Zod, Helmet, Express Rate Limit, Multer 2, Pino, Swagger UI |
| **Payments** | Razorpay SDK (primary for India), Stripe webhook/signature verification (optional), Cash on Delivery |
| **Caching & Media** | Redis (`ioredis`) with automatic in-memory TTL fallback; Cloudinary with safe local `/uploads` dev fallback |
| **Testing** | Vitest, Supertest, `mongodb-memory-server`, React Testing Library, Playwright |
| **DevOps** | Multi-stage Dockerfiles, Docker Compose, GitHub Actions CI, Vercel config |

---

## 3. Folder Structure

```text
.
├── apps/
│   ├── api/                        # Express + TypeScript + MongoDB + Socket.IO API
│   │   ├── src/
│   │   │   ├── config/             # env, db, redis, razorpay, logger, swagger
│   │   │   ├── controllers/        # auth, restaurant, food, cart, order, admin
│   │   │   ├── middleware/         # auth/RBAC, zod validate, security, upload, error
│   │   │   ├── models/             # 12+ Mongoose schemas with indexes
│   │   │   ├── routes/             # Versioned /api/v1 router
│   │   │   ├── seed/               # Development seed script (clearly separated from prod)
│   │   │   ├── services/           # auth, order, payment, notification, socket
│   │   │   ├── utils/              # pricing, jwt, password, errors, response
│   │   │   ├── validators/         # Zod request schemas
│   │   │   ├── app.ts              # Express app factory
│   │   │   └── server.ts           # HTTP + Socket.IO entrypoint
│   │   ├── tests/                  # Vitest unit + Supertest integration tests
│   │   └── Dockerfile
│   └── web/                        # Next.js App Router Frontend
│       ├── src/
│       │   ├── app/                # All customer, auth & 4 role dashboard routes
│       │   ├── components/         # UI primitives, Navbar, Footer, CartSheet, Cards, Provider
│       │   ├── lib/                # Typed API client & formatting helpers
│       │   └── types/              # Shared TypeScript interfaces
│       ├── tests/                  # React Testing Library component tests
│       ├── e2e/                    # Playwright end-to-end specs
│       ├── vercel.json
│       └── Dockerfile
├── .github/workflows/ci.yml        # GitHub Actions CI pipeline
├── docker-compose.yml              # Local stack: Web + API + MongoDB + Redis
├── .env.example                    # Complete documented env reference
├── .env.development.example
├── .env.staging.example
├── .env.production.example
└── package.json                    # npm workspaces root
```

---

## 4. Installation & Local Setup

### Prerequisites
- **Node.js 20.19+ or 24+** and **npm 10+**
- Optional: **MongoDB 7** & **Redis 7** (or **Docker Desktop**). If you do not have MongoDB installed locally, FoodieHub automatically runs with `mongodb-memory-server` when `USE_MEMORY_DB=true` in development.

### Quick Start (Zero-Install Local Mode)

```bash
# 1. Install all workspace dependencies
npm install

# 2. Copy the development environment template
cp .env.development.example apps/api/.env

# 3. Start both API (http://localhost:4000) and Web (http://localhost:3000)
npm run dev
```

### Start with Docker Compose (MongoDB + Redis + API + Web)

```bash
docker compose up --build
```

### Development Seed Accounts
When starting in development against an empty database (or running `npm run seed`), FoodieHub creates clearly marked `.dev` accounts (all password: `Password@123`):

| Role | Email | Dashboard |
| --- | --- | --- |
| **Customer** | `customer@foodiehub.dev` | `/dashboard` |
| **Restaurant Owner** | `owner@foodiehub.dev` | `/restaurant-dashboard` |
| **Delivery Partner** | `rider@foodiehub.dev` | `/delivery` |
| **Administrator** | `admin@foodiehub.dev` | `/admin` |

> Development seeding only runs when `NODE_ENV !== "production"` and the database is empty. Production never auto-seeds demo users.

---

## 5. Environment Variables

See [.env.example](.env.example), [.env.development.example](.env.development.example), [.env.staging.example](.env.staging.example), and [.env.production.example](.env.production.example).

| Variable | Required in Prod | Description |
| --- | --- | --- |
| `NODE_ENV` | Yes (`production`) | Enforces strict secret/DB checks & `Secure` cookies |
| `PORT` | No (default `4000`) | API listening port |
| `CLIENT_ORIGIN` | Yes | Allowed frontend origin(s) for CORS & Socket.IO |
| `MONGODB_URI` | Yes | MongoDB Atlas SRV connection string |
| `REDIS_URL` | Recommended | Redis connection string (falls back to in-memory TTL cache) |
| `JWT_SECRET` | Yes | >= 32-char random secret for access JWTs |
| `JWT_REFRESH_SECRET` | Yes | Distinct >= 32-char random secret for refresh JWTs |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | For Razorpay | Server-side order creation & HMAC signature verification |
| `RAZORPAY_WEBHOOK_SECRET` | For Razorpay | Verifies `X-Razorpay-Signature` on `/api/v1/payments/webhook/razorpay` |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | Optional | Optional secondary Stripe gateway |
| `CLOUDINARY_CLOUD_NAME` / `API_KEY` / `API_SECRET` | Recommended | Cloud image storage for dish uploads |
| `NEXT_PUBLIC_API_URL` | Yes | Public URL of the Express API |
| `NEXT_PUBLIC_SOCKET_URL` | Yes | Public URL of the Socket.IO server |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | For Razorpay | Public Razorpay checkout key |

---

## 6. Database Setup, Backup & Recovery

### MongoDB Atlas Setup
1. Create an **M0/M10+ cluster** on MongoDB Atlas in your target region (e.g. `ap-south-1` Mumbai).
2. Create a dedicated least-privilege database user with `readWrite` access on `foodiehub_prod`.
3. Configure Network Access (allow your API host egress IPs or VPC peering).
4. Copy the SRV connection string into `MONGODB_URI`. Indexes defined in `apps/api/src/models/*` are created automatically on startup.

### Backups & Point-in-Time Recovery
- **MongoDB Atlas Continuous Cloud Backup:** Enable daily snapshots + point-in-time recovery (PITR) on M10+ clusters.
- **Logical Backup (`mongodump`)**:
  ```bash
  mongodump --uri="$MONGODB_URI" --gzip --archive="foodiehub-$(date +%F).gz"
  ```
- **Restore (`mongorestore`)**:
  ```bash
  mongorestore --uri="$MONGODB_URI" --gzip --archive="foodiehub-YYYY-MM-DD.gz" --drop
  ```

---

## 7. API Documentation (Swagger / OpenAPI)

When the API is running:
- **Interactive Swagger UI:** `http://localhost:4000/api/docs`
- **OpenAPI 3.0 JSON Spec:** `http://localhost:4000/api/docs.json`
- **Health Check:** `GET http://localhost:4000/api/v1/health`

Core versioned route groups under `/api/v1`:
- `/auth/*` — register, login, logout, refresh, me, profile, verify-email, forgot-password, reset-password, favorites, wishlist
- `/restaurants/*` — public listing, slug detail, owner dashboard, create & update restaurant
- `/foods/*` & `/uploads/image` — menu listing, dish detail, owner CRUD, validated image upload
- `/cart/*` & `/addresses/*` — server-backed cart, coupon application, address book
- `/orders/*` & `/payments/*` — idempotent checkout, live status transitions, Razorpay order creation, cryptographic verification, webhook handler
- `/delivery/*` — delivery partner dashboard, open order claiming, accept/reject/pickup/deliver
- `/admin/*` — overview KPIs, restaurant approvals, user role management, categories, coupons, banners, refunds

---

## 8. Testing & Build Commands

```bash
# Run TypeScript typechecks for both API and Web
npm --workspace @foodiehub/api run typecheck
npm --workspace @foodiehub/web run typecheck

# Lint frontend
npm run lint

# Run all automated backend (Vitest + Supertest) & frontend (Vitest + RTL) tests
npm test

# Run Playwright E2E tests (requires browsers installed: npx --workspace @foodiehub/web playwright install)
npm run test:e2e

# Production build of both backend and frontend
npm run build
```

---

## 9. Production Deployment Guide

### Frontend (`apps/web` on Vercel)
1. Import the repository into Vercel and set **Root Directory** to `apps/web`.
2. Set environment variables: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL`, and `NEXT_PUBLIC_RAZORPAY_KEY_ID`.
3. Attach your custom domain and verify automatic HTTPS certificates.

### Backend (`apps/api` on Render / Railway / Fly.io / ECS)
1. Deploy using `apps/api/Dockerfile` (Docker runtime) or build command `npm ci && npm --workspace @foodiehub/api run build` and start command `node apps/api/dist/server.js`.
2. Configure all required production secrets from `.env.production.example` (`NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_ORIGIN`, `COOKIE_DOMAIN`, Razorpay, Cloudinary, Redis).
3. Configure your load balancer / platform health check to poll `GET /api/v1/health`.
4. Point Razorpay Webhooks to `https://api.yourdomain.com/api/v1/payments/webhook/razorpay` for `payment.captured` and `payment.failed` events using `RAZORPAY_WEBHOOK_SECRET`.
5. Configure HTTPS & custom API domain (e.g. `api.yourdomain.com`) so `SameSite=Lax; Secure; HttpOnly` cookies work cleanly across `yourdomain.com` and `api.yourdomain.com` via `COOKIE_DOMAIN=.yourdomain.com`.
6. Forward structured Pino JSON logs to Datadog / Logtail / Grafana Loki and set `SENTRY_DSN` for error alerting.

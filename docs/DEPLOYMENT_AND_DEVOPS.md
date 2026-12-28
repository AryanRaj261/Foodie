# FoodieHub Advanced Deployment, Architecture & DevOps Guide

## 1. Modular Monolith Architecture

FoodieHub intentionally uses a **well-structured modular monolith** (`apps/api` + `apps/web`) rather than premature microservices:
- Clear internal domain boundaries (`auth`, `restaurant`, `food`, `cart`, `order`, `payment`, `loyalty`, `support`, `audit`, `featureFlags`).
- **Redis (`ioredis`)** powers both menu/flag caching and **distributed rate limiting** (`DistributedRateLimitStore`) across API replicas, with automatic in-memory fallback for zero-install local development.
- **BullMQ (`bullmq`)** executes background notification, loyalty, and refund-compensation jobs with exponential backoff when `REDIS_URL` is configured, seamlessly falling back to MongoDB's durable `BackgroundJob` queue when running locally without Redis.
- **MongoDB `2dsphere` Geospatial Index** on `Restaurant.geoLocation` powers `/api/v1/restaurants/nearby?lat=&lng=&radiusKm=`.
- **Feature Flags (`FeatureFlag` model)** enable deterministic percentage rollouts and instant kill switches from `/admin` without redeploying.
- **CDN Image Delivery:** Set `CDN_IMAGE_BASE_URL` (Cloudinary / CloudFront / Cloudflare R2) for uploaded dish media; local `/uploads` serves immutable 30-day cache headers.

---

## 2. Multi-Environment CI/CD Strategy

| Environment | Trigger / Branch | Workflow | Verification |
| --- | --- | --- | --- |
| **Development** | Local (`npm run dev` or `docker compose up`) | `.env.development.example` | `mongodb-memory-server` + in-memory cache fallback |
| **Staging** | Push to `staging` or manual dispatch | `.github/workflows/deploy-staging.yml` | Full lint/test + post-deploy `/api/v1/health` + load smoke test |
| **Production** | Git release tag `v*` or gated manual dispatch | `.github/workflows/deploy-production.yml` | Pre-release gates + `npm audit` + post-deploy health polling + automated rollback hook |
| **Daily Backup Drill** | Daily `02:30 UTC` | `.github/workflows/backup-verify.yml` | `mongodump` + isolated restore into verification DB |

---

## 3. Monitoring, Centralized Logging & APM

- **Metrics Endpoint:** `GET /api/v1/metrics` returns JSON APM metrics (uptime, total requests, 5xx error rate, heap/RSS memory, per-route p50/p95 latency) or **Prometheus text format** (`?format=prometheus` or `Accept: text/plain`) for Grafana/Datadog scraping.
- **Error Tracking (Sentry):** Configure `SENTRY_DSN` to automatically forward unhandled 5xx exceptions with route & user correlation context (`apps/api/src/config/monitoring.ts`).
- **Centralized Structured Logging:** Pino outputs JSON logs with `X-Request-Id` correlation headers on every request; ship container stdout to Grafana Loki, Datadog Logs, or Logtail.

---

## 4. Load Testing & Peak-Traffic Verification

```bash
# Built-in zero-dependency load test (defaults: 20 concurrent users, 10s)
TARGET_URL=http://127.0.0.1:4000 CONCURRENCY=30 DURATION_SEC=15 node scripts/load-test.mjs

# Full k6 dinner-rush load test (ramps to 100 VUs with p95 < 400ms SLO)
k6 run -e TARGET_URL=https://staging-api.foodiehub.example.com scripts/k6-load-test.js
```

---

## 5. Release Management & Rollback Runbook

1. **Automated Guard:** `.github/workflows/deploy-production.yml` polls `/api/v1/health` for `database.connected === true` up to 5 times after deployment; on failure it automatically calls `PROD_ROLLBACK_HOOK`.
2. **Frontend Rollback (Vercel):**
   ```bash
   npx vercel rollback <previous-deployment-url> --token="$VERCEL_TOKEN"
   ```
3. **Backend Container Rollback:** Re-deploy the previous immutable Docker image tag (`foodiehub-api:vX.Y.Z`) and verify `GET /api/v1/health` + `GET /api/v1/metrics`.
4. **Database Point-in-Time Recovery:** Restore from MongoDB Atlas PITR snapshot or verified archive via `scripts/backup-and-restore-test.sh`.
5. **Instant Feature Kill Switch:** Disable any newly rolled-out feature immediately via Admin Console → Security → Feature Flags (`PATCH /api/v1/admin/feature-flags/:key`) without waiting for a redeploy.
